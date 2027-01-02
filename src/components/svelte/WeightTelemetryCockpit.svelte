<script lang="ts">
  import { onMount } from "svelte";
  import type { WeightProgressSummary } from "@/lib/weights";
  import { avgDieterDeltaAtWeek } from "@/lib/avg-dieter";
  import { playTone } from "@/src/lib/sound";

  let { summary }: { summary: WeightProgressSummary } = $props();

  const pts = $derived(summary.points || []);
  // Initialize synchronously on the latest check-in (Wk 48) so SSR & Desktop never flash Wk 0!
  let activeIdx = $state(Math.max(0, (summary.points?.length ?? 1) - 1));
  let racing = $state(false);
  let projectedRate = $state(0.7); // kg/wk pace simulator!
  let showAllHistory = $state(false);
  let svgEl: SVGSVGElement | undefined;
  let glCanvas: HTMLCanvasElement | undefined;

  const activePoint = $derived(pts[activeIdx] ?? pts[pts.length - 1]);
  const activeAvg = $derived(
    activePoint ? Math.round(avgDieterDeltaAtWeek(activePoint.wk) * 10) / 10 : summary.avg_dieter_end_delta_kg
  );
  const activeGap = $derived(
    activePoint ? Math.round((activePoint.delta_kg - activeAvg) * 10) / 10 : 0
  );

  // Projected 12-week target from latest delta (strictly shift-invariant!)
  const proj12Delta = $derived(Math.round((summary.total_delta_kg - projectedRate * 12) * 10) / 10);
  const dailyDeficitKcal = $derived(Math.round((projectedRate * 7700) / 7));

  // Chart Geometry (Wk 0 -> Wk total + 12 projected weeks, generous right padding so Y labels never clip!)
  const W = 940;
  const H = 260;
  const padL = 20;
  const padR = 72;
  const padT = 18;
  const padB = 34;
  const maxWk = $derived(Math.max(48, summary.total_weeks) + 12);
  const minY = $derived(Math.min(-52, proj12Delta - 4, summary.peak_delta_kg - 6));

  const xOf = (wk: number) => padL + (wk / Math.max(1, maxWk)) * (W - padL - padR);
  const yOf = (d: number) => padT + (d / Math.min(-1, minY)) * (H - padT - padB);

  const youPath = $derived(
    pts.map((p, i) => `${i === 0 ? "M" : "L"}${xOf(p.wk).toFixed(1)},${yOf(p.delta_kg).toFixed(1)}`).join(" ")
  );
  const avgPath = $derived(
    pts
      .map((p, i) => `${i === 0 ? "M" : "L"}${xOf(p.wk).toFixed(1)},${yOf(avgDieterDeltaAtWeek(p.wk)).toFixed(1)}`)
      .join(" ")
  );
  const gapPoly = $derived(
    pts.length > 1
      ? [
          ...pts.map((p) => `${xOf(p.wk).toFixed(1)},${yOf(p.delta_kg).toFixed(1)}`),
          ...[...pts].reverse().map((p) => `${xOf(p.wk).toFixed(1)},${yOf(avgDieterDeltaAtWeek(p.wk)).toFixed(1)}`),
        ].join(" ")
      : ""
  );

  // Projected 12-week cone path
  const lastPt = $derived(pts[pts.length - 1]);
  const projPath = $derived(
    lastPt
      ? `M${xOf(lastPt.wk).toFixed(1)},${yOf(lastPt.delta_kg).toFixed(1)} L${xOf(lastPt.wk + 12).toFixed(1)},${yOf(proj12Delta).toFixed(1)}`
      : ""
  );

  function scrubAtClientX(clientX: number, sound = false) {
    if (!svgEl || !pts.length) return;
    const rect = svgEl.getBoundingClientRect();
    const relX = ((clientX - rect.left) / Math.max(1, rect.width)) * W;
    let best = 0;
    let bestDist = Infinity;
    for (let i = 0; i < pts.length; i++) {
      const d = Math.abs(xOf(pts[i].wk) - relX);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    }
    if (best !== activeIdx) {
      activeIdx = best;
      if (sound) playTone(230 + Math.abs(pts[best].delta_kg) * 9, 0.08, "triangle", 0.03);
    }
  }

  let draggingChart = false;
  function playRace() {
    if (racing || !pts.length) return;
    racing = true;
    pts.forEach((p, idx) => {
      setTimeout(() => {
        activeIdx = idx;
        playTone(230 + Math.abs(p.delta_kg) * 10, 0.11, "sawtooth", 0.03);
        if (idx === pts.length - 1) racing = false;
      }, idx * Math.min(105, 3200 / pts.length));
    });
  }

  const maxStep = $derived(Math.max(2, ...pts.map((p) => Math.abs(p.step_kg))));
  const reversedPts = $derived([...pts].reverse());
  const visibleHistory = $derived(showAllHistory ? reversedPts : reversedPts.slice(0, 8));

  onMount(() => {
    const cv = glCanvas;
    if (!cv) return;
    const gl = cv.getContext("webgl", { alpha: false, antialias: true, preserveDrawingBuffer: true });
    if (!gl) return;
    const vs = `attribute vec2 p; varying vec2 vUv; void main(){ vUv=p*0.5+0.5; gl_Position=vec4(p,0.0,1.0); }`;
    const fs = `
      precision highp float;
      varying vec2 vUv;
      uniform float uTime, uSpeed;
      uniform vec2 uRes;
      void main(){
        float px = 1.5 / min(uRes.x, uRes.y);
        vec2 p = vUv - vec2(0.5, 0.56);
        float hor = step(p.y, 0.0);
        float z = 0.24 / max(0.015, -p.y);
        float gx = smoothstep(max(0.008, z*0.012), 0.0, abs(fract(p.x*z*1.1)-0.5));
        float gz = smoothstep(max(0.008, z*0.016), 0.0, abs(fract((z + uTime*uSpeed)*0.45)-0.5));
        vec3 col = vec3(0.016, 0.14, 0.10);
        col += vec3(0.37, 1.0, 0.66) * max(gx, gz) * exp(-z*0.18) * hor * 0.34;
        col += vec3(1.0, 0.85, 0.40) * smoothstep(px*2.0, 0.0, abs(p.y)) * 0.45;
        gl_FragColor = vec4(col, 1.0);
      }
    `;
    const mk = (t: number, s: string) => { const sh = gl.createShader(t)!; gl.shaderSource(sh, s); gl.compileShader(sh); return sh; };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, mk(gl.VERTEX_SHADER, vs));
    gl.attachShader(prog, mk(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(prog);
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const resize = () => {
      const d = Math.min(window.devicePixelRatio || 1, 1.75);
      cv.width = Math.max(240, Math.round(window.innerWidth * d));
      cv.height = Math.max(240, Math.round(window.innerHeight * d));
      gl.viewport(0, 0, cv.width, cv.height);
    };
    window.addEventListener("resize", resize);
    resize();

    let alive = true, raf = 0;
    const t0 = performance.now();
    const draw = (now: number) => {
      if (!alive) return;
      gl.useProgram(prog);
      gl.uniform1f(gl.getUniformLocation(prog, "uTime"), (now - t0) * 0.001);
      gl.uniform1f(gl.getUniformLocation(prog, "uSpeed"), racing ? 4.8 : 1.4);
      gl.uniform2f(gl.getUniformLocation(prog, "uRes"), cv.width, cv.height);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => { alive = false; cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  });
</script>

<div class="w-bg" aria-hidden="true"><canvas bind:this={glCanvas}></canvas></div>

<div class="w-wrap">
  <header class="w-head">
    <div>
      <div class="k-kicker">SHIFT-INVARIANT PROGRESS · ZERO ABSOLUTE WEIGHTS</div>
      <div class="k-ar w-ar" lang="ar"><bdi dir="rtl">المِيزَان — تَقَدُّمُ {Math.round(summary.total_weeks)} أُسْبُوعًا</bdi></div>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <button class="k-btn solid" type="button" onclick={playRace}>
        {racing ? "● Racing..." : "▶ Play 48-Week Race"}
      </button>
      <a class="k-btn" href="/weight/avg-dieter">Avg Dieter Study ↗</a>
    </div>
  </header>

  <!-- Mechanical Split-Flap Telemetry Readouts -->
  <section class="flap-strip">
    <div class="flap">
      <span class="fl-k">SELECTED DELTA</span>
      <strong class="fl-v" dir="ltr">{activePoint ? `${activePoint.delta_kg > 0 ? "+" : "−"}${Math.abs(activePoint.delta_kg).toFixed(1)} kg` : "—"}</strong>
      <span class="fl-s">{activePoint ? `Wk ${activePoint.wk} · ${activePoint.date}` : ""}</span>
    </div>
    <div class="flap">
      <span class="fl-k">PEAK MILESTONE</span>
      <strong class="fl-v" style="color:#ffd966" dir="ltr">−{Math.abs(summary.peak_delta_kg).toFixed(1)} kg</strong>
      <span class="fl-s">{summary.peak_date} · {summary.best_streak}-wk streak</span>
    </div>
    <a class="flap link-flap" href="/weight/avg-dieter">
      <span class="fl-k">VS AVG DIETER ↗</span>
      <strong class="fl-v" dir="ltr">{summary.vs_avg_ratio.toFixed(1)}×</strong>
      <span class="fl-s">{activeGap} kg ahead (avg {activeAvg} kg)</span>
    </a>
    <div class="flap">
      <span class="fl-k">WIN WEEKS</span>
      <strong class="fl-v" dir="ltr">{summary.win_pct}%</strong>
      <span class="fl-s">{summary.count} check-ins logged</span>
    </div>
  </section>

  <!-- Continuous Pointer-Scrubbable Dual-Trace Chart + 12-Week Pace Projection -->
  <section class="chart-card">
    <div class="cc-top">
      <span class="k-kicker">DRAG ACROSS CHART TO SCRUB ANY WEEK · DASHED RIGHT = NEXT 12-WK PROJECTION</span>
      <span class="cc-cur" dir="ltr">
        {activePoint ? `WK ${activePoint.wk} · STEP ${activePoint.step_kg > 0 ? "+" : ""}${activePoint.step_kg} KG` : ""}
      </span>
    </div>

    <svg
      bind:this={svgEl}
      class="w-svg"
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      onpointerdown={(e) => { draggingChart = true; scrubAtClientX(e.clientX, true); }}
      onpointermove={(e) => { if (draggingChart) scrubAtClientX(e.clientX, true); }}
      onpointerup={() => (draggingChart = false)}
      onpointerleave={() => (draggingChart = false)}
    >
      {#each [0, -10, -20, -30, -40, -50] as v}
        {#if v >= minY}
          <line x1={padL} y1={yOf(v)} x2={W - padR} y2={yOf(v)} stroke={v === 0 ? "rgba(255,255,255,0.28)" : "rgba(94,255,169,0.12)"} stroke-dasharray={v === 0 ? undefined : "4 4"} />
          <text x={W - 8} y={yOf(v) + 4} text-anchor="end" fill="#a6dfc5" font-size="11" font-weight="700" font-family="JetBrains Mono">{v === 0 ? "0" : v}</text>
        {/if}
      {/each}

      {#if gapPoly}<polygon points={gapPoly} fill="rgba(94,255,169,0.11)" />{/if}
      <path d={avgPath} fill="none" stroke="#ffd966" stroke-width="2" stroke-dasharray="6 5" />
      <path d={youPath} fill="none" stroke="#5effa9" stroke-width="3" stroke-linejoin="round" />

      {#if projPath}
        <path d={projPath} fill="none" stroke="#66e2f2" stroke-width="2.4" stroke-dasharray="5 4" />
        <circle cx={xOf((lastPt?.wk ?? 48) + 12)} cy={yOf(proj12Delta)} r="5" fill="#66e2f2" />
        <text
          x={xOf((lastPt?.wk ?? 48) + 12)}
          y={Math.min(H - 8, yOf(proj12Delta) + 20)}
          text-anchor="end"
          fill="#66e2f2"
          stroke="#04241a"
          stroke-width="4"
          paint-order="stroke"
          font-size="11"
          font-weight="700"
          font-family="JetBrains Mono"
        >
          +12wk: {proj12Delta} kg
        </text>
      {/if}

      {#if activePoint}
        <line x1={xOf(activePoint.wk)} y1="10" x2={xOf(activePoint.wk)} y2={H - padB} stroke="#ffd966" stroke-width="1.3" stroke-dasharray="3 3" />
        <circle cx={xOf(activePoint.wk)} cy={yOf(activeAvg)} r="4.5" fill="#ffd966" />
        <circle cx={xOf(activePoint.wk)} cy={yOf(activePoint.delta_kg)} r="6.5" fill="#5effa9" stroke="#04241a" stroke-width="2" />
      {/if}
    </svg>

    <!-- Tactile Vernier Ruler Ticks -->
    <div class="vernier-row">
      {#each pts as p, i}
        <button
          type="button"
          class={`vt ${p.step_kg <= 0 ? "down" : "up"} ${i === activeIdx ? "on" : ""}`}
          style={`height:${Math.max(14, Math.min(44, 12 + Math.abs(p.delta_kg) * 0.72))}px`}
          aria-label={`Week ${p.wk}: ${p.delta_kg} kg`}
          onclick={() => { activeIdx = i; playTone(230 + Math.abs(p.delta_kg) * 9, 0.1, "triangle", 0.035); }}
        ></button>
      {/each}
    </div>
  </section>

  <!-- Interactive What-If Pace Simulator -->
  <section class="sim-panel">
    <div>
      <div class="k-kicker" style="color:#66e2f2">INTERACTIVE PACE PROJECTOR · NEXT 12 WEEKS</div>
      <div class="sim-head">
        <span>TARGET WEEKLY PACE: <strong style="color:#66e2f2">−{projectedRate.toFixed(1)} kg / week</strong></span>
        <span>EST. DAILY DEFICIT: <strong style="color:#ffd966">~{dailyDeficitKcal} kcal/day</strong></span>
      </div>
      <input type="range" min="0.2" max="1.5" step="0.1" bind:value={projectedRate} />
    </div>
    <div class="sim-res">
      <span class="fm-k">PROJECTED AT WK {Math.round(summary.total_weeks + 12)}</span>
      <strong class="sim-big" dir="ltr">{proj12Delta} kg</strong>
      <span class="fm-s">Δ from Day 0 · shift-invariant</span>
    </div>
  </section>

  <!-- Centered Zero-Axis Check-In History (Green Right = Loss, Red Left = Gain) -->
  <section class="hist-box">
    <div class="cc-top" style="margin-bottom:12px">
      <span class="k-kicker">CHECK-IN HISTORY · 0 CENTERED (RED LEFT / GREEN RIGHT)</span>
      <button type="button" class="k-btn" style="padding:5px 10px;font-size:9.5px" onclick={() => (showAllHistory = !showAllHistory)}>
        {showAllHistory ? "Show Latest 8" : `Show All ${pts.length}`}
      </button>
    </div>

    <div class="hist-list">
      {#each visibleHistory as p}
        {@const pct = Math.min(100, Math.round((Math.abs(p.step_kg) / maxStep) * 100))}
        <div class="h-row">
          <span class="hr-dt">{p.date} · Wk {p.wk}</span>
          <div class="zero-bar">
            <div class="zb-left">
              {#if p.step_kg > 0}
                <div class="zb-fill red" style={`width:${pct}%`}></div>
              {/if}
            </div>
            <div class="zb-axis"></div>
            <div class="zb-right">
              {#if p.step_kg <= 0}
                <div class="zb-fill green" style={`width:${pct}%`}></div>
              {/if}
            </div>
          </div>
          <span class={`hr-step ${p.step_kg <= 0 ? "good" : "bad"}`} dir="ltr">
            {p.step_kg > 0 ? `+${p.step_kg.toFixed(1)}` : p.step_kg.toFixed(1)} kg
          </span>
          <span class="hr-tot" dir="ltr">{p.delta_kg.toFixed(1)} kg</span>
        </div>
      {/each}
    </div>
  </section>
</div>

<style>
  .w-bg { position: fixed; inset: 0; z-index: 0; pointer-events: none; }
  .w-bg canvas { width: 100%; height: 100%; display: block; }
  .w-wrap { position: relative; z-index: 5; max-width: 1320px; margin: 0 auto; padding: 24px 28px 24px; display: flex; flex-direction: column; gap: 18px; }
  .w-head { display: flex; justify-content: space-between; align-items: flex-end; gap: 14px; flex-wrap: wrap; }
  .w-ar { font-size: clamp(24px, 3.4vw, 42px); color: #ffd966; font-weight: 700; margin-top: 8px; }

  .flap-strip { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
  .flap {
    background: var(--surface); border: 2px solid var(--accent); padding: 16px 18px;
    display: flex; flex-direction: column; gap: 4px; position: relative; text-decoration: none; color: var(--ink);
    backdrop-filter: blur(12px);
  }
  .flap::after { content: ""; position: absolute; left: 0; right: 0; top: 53%; height: 1.5px; background: rgba(0,0,0,0.55); pointer-events: none; }
  .link-flap:hover { background: rgba(94, 255, 169, 0.14); }
  .fl-k { font-size: 9.5px; font-weight: 700; letter-spacing: 0.16em; color: var(--muted); }
  .fl-v { font-family: 'Inter', sans-serif; font-weight: 900; font-size: clamp(28px, 3.8vw, 48px); color: var(--accent); letter-spacing: -0.04em; line-height: 1.02; font-variant-numeric: tabular-nums; }
  .fl-s { font-size: 10px; color: var(--ink); }

  .chart-card, .sim-panel, .hist-box {
    background: var(--surface-2); border: 2px solid var(--line-strong); padding: 20px 22px; backdrop-filter: blur(12px);
  }
  .cc-top { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
  .cc-cur { font-size: 11px; font-weight: 700; color: #ffd966; }
  .w-svg { width: 100%; height: 245px; display: block; margin-top: 10px; cursor: ew-resize; touch-action: none; }

  .vernier-row { display: flex; align-items: flex-end; gap: 4px; height: 46px; margin-top: 12px; overflow-x: auto; scrollbar-width: none; }
  .vernier-row::-webkit-scrollbar { display: none; }
  .vt { flex: 1 0 7px; border: none; cursor: pointer; background: rgba(255,255,255,0.2); }
  .vt.down { background: rgba(94, 255, 169, 0.6); }
  .vt.up { background: rgba(255, 107, 99, 0.68); }
  .vt.on { background: #ffd966 !important; }

  .sim-panel { display: grid; grid-template-columns: 1fr auto; gap: 24px; align-items: center; border-color: #66e2f2; }
  .sim-head { display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap; font-size: 11px; margin: 10px 0 6px; }
  .sim-panel input[type="range"] { width: 100%; accent-color: #66e2f2; cursor: pointer; }
  .sim-res { text-align: right; display: flex; flex-direction: column; gap: 2px; }
  .sim-big { font-family: 'Inter', sans-serif; font-weight: 900; font-size: 38px; color: #66e2f2; line-height: 1; }

  .hist-list { display: flex; flex-direction: column; gap: 8px; }
  .h-row { display: grid; grid-template-columns: 150px 1fr 78px 80px; gap: 12px; align-items: center; font-size: 11px; padding: 6px 0; border-bottom: 1px solid rgba(255,255,255,0.08); }
  .hr-dt { color: var(--muted); }
  .zero-bar { display: grid; grid-template-columns: 1fr 2px 1fr; align-items: center; height: 12px; background: rgba(255,255,255,0.05); }
  .zb-left { display: flex; justify-content: flex-end; height: 100%; }
  .zb-right { display: flex; justify-content: flex-start; height: 100%; }
  .zb-axis { height: 16px; background: rgba(255,255,255,0.45); }
  .zb-fill { height: 100%; }
  .zb-fill.green { background: #5effa9; }
  .zb-fill.red { background: #ff5e57; }
  .hr-step { text-align: right; font-weight: 700; }
  .hr-step.good { color: #5effa9; }
  .hr-step.bad { color: #ff5e57; }
  .hr-tot { text-align: right; font-weight: 700; color: var(--ink); }

  @media (max-width: 860px) {
    .w-wrap { padding: 16px 14px 16px; }
    .flap-strip { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .sim-panel { grid-template-columns: 1fr; gap: 12px; }
    .sim-res { text-align: left; }
    .h-row { grid-template-columns: 108px 1fr 64px; }
    .hr-tot { display: none; }
  }
</style>
