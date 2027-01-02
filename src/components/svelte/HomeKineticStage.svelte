<script lang="ts">
  import { onMount } from "svelte";
  import { playTone } from "@/src/lib/sound";

  interface PostSummary {
    slug: string;
    title: string;
    date: string;
    summary: string;
    tags: string[];
  }
  interface SystemItem {
    name: string;
    tag: string;
    desc: string;
    href: string;
  }

  let {
    posts = [],
    totalPostCount = 0,
    systems = [],
    weightDeltaLabel = "−37.2 kg",
    weightWeeks = 48,
    todayKcal = 1620,
    todayProtein = 154,
    todayDate = "",
  }: {
    posts: PostSummary[];
    totalPostCount: number;
    systems: SystemItem[];
    weightDeltaLabel: string;
    weightWeeks: number;
    todayKcal: number;
    todayProtein: number;
    todayDate: string;
  } = $props();

  const ROOMS = [
    {
      id: "foods",
      num: "01",
      title: "Foods & Jar",
      ar: "المَائِدَة",
      href: "/foods",
      accent: "#ffe066",
      bg: "#0b22c9",
      metric: () => `${todayKcal.toLocaleString()} kcal · ${todayProtein}g P`,
      blurb: () =>
        `Calibrated glass macro jar, Cairo thermal receipt, PNG export, and live 7-day nutrition logs (${todayDate || "today"}).`,
    },
    {
      id: "weight",
      num: "02",
      title: "Weight Cockpit",
      ar: "المِيزَان",
      href: "/weight",
      accent: "#5effa9",
      bg: "#08294a",
      metric: () => `${weightDeltaLabel} · ${weightWeeks} wks`,
      blurb: () =>
        `Shift-invariant F1 telemetry chart, 48-week pace race, and next 12-week deficit projector — zero absolute numbers.`,
    },
    {
      id: "posts",
      num: "03",
      title: "Writing & Press",
      ar: "الوَرَّاق",
      href: "/posts",
      accent: "#ffe033",
      bg: "#1525a8",
      metric: () => `${totalPostCount} essays`,
      blurb: () =>
        posts[0]
          ? `Latest: “${posts[0].title}” — plus a live LLM context tokenizer and interactive architecture explainers.`
          : "Essays on coding agents, Go backends, rate limiting, and math.",
    },
    {
      id: "oss",
      num: "04",
      title: "Open Source Rack",
      ar: "الأَسْطُرْلَاب",
      href: "/oss",
      accent: "#ffb800",
      bg: "#0c1b6e",
      metric: () => "Go · MCP · K8s",
      blurb: () =>
        "Interactive Token-Bucket / Fixed / Sliding Window rate-limiter simulator alongside sftpgo-manager, shapeshifter & live PRs.",
    },
    {
      id: "hire",
      num: "05",
      title: "Hire & Sprints",
      ar: "المَجْلِس",
      href: "/hire",
      accent: "#ffe033",
      bg: "#0b22c9",
      metric: () => "Available · GMT+2",
      blurb: () =>
        "Interactive sprint scope builder and live AWS Transfer vs SFTPGo savings calculator for Go, AI agents & MCP servers.",
    },
    {
      id: "about",
      num: "06",
      title: "About & Shelf",
      ar: "الخِزَانَة",
      href: "/about",
      accent: "#ffb36b",
      bg: "#1a1375",
      metric: () => "Cairo · Books",
      blurb: () =>
        "Interactive map connecting Go systems, category theory, array languages, classical logic texts, poetry & /now.",
    },
  ];

  let activeIdx = $state(0);
  let cairoTime = $state("--:--:--");
  let canvasEl: HTMLCanvasElement | undefined;
  let glCtrl: { setMode: (m: number) => void } | null = null;

  function selectRoom(idx: number, withSound = false) {
    activeIdx = idx;
    glCtrl?.setMode(idx);
    if (withSound) playTone(320 + idx * 38, 0.14, "triangle", 0.035);
  }

  onMount(() => {
    const tickClock = () => {
      try {
        cairoTime = new Intl.DateTimeFormat("en-GB", {
          timeZone: "Africa/Cairo",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        }).format(new Date());
      } catch {}
    };
    tickClock();
    const timer = setInterval(tickClock, 1000);

    // Lightweight Razor-Sharp 1px WebGL Girih Geometric Reticle
    let raf = 0;
    let alive = true;
    const cv = canvasEl;
    if (cv) {
      const gl = cv.getContext("webgl", { alpha: true, antialias: true, preserveDrawingBuffer: true });
      if (gl) {
        const vs = `attribute vec2 p; void main(){ gl_Position=vec4(p,0.0,1.0); }`;
        const fs = `
          precision highp float;
          uniform float uTime, uMode;
          uniform vec2 uRes, uMouse;
          float segDist(vec2 p, vec2 a, vec2 b){
            vec2 pa=p-a, ba=b-a;
            float h=clamp(dot(pa,ba)/dot(ba,ba),0.0,1.0);
            return length(pa-ba*h);
          }
          void main(){
            float px = 1.6 / min(uRes.x, uRes.y);
            vec2 uv = (gl_FragCoord.xy - 0.5*uRes) / min(uRes.x, uRes.y);
            vec2 m = (uMouse - 0.5) * 0.28;
            vec2 p = uv - vec2(0.24, 0.02) - m;
            float rad = length(p);
            float ang = atan(p.y, p.x) + uTime*0.045 + uMode*0.2618;
            float seg = 6.2831853 / 12.0;
            float fa = abs(mod(ang + seg*0.5, seg) - seg*0.5);
            vec2 q = vec2(cos(fa), sin(fa)) * rad;

            float d1 = segDist(q, vec2(0.18,0.0), vec2(0.46,0.12));
            float d2 = segDist(q, vec2(0.46,0.12), vec2(0.74,0.0));
            float d3 = segDist(q, vec2(0.32,0.08), vec2(0.62,0.16));
            float star = smoothstep(px*2.0, px*0.25, min(d1, min(d2, d3)));
            float rings = smoothstep(px*1.8, px*0.25, min(abs(rad-0.74), min(abs(rad-0.48), abs(rad-0.18))));
            float ticks = smoothstep(px*1.4, 0.0, abs(mod(ang, 6.2831853/72.0)-3.14159/72.0)*rad) * step(0.70, rad)*step(rad, 0.74);

            float alpha = clamp(star*0.42 + rings*0.30 + ticks*0.35, 0.0, 0.75);
            vec3 gold = vec3(1.0, 0.88, 0.20);
            gl_FragColor = vec4(gold, alpha);
          }
        `;
        const mk = (t: number, s: string) => {
          const sh = gl.createShader(t)!;
          gl.shaderSource(sh, s);
          gl.compileShader(sh);
          return sh;
        };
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

        let mx = 0.5, my = 0.5, smx = 0.5, smy = 0.5, mode = 0;
        glCtrl = { setMode: (m: number) => { mode = m; } };

        const resize = () => {
          const r = cv.parentElement?.getBoundingClientRect();
          if (!r) return;
          const d = Math.min(window.devicePixelRatio || 1, 2);
          cv.width = Math.max(240, Math.round(r.width * d));
          cv.height = Math.max(240, Math.round(r.height * d));
          gl.viewport(0, 0, cv.width, cv.height);
        };
        const ro = new ResizeObserver(resize);
        if (cv.parentElement) ro.observe(cv.parentElement);
        resize();

        const onMove = (e: PointerEvent) => {
          mx = e.clientX / Math.max(1, window.innerWidth);
          my = 1 - e.clientY / Math.max(1, window.innerHeight);
        };
        window.addEventListener("pointermove", onMove, { passive: true });
        const t0 = performance.now();

        const draw = (now: number) => {
          if (!alive) return;
          smx += (mx - smx) * 0.07;
          smy += (my - smy) * 0.07;
          gl.clearColor(0, 0, 0, 0);
          gl.clear(gl.COLOR_BUFFER_BIT);
          gl.useProgram(prog);
          gl.uniform1f(gl.getUniformLocation(prog, "uTime"), (now - t0) * 0.001);
          gl.uniform1f(gl.getUniformLocation(prog, "uMode"), mode);
          gl.uniform2f(gl.getUniformLocation(prog, "uRes"), cv.width, cv.height);
          gl.uniform2f(gl.getUniformLocation(prog, "uMouse"), smx, smy);
          gl.drawArrays(gl.TRIANGLES, 0, 6);
          raf = requestAnimationFrame(draw);
        };
        raf = requestAnimationFrame(draw);

        return () => {
          alive = false;
          cancelAnimationFrame(raf);
          clearInterval(timer);
          ro.disconnect();
          window.removeEventListener("pointermove", onMove);
        };
      }
    }

    return () => {
      alive = false;
      clearInterval(timer);
    };
  });

  const activeRoom = $derived(ROOMS[activeIdx]);
</script>

<section class="h-hero">
  <div class="h-gl" aria-hidden="true"><canvas bind:this={canvasEl}></canvas></div>
  <div class="h-scrim" aria-hidden="true"></div>

  <!-- Live Telemetry Marquee -->
  <div class="h-marquee" aria-hidden="true">
    <div class="h-mtrack">
      <span>MDHT.ME · CAIRO {cairoTime} EET</span>
      <span>GO MICROSERVICES · AI AGENTS · 48-TOOL MCP</span>
      <span>WEIGHT {weightDeltaLabel} / {weightWeeks} WKS</span>
      <span>TODAY {todayKcal.toLocaleString()} KCAL · {todayProtein}G PROTEIN</span>
      <span>MDHT.ME · CAIRO {cairoTime} EET</span>
      <span>GO MICROSERVICES · AI AGENTS · 48-TOOL MCP</span>
      <span>WEIGHT {weightDeltaLabel} / {weightWeeks} WKS</span>
      <span>TODAY {todayKcal.toLocaleString()} KCAL · {todayProtein}G PROTEIN</span>
    </div>
  </div>

  <div class="h-inner">
    <div class="h-left">
      <div class="h-top-tags">
        <span class="h-badge">MEDHAT MOHAMMED · STANDARD-LIBRARIAN</span>
        <span class="h-clock">CAIRO {cairoTime} EET</span>
      </div>

      <div class="k-ar h-ar" lang="ar"><bdi dir="rtl">مِدْحَت مُحَمَّد — الأَنْظِمَةُ وَالمَعْرِفَة</bdi></div>
      <h1 class="k-disp h-title">
        GO SYSTEMS, <span class="hl">AI AGENTS</span> &amp; LIVE LOGS.
      </h1>
      <p class="k-serif h-lead">
        Backend engineer in Cairo building Go microservices, custom MCP servers, and self-hosted infra — alongside public nutrition &amp; {weightWeeks}-week weight telemetry, essays, and old books.
      </p>

      <!-- Live Interactive Room Preview Strip -->
      <div class="h-preview">
        <div class="hp-top">
          <span class="k-kicker">PREVIEW · {activeRoom.num} {activeRoom.title}</span>
          <span class="hp-metric">{activeRoom.metric()}</span>
        </div>
        <p class="k-serif hp-blurb">{activeRoom.blurb()}</p>
        <div class="hp-actions">
          <a class="k-btn solid" href={activeRoom.href}>Open {activeRoom.title} →</a>
          <a class="k-btn" href="/hire">Available for Sprints ↗</a>
        </div>
      </div>
    </div>

    <!-- 6 Tactile Interactive Room Switcher Cards -->
    <div class="h-grid" role="list" aria-label="Interactive sections">
      {#each ROOMS as room, idx}
        <a
          href={room.href}
          class={`h-tile ${idx === activeIdx ? "on" : ""}`}
          onmouseenter={() => selectRoom(idx, false)}
          onfocus={() => selectRoom(idx, false)}
          onclick={(e) => {
            if (window.innerWidth <= 860 && idx !== activeIdx) {
              e.preventDefault();
              selectRoom(idx, true);
            }
          }}
        >
          <div class="ht-top">
            <span class="ht-num">{room.num}</span>
            <span class="k-ar ht-ar" lang="ar"><bdi dir="rtl">{room.ar}</bdi></span>
          </div>
          <div class="ht-name">{room.title}</div>
          <div class="ht-met">{room.metric()}</div>
        </a>
      {/each}
    </div>
  </div>
</section>

<!-- Below-the-Fold Quick Editorial Index (Zero Bloat) -->
<section class="h-below">
  <div class="h-below-grid">
    <div>
      <div class="hb-head">
        <span class="k-kicker">LATEST WRITING</span>
        <a href="/posts" class="hb-all">All {totalPostCount} posts →</a>
      </div>
      <div class="hb-list">
        {#each posts.slice(0, 3) as p, i}
          <a class="hb-row" href={`/posts/${p.slug}`}>
            <span class="hb-n">0{i + 1}</span>
            <div>
              <div class="hb-t">{p.title}</div>
              <div class="hb-s">{p.summary}</div>
            </div>
            <span class="hb-go">↗</span>
          </a>
        {/each}
      </div>
    </div>

    <div>
      <div class="hb-head">
        <span class="k-kicker">OPEN-SOURCE SYSTEMS</span>
        <a href="/oss" class="hb-all">Full hardware rack →</a>
      </div>
      <div class="hb-list">
        {#each systems.slice(0, 4) as sys}
          <a class="hb-row" href={sys.href} target="_blank" rel="noopener noreferrer">
            <span class="hb-n">◆</span>
            <div>
              <div class="hb-t">{sys.name} <span class="hb-tag">{sys.tag}</span></div>
              <div class="hb-s">{sys.desc}</div>
            </div>
            <span class="hb-go">↗</span>
          </a>
        {/each}
      </div>
    </div>
  </div>

  <footer class="h-foot">
    <span>MDHT.ME · ASTRO 5 + SVELTE 5 · OFFLINE-FIRST</span>
    <div class="hf-links">
      <a href="/foods/latest">Latest 7d Food</a>
      <a href="/resume">Resume</a>
      <a href="/now">/now</a>
      <a href="/api/mcp">MCP</a>
      <a href="/rss.xml">RSS</a>
      <a href="https://github.com/standard-librarian" target="_blank" rel="noopener noreferrer">GitHub ↗</a>
    </div>
  </footer>
</section>

<style>
  .h-hero {
    position: relative;
    min-height: calc(100svh - 24px);
    overflow: hidden;
    border-bottom: 3px solid var(--accent);
  }
  .h-gl { position: absolute; inset: 0; z-index: 0; pointer-events: none; }
  .h-gl canvas { width: 100%; height: 100%; display: block; }
  .h-scrim {
    position: absolute; inset: 0; z-index: 1; pointer-events: none;
    background: linear-gradient(95deg, rgba(6,14,92,0.82) 0%, rgba(6,14,92,0.42) 58%, rgba(6,14,92,0.68) 100%);
  }

  .h-marquee {
    position: relative; z-index: 6;
    border-bottom: 2px solid var(--accent);
    background: rgba(5, 10, 56, 0.72);
    overflow: hidden; white-space: nowrap;
    padding: 8px 0; font-size: 10px; font-weight: 700; letter-spacing: 0.18em; text-transform: uppercase;
  }
  .h-mtrack { display: inline-block; animation: hmarq 28s linear infinite; }
  .h-mtrack span { margin-right: 36px; color: var(--accent); }
  @keyframes hmarq { from { transform: translateX(0); } to { transform: translateX(-50%); } }

  .h-inner {
    position: relative; z-index: 5;
    max-width: 1360px; margin: 0 auto;
    padding: 36px 28px 44px;
    display: grid; grid-template-columns: 1.18fr 0.82fr; gap: 36px; align-items: center;
  }

  .h-top-tags { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
  .h-badge {
    background: var(--accent); color: var(--accent-ink);
    padding: 4px 10px; font-size: 10px; font-weight: 700; letter-spacing: 0.15em;
  }
  .h-clock { font-size: 10.5px; font-weight: 700; letter-spacing: 0.14em; color: var(--muted); }

  .h-ar { font-size: clamp(26px, 3.6vw, 46px); color: var(--accent); font-weight: 700; margin-top: 16px; }
  .h-title { font-size: clamp(34px, 5.4vw, 76px); margin-top: 4px; }
  .h-title .hl { color: var(--accent); }
  .h-lead { font-size: clamp(20px, 2vw, 24px); line-height: 1.44; color: var(--muted); max-width: 600px; margin-top: 14px; }

  .h-preview {
    margin-top: 24px;
    border: 2px solid var(--accent);
    background: rgba(5, 11, 64, 0.86);
    backdrop-filter: blur(12px);
    padding: 18px 20px;
  }
  .hp-top { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; flex-wrap: wrap; }
  .hp-metric { font-size: 11px; font-weight: 700; color: var(--good); letter-spacing: 0.1em; }
  .hp-blurb { font-size: 19px; line-height: 1.42; color: var(--ink); margin: 8px 0 14px; }
  .hp-actions { display: flex; gap: 10px; flex-wrap: wrap; }

  .h-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
  .h-tile {
    display: flex; flex-direction: column; justify-content: space-between; gap: 8px;
    padding: 16px 16px 18px; min-height: 132px;
    border: 2px solid rgba(255, 255, 255, 0.24);
    background: rgba(5, 11, 64, 0.72);
    backdrop-filter: blur(10px);
    text-decoration: none; color: var(--ink);
    transition: border-color .15s, transform .15s, background .15s;
  }
  .h-tile:hover, .h-tile.on {
    border-color: var(--accent);
    background: rgba(5, 11, 64, 0.94);
    transform: translateY(-2px);
  }
  .ht-top { display: flex; justify-content: space-between; align-items: baseline; }
  .ht-num { font-size: 10px; font-weight: 700; color: var(--accent); letter-spacing: 0.14em; }
  .ht-ar { font-size: 20px; color: var(--accent); }
  .ht-name { font-family: 'Inter', sans-serif; font-weight: 900; font-size: 20px; letter-spacing: -0.03em; }
  .ht-met { font-size: 10px; color: var(--good); font-weight: 700; letter-spacing: 0.08em; }

  .h-below { max-width: 1360px; margin: 0 auto; padding: 36px 28px 20px; }
  .h-below-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; }
  .hb-head {
    display: flex; justify-content: space-between; align-items: baseline;
    border-bottom: 2px solid var(--accent); padding-bottom: 10px; margin-bottom: 14px;
  }
  .hb-all { font-size: 10.5px; font-weight: 700; color: var(--accent); text-decoration: none; letter-spacing: 0.12em; text-transform: uppercase; }
  .hb-list { display: flex; flex-direction: column; }
  .hb-row {
    display: grid; grid-template-columns: 32px 1fr auto; gap: 12px; align-items: baseline;
    padding: 14px 0; border-bottom: 1px solid var(--line); text-decoration: none; color: var(--ink);
  }
  .hb-row:hover .hb-t { color: var(--accent); }
  .hb-n { font-size: 11px; font-weight: 700; color: var(--accent); }
  .hb-t { font-family: 'Cormorant Garamond', Georgia, serif; font-size: 23px; font-weight: 600; line-height: 1.15; }
  .hb-tag { font-family: var(--font-mono); font-size: 9.5px; color: var(--good); margin-left: 6px; font-weight: 700; }
  .hb-s { font-size: 11.5px; color: var(--muted); margin-top: 4px; line-height: 1.48; }
  .hb-go { color: var(--accent); font-weight: 700; }

  .h-foot {
    margin-top: 34px; padding-top: 16px; border-top: 1px solid var(--line);
    display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap;
    font-size: 10px; font-weight: 700; letter-spacing: 0.14em; color: var(--muted);
  }
  .hf-links { display: flex; gap: 14px; flex-wrap: wrap; }
  .hf-links a { color: var(--accent); text-decoration: none; }

  @media (max-width: 960px) {
    .h-inner { grid-template-columns: 1fr; padding: 20px 14px 28px; gap: 22px; }
    .h-ar { font-size: 24px; margin-top: 12px; }
    .h-title { font-size: 32px; }
    .h-lead { font-size: 18px; }
    .h-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
    .h-tile { min-height: 104px; padding: 12px; }
    .ht-name { font-size: 16px; }
    .h-below { padding: 24px 14px 16px; }
    .h-below-grid { grid-template-columns: 1fr; gap: 28px; }
  }
</style>
