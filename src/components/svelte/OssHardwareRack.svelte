<script lang="ts">
  import { onMount } from "svelte";
  import type { GitHubRepo, GitHubPR } from "@/lib/github";
  import { playTone } from "@/src/lib/sound";

  let {
    repos = [],
    prs = [],
    lastUpdated = "",
  }: {
    repos: GitHubRepo[];
    prs: GitHubPR[];
    lastUpdated?: string;
  } = $props();

  type Algo = "bucket" | "fixed" | "sliding";
  let algo = $state<Algo>("bucket");
  let refillRate = $state(3);
  let capacity = $state(12);
  let passed = $state(0);
  let dropped = $state(0);
  let liveTokens = $state(12);
  let canvasEl: HTMLCanvasElement | undefined;
  let burstFn: (() => void) | null = null;
  let resetFn: (() => void) | null = null;

  const SIGNATURE = [
    {
      name: "sftpgo-manager",
      hp: "12HP · WIDE",
      lang: "Go · MinIO · K8s",
      metric: "30× LOWER COST · $0.30/GB GONE",
      desc: "Self-hosted multi-tenant SFTP replacing AWS Transfer Family with deterministic Go control-plane automation.",
      href: "https://github.com/standard-librarian/sftpgo-manager",
      wide: true,
    },
    {
      name: "shapeshifter",
      hp: "8HP · STD",
      lang: "Go · Echo / Gin / Chi / Fiber",
      metric: "VERSIONED HTTP CONTRACTS",
      desc: "Versioned JSON HTTP middleware for Go backends — evolve API schemas cleanly without breaking legacy clients.",
      href: "https://github.com/standard-librarian/shapeshifter",
      wide: false,
    },
    {
      name: "rabbitmq-super-stream",
      hp: "8HP · STD",
      lang: "PHP + Embedded Go Sidecar",
      metric: "PUBLISHED ON PACKAGIST",
      desc: "Hybrid PHP + Go sidecar enabling zero-downtime migration of legacy monolith queues onto RabbitMQ Super Streams.",
      href: "https://github.com/standard-librarian/rabbitmq-super-stream",
      wide: false,
    },
    {
      name: "context-engineer",
      hp: "8HP · STD",
      lang: "AI · MCP · Hybrid Search",
      metric: "LOCAL SEMANTIC + FTS5",
      desc: "Local-first organizational knowledge graph and sub-10ms semantic search bridging docs and coding agents.",
      href: "https://github.com/standard-librarian/context-engineer",
      wide: false,
    },
  ];

  // Merge live GitHub repos cleanly with signature cards (avoid duplicates)
  const sigNames = new Set(SIGNATURE.map((s) => s.name.toLowerCase()));
  const extraRepos = $derived(
    repos.filter((r) => !sigNames.has(r.name.toLowerCase())).slice(0, 6)
  );
  const mergedCount = $derived(prs.filter((p) => p.merged_at).length);

  onMount(() => {
    const cv = canvasEl;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;

    let W = 640, H = 230;
    let tokens = capacity;
    let windowCount = 0;
    let windowStart = performance.now();
    let slidingStamps: number[] = [];
    let lastRefill = performance.now();
    let pkts: { x: number; y: number; vx: number; vy: number; ok: boolean; past: boolean }[] = [
      { x: 60, y: 78, vx: 5.5, vy: 0, ok: true, past: false },
      { x: 165, y: 86, vx: 5.8, vy: 0, ok: true, past: false },
      { x: 390, y: 68, vx: 5.6, vy: 0, ok: true, past: true },
      { x: 470, y: 82, vx: 5.4, vy: 0, ok: true, past: true },
      { x: 430, y: 152, vx: 3.6, vy: 1.4, ok: false, past: true },
    ];

    const rs = () => {
      const r = cv.parentElement?.getBoundingClientRect();
      if (!r) return;
      const d = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.max(260, r.width);
      H = Math.max(190, r.height);
      cv.width = Math.round(W * d);
      cv.height = Math.round(H * d);
      ctx.setTransform(d, 0, 0, d, 0, 0);
    };
    const ro = new ResizeObserver(rs);
    if (cv.parentElement) ro.observe(cv.parentElement);
    rs();

    const fireOne = () => {
      const now = performance.now();
      let ok = false;
      if (algo === "bucket") {
        if (tokens >= 1) { tokens--; ok = true; }
      } else if (algo === "fixed") {
        if (now - windowStart >= 3000) { windowStart = now; windowCount = 0; }
        if (windowCount < capacity) { windowCount++; ok = true; }
      } else {
        slidingStamps = slidingStamps.filter((t) => now - t < 3000);
        if (slidingStamps.length < capacity) { slidingStamps.push(now); ok = true; }
      }
      if (ok) passed++; else dropped++;
      pkts.push({ x: 18, y: H * 0.36 + (Math.random() - 0.5) * 24, vx: 5.2 + Math.random() * 1.6, vy: 0, ok, past: false });
    };

    burstFn = () => {
      for (let i = 0; i < 12; i++) setTimeout(fireOne, i * 28);
      playTone(500, 0.14, "square", 0.035);
    };
    resetFn = () => {
      tokens = capacity; windowCount = 0; slidingStamps = []; passed = 0; dropped = 0;
      playTone(392, 0.14, "triangle", 0.035);
    };

    const autoTimer = setInterval(fireOne, 360);
    let alive = true, raf = 0;

    const draw = (now: number) => {
      if (!alive) return;
      if (algo === "bucket" && now - lastRefill >= 1000 / refillRate) {
        lastRefill = now;
        if (tokens < capacity) tokens++;
      } else if (algo === "fixed" && now - windowStart >= 3000) {
        windowStart = now; windowCount = 0;
      } else if (algo === "sliding") {
        slidingStamps = slidingStamps.filter((t) => now - t < 3000);
      }

      const remaining = algo === "bucket"
        ? Math.min(tokens, capacity)
        : algo === "fixed"
          ? Math.max(0, capacity - windowCount)
          : Math.max(0, capacity - slidingStamps.length);
      liveTokens = remaining;

      ctx.fillStyle = "#070709";
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "rgba(255,184,0,0.06)";
      ctx.lineWidth = 1;
      for (let x = 0; x < W; x += 28) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = 0; y < H; y += 28) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

      const bx = W * 0.42, bw = 88, by = 32, bh = H - 54;
      ctx.fillStyle = "rgba(255,255,255,0.04)";
      ctx.fillRect(10, H * 0.24, bx - 16, H * 0.24);
      ctx.fillStyle = "rgba(94,255,169,0.06)";
      ctx.fillRect(bx + bw + 8, H * 0.14, W - (bx + bw + 18), H * 0.36);
      ctx.fillStyle = "rgba(255,94,87,0.08)";
      ctx.fillRect(bx + bw + 8, H * 0.58, W - (bx + bw + 18), H * 0.32);

      ctx.font = "700 9.5px 'JetBrains Mono', monospace";
      ctx.fillStyle = "#b8b2c4"; ctx.fillText("INGRESS →", 16, H * 0.20);
      ctx.fillStyle = "#5effa9"; ctx.fillText("200 PASS ✓", bx + bw + 16, H * 0.24);
      ctx.fillStyle = "#ff5e57"; ctx.fillText("429 REJECT ✕", bx + bw + 16, H * 0.68);
      ctx.fillStyle = "#ffb800";
      ctx.fillText(algo === "bucket" ? "TOKEN BUCKET" : algo === "fixed" ? "FIXED 3S WIN" : "SLIDING LOG", bx, by - 8);

      ctx.strokeStyle = "#ffb800"; ctx.lineWidth = 2;
      ctx.strokeRect(bx, by, bw, bh);
      const slotH = (bh - 14) / capacity;
      for (let i = 0; i < capacity; i++) {
        ctx.fillStyle = i < remaining ? "#ffb800" : "rgba(255,255,255,0.08)";
        ctx.fillRect(bx + 8, by + bh - 8 - (i + 1) * slotH, bw - 16, Math.max(3, slotH - 2.5));
      }

      pkts = pkts.filter((p) => p.x < W + 16 && p.y < H + 20);
      pkts.forEach((p) => {
        p.x += p.vx;
        if (!p.past && p.x >= bx + bw * 0.5) {
          p.past = true;
          if (!p.ok) { p.vy = 2.8; p.vx = 3.6; }
        }
        if (!p.ok && p.past) {
          p.y += p.vy; p.vy += 0.14;
          if (p.y > H * 0.84) { p.y = H * 0.84; p.vy *= -0.4; }
        }
        ctx.fillStyle = !p.past ? "#f5f0e6" : p.ok ? "#5effa9" : "#ff5e57";
        ctx.fillRect(p.x, p.y, 13, 7);
      });

      raf = requestAnimationFrame(draw);
    };
    // Paint frame 1 synchronously immediately on mount!
    draw(performance.now());

    return () => {
      alive = false;
      clearInterval(autoTimer);
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  });
</script>

<div class="o-wrap">
  <header class="o-head">
    <div>
      <div class="k-kicker">OPEN SOURCE · GITHUB.COM/STANDARD-LIBRARIAN {lastUpdated ? `· SYNCED` : ""}</div>
      <div class="k-ar o-ar" lang="ar"><bdi dir="rtl">الأَسْطُرْلَاب — المَشَارِيعُ المَفْتُوحَة</bdi></div>
      <h1 class="k-disp o-h1">SYSTEMS HARDWARE RACK.</h1>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <a class="k-btn solid" href="https://github.com/standard-librarian" target="_blank" rel="noopener noreferrer">GitHub Profile ↗</a>
      <a class="k-btn" href="/posts/rate-limiting-algorithms-visualized">Rate Limiting Post ↗</a>
    </div>
  </header>

  <!-- 3-Algorithm Interactive Rate-Limiter Lab -->
  <section class="sim-rack">
    <div class="sim-ctrl">
      <div class="k-kicker">LIVE RATE-LIMITER LAB · SWITCH ALGORITHMS</div>
      <div class="algo-tabs">
        <button type="button" class={`at ${algo === "bucket" ? "on" : ""}`} onclick={() => (algo = "bucket")}>Token Bucket</button>
        <button type="button" class={`at ${algo === "fixed" ? "on" : ""}`} onclick={() => (algo = "fixed")}>Fixed Window</button>
        <button type="button" class={`at ${algo === "sliding" ? "on" : ""}`} onclick={() => (algo = "sliding")}>Sliding Log</button>
      </div>

      <div class="dial-row">
        <span>REFILL RATE: <strong style="color:var(--accent)">{refillRate} tok/s</strong></span>
        <span>CAPACITY: <strong style="color:var(--accent)">{capacity}</strong></span>
      </div>
      <input type="range" min="1" max="8" step="1" bind:value={refillRate} />
      <input type="range" min="6" max="18" step="2" bind:value={capacity} />

      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
        <button class="k-btn solid" type="button" onclick={() => burstFn?.()}>⚡ Burst +12</button>
        <button class="k-btn" type="button" onclick={() => resetFn?.()}>↺ Reset</button>
      </div>

      <div class="leds">
        <span style="color:#5effa9">200 OK: <strong>{passed}</strong></span>
        <span style="color:#ff5e57">429 DROP: <strong>{dropped}</strong></span>
        <span style="color:var(--accent)">AVAIL: <strong>{liveTokens}/{capacity}</strong></span>
      </div>
    </div>
    <div class="sim-screen"><canvas bind:this={canvasEl}></canvas></div>
  </section>

  <!-- Asymmetric Eurorack Signature Modules -->
  <section class="eurorack">
    {#each SIGNATURE as r}
      <a class={`mod ${r.wide ? "wide" : "std"}`} href={r.href} target="_blank" rel="noopener noreferrer">
        <div>
          <div class="screws"><span>{r.hp}</span><span class="jacks"><i class="jack"></i><i class="jack c"></i></span></div>
          <h2 class="mod-name">{r.name}</h2>
          <div class="mod-badge">{r.metric}</div>
          <p class="k-serif mod-desc">{r.desc}</p>
        </div>
        <div class="mod-foot"><span>{r.lang}</span><span>GITHUB ↗</span></div>
      </a>
    {/each}
    {#each extraRepos as r}
      <a class="mod std" href={r.html_url} target="_blank" rel="noopener noreferrer">
        <div>
          <div class="screws"><span>LIVE REPO · {r.language || "Code"}</span><span class="jacks"><i class="jack"></i></span></div>
          <h2 class="mod-name">{r.name}</h2>
          {#if r.stargazers_count > 0}<div class="mod-badge">{r.stargazers_count} ★</div>{/if}
          <p class="k-serif mod-desc">{r.description || "Open-source repository."}</p>
        </div>
        <div class="mod-foot"><span>{r.forks_count} forks</span><span>GITHUB ↗</span></div>
      </a>
    {/each}
  </section>

  {#if prs.length > 0}
    <section class="pr-box">
      <div class="pr-head">
        <span class="k-kicker">RECENT PULL REQUESTS · {mergedCount} MERGED / {prs.length} TOTAL</span>
      </div>
      <div class="pr-list">
        {#each prs.slice(0, 10) as pr}
          <a class="pr-row" href={pr.html_url} target="_blank" rel="noopener noreferrer">
            <span class={`pr-st ${pr.merged_at ? "m" : "o"}`}>{pr.merged_at ? "MERGED" : pr.state.toUpperCase()}</span>
            <span class="pr-title">{pr.title}</span>
            <span class="pr-repo">{pr.repo}</span>
          </a>
        {/each}
      </div>
    </section>
  {/if}
</div>

<style>
  .o-wrap { max-width: 1340px; margin: 0 auto; padding: 24px 28px 24px; display: flex; flex-direction: column; gap: 22px; }
  .o-head { display: flex; justify-content: space-between; align-items: flex-end; gap: 14px; flex-wrap: wrap; }
  .o-ar { font-size: clamp(24px, 3.2vw, 38px); color: var(--accent); margin-top: 6px; }
  .o-h1 { font-size: clamp(30px, 4.6vw, 58px); margin-top: 2px; }

  .sim-rack {
    border: 2px solid var(--accent); background: var(--surface); padding: 20px;
    display: grid; grid-template-columns: 360px 1fr; gap: 22px; align-items: center;
  }
  .algo-tabs { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; margin: 12px 0; }
  .at {
    background: #0b0b0e; border: 1.5px solid var(--line); color: var(--muted);
    padding: 7px 4px; font: inherit; font-size: 9px; font-weight: 700; text-transform: uppercase; cursor: pointer;
  }
  .at.on, .at:hover { background: var(--accent); color: var(--accent-ink); border-color: var(--accent); }
  .dial-row { display: flex; justify-content: space-between; font-size: 10px; margin-bottom: 4px; }
  .sim-ctrl input[type="range"] { width: 100%; accent-color: var(--accent); cursor: pointer; margin: 3px 0; }
  .leds { display: flex; gap: 14px; margin-top: 12px; font-size: 10px; font-weight: 700; letter-spacing: 0.1em; }
  .sim-screen { width: 100%; height: 230px; background: #070709; border: 2px solid rgba(255,184,0,0.45); overflow: hidden; }
  .sim-screen canvas { width: 100%; height: 100%; display: block; }

  .eurorack { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 14px; }
  .mod {
    border: 2px solid var(--line); background: var(--surface); padding: 20px;
    display: flex; flex-direction: column; justify-content: space-between; gap: 12px;
    text-decoration: none; color: var(--ink); transition: border-color .15s, transform .15s;
  }
  .mod:hover { border-color: var(--accent); transform: translateY(-2px); }
  .mod.wide { grid-column: span 6; border-color: rgba(255,184,0,0.42); background: var(--surface-2); }
  .mod.std { grid-column: span 4; }
  .screws { display: flex; justify-content: space-between; align-items: center; font-size: 9.5px; color: var(--muted); letter-spacing: 0.12em; }
  .jacks { display: flex; gap: 5px; }
  .jack { width: 10px; height: 10px; border-radius: 50%; border: 2px solid var(--accent); display: inline-block; }
  .jack.c { border-color: #4cd3e0; }
  .mod-name { font-family: 'Inter', sans-serif; font-weight: 900; font-size: 22px; letter-spacing: -0.03em; margin: 6px 0 0; }
  .mod-badge { display: inline-block; background: rgba(255,184,0,0.14); color: var(--accent); padding: 3px 8px; font-size: 9.5px; font-weight: 700; margin-top: 6px; }
  .mod-desc { font-size: 19px; color: var(--muted); line-height: 1.42; margin: 10px 0 0; }
  .mod-foot { display: flex; justify-content: space-between; font-size: 10px; font-weight: 700; color: var(--accent); border-top: 1px solid var(--line); padding-top: 10px; }

  .pr-box { border: 2px solid var(--line); background: var(--surface); padding: 20px; }
  .pr-head { margin-bottom: 12px; }
  .pr-list { display: flex; flex-direction: column; }
  .pr-row {
    display: grid; grid-template-columns: 74px 1fr auto; gap: 12px; align-items: baseline;
    padding: 10px 0; border-bottom: 1px solid var(--line); text-decoration: none; color: var(--ink); font-size: 12px;
  }
  .pr-row:hover .pr-title { color: var(--accent); }
  .pr-st { font-size: 9px; font-weight: 700; padding: 2px 6px; text-align: center; }
  .pr-st.m { background: rgba(94,255,169,0.15); color: #5effa9; }
  .pr-st.o { background: rgba(255,184,0,0.15); color: var(--accent); }
  .pr-repo { font-size: 10px; color: var(--muted); }

  @media (max-width: 960px) {
    .o-wrap { padding: 16px 14px 16px; }
    .sim-rack { grid-template-columns: 1fr; }
    .eurorack { grid-template-columns: 1fr; }
    .mod.wide, .mod.std { grid-column: span 1; }
    .pr-row { grid-template-columns: 64px 1fr; }
    .pr-repo { display: none; }
  }
</style>
