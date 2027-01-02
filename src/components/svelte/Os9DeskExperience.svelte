<script lang="ts">
  import { onMount } from "svelte";

  export interface Os9Post {
    slug: string;
    title: string;
    date: string;
    summary: string;
    tags: string[];
  }

  export interface Os9System {
    name: string;
    tag: string;
    desc: string;
    href: string;
  }

  interface Props {
    posts: Os9Post[];
    totalPostCount: number;
    systems: Os9System[];
    weightDeltaLabel: string;
    weightWeeks: number;
  }

  let { posts, totalPostCount, systems, weightDeltaLabel, weightWeeks }: Props = $props();

  interface QueryHit {
    tag: string;
    label: string;
    bar: string;
    score: string;
    href: string;
  }

  const QUERIES: Record<string, { ask: string; verdict: string; hits: QueryHit[] }> = {
    aws: {
      ask: "how to cut aws transfer family bills?",
      verdict: "Replace $0.30/hr + $0.04/GB with self-hosted Go sftpgo-manager (−95% cost).",
      hits: [
        { tag: "GO", label: "sftpgo-manager", bar: "█████████░", score: "−95%", href: "/oss" },
        { tag: "PROOF", label: "AWS vs SFTPGo Cost Proof", bar: "████████░░", score: "$9.7k/yr", href: "/hire" },
        { tag: "HIRE", label: "Cloud Cost Reduction Sprint", bar: "███████░░░", score: "FIXED", href: "/hire" },
      ],
    },
    mcp: {
      ask: "can agents query mdht.me directly?",
      verdict: "Yes — JSON-RPC 2.0 MCP endpoint exposes 7 live tools with zero OAuth friction.",
      hits: [
        { tag: "MCP", label: "mdht.me/api/mcp", bar: "██████████", score: "7 TOOLS", href: "/api/mcp" },
        { tag: "LLMS", label: "llms.txt + llms-full.txt", bar: "████████░░", score: "200 OK", href: "/llms.txt" },
        { tag: "AI", label: "Working with Claude Code", bar: "███████░░░", score: "POST", href: "/posts/working-with-claude-code" },
      ],
    },
    foods: {
      ask: "today's nutrition & macro synth?",
      verdict: "7-day Cairo ledger with Sankey macro flow + live Web Audio pentatonic sequencer.",
      hits: [
        { tag: "SYNTH", label: "Macro Sequencer (W17)", bar: "██████████", score: "AUDIO", href: "/foods" },
        { tag: "7-DAY", label: "Shareable Latest 7 Days", bar: "████████░░", score: "LIVE", href: "/foods/latest" },
        { tag: "LOG", label: "Daily Food Archive", bar: "███████░░░", score: "LOGS", href: "/days" },
      ],
    },
    weight: {
      ask: "48-week weight progress without absolute kg?",
      verdict: `Shift-invariant trajectory: ${weightDeltaLabel} over ${weightWeeks} weeks (3.2× avg dieter).`,
      hits: [
        { tag: "DELTA", label: `Relative Progress (${weightDeltaLabel})`, bar: "█████████░", score: "3.2× AVG", href: "/weight" },
        { tag: "STUDY", label: "Avg Dieter Benchmark", bar: "████████░░", score: "DATA", href: "/weight/avg-dieter" },
        { tag: "AUDIO", label: "48-Week Vernier Synth", bar: "███████░░░", score: "OP-1", href: "/weight" },
      ],
    },
  };

  const COST_SCALES = [
    { id: "1x", label: "1 ENDPOINT · 1 TB", aws: 259, go: 18, goBars: "█░░░░░░░░░░░░░░░░░░░" },
    { id: "3x", label: "3 ENDPOINTS · 5 TB", aws: 857, go: 42, goBars: "█░░░░░░░░░░░░░░░░░░░" },
    { id: "10x", label: "10 ENDPOINTS · 20 TB", aws: 2990, go: 115, goBars: "█░░░░░░░░░░░░░░░░░░░" },
  ];

  const BOOKS = [
    {
      code: "01",
      file: "ISAGOGE.TXT",
      title: "Isagoge (Al-Īsāghūjī)",
      author: "Athīr al-Dīn al-Abharī",
      arabic: "إيساغوجي — الأبهري",
      tag: "LOGIC",
      note: "Ten pages of razor-sharp predicables, definitions, and syllogistic proof. The mental discipline behind clean Go interfaces and deterministic state machines.",
    },
    {
      code: "02",
      file: "APOSD.TXT",
      title: "A Philosophy of Software Design",
      author: "John Ousterhout",
      tag: "ARCH",
      note: "Deep modules, narrow interfaces, and defining errors out of existence. Why this entire site dropped React for pure Astro + Svelte islands.",
    },
    {
      code: "03",
      file: "DDIA.TXT",
      title: "Designing Data-Intensive Applications",
      author: "Martin Kleppmann",
      tag: "SYSTEMS",
      note: "Replication logs, consensus, idempotent sagas, and why distributed state always fails at the boundaries.",
    },
    {
      code: "04",
      file: "FICCIONES.TXT",
      title: "Ficciones — Library of Babel",
      author: "Jorge Luis Borges",
      tag: "LIT",
      note: "The origin of standard-librarian: hexagonal galleries, indexes of indexes, and the quiet humor of trying to catalog everything.",
    },
    {
      code: "05",
      file: "SULLAM.TXT",
      title: "Al-Sullam al-Munawraq",
      author: "Abd al-Rahman al-Akhdari",
      arabic: "السلم المنورق — الأخضري",
      tag: "LOGIC",
      note: "Formal Aristotelian logic compressed into rhythmic Arabic verse — proof that rigorous systems can also be unforgettable craft.",
    },
  ];

  let queryKey = $state<keyof typeof QUERIES>("aws");
  let customInput = $state("");
  let newsClosed = $state(false);
  let trashEmptied = $state(false);
  let costScaleId = $state("3x");
  let bookIdx = $state(0);
  let topZ = $state(10);

  // Live Edge Probe state (native OS 9 Putty window)
  let ttfbMs = $state<number | null>(null);
  let domMs = $state<number | null>(null);
  let swCached = $state<number>(0);
  let cacheRtt = $state<number | null>(null);
  let liveRtt = $state<number | null>(null);
  let probing = $state(false);

  const activeScale = $derived(COST_SCALES.find((s) => s.id === costScaleId) ?? COST_SCALES[1]);
  const savedMonthly = $derived(activeScale.aws - activeScale.go);
  const savedYearly = $derived(savedMonthly * 12);
  const savedPct = $derived(Math.round((savedMonthly / activeScale.aws) * 100));
  const activeBook = $derived(BOOKS[bookIdx] ?? BOOKS[0]);
  const latestPost = $derived(posts[0]);

  interface WinPos {
    x: number;
    y: number;
    z: number;
    dragging: boolean;
  }

  let wins = $state<Record<string, WinPos>>({
    news: { x: 0, y: 0, z: 6, dragging: false },
    query: { x: 0, y: 0, z: 2, dragging: false },
    txt: { x: 0, y: 0, z: 3, dragging: false },
    voxel: { x: 0, y: 0, z: 4, dragging: false },
    monitor: { x: 0, y: 0, z: 3, dragging: false },
  });

  const activeQuery = $derived.by(() => {
    const q = customInput.trim().toLowerCase();
    if (q) {
      if (q.includes("mcp") || q.includes("ai") || q.includes("agent")) return QUERIES.mcp;
      if (q.includes("food") || q.includes("eat") || q.includes("macro")) return QUERIES.foods;
      if (q.includes("weight") || q.includes("kg") || q.includes("diet")) return QUERIES.weight;
      if (q.includes("aws") || q.includes("cost") || q.includes("sftp") || q.includes("go"))
        return QUERIES.aws;
    }
    return QUERIES[queryKey];
  });

  async function runEdgeProbe(network = false) {
    probing = true;
    try {
      const nav = performance.getEntriesByType("navigation")[0] as
        | PerformanceNavigationTiming
        | undefined;
      if (nav) {
        ttfbMs = Math.max(0, Math.round(nav.responseStart - nav.requestStart));
        domMs = Math.max(0, Math.round(nav.domInteractive));
      }
      const perfFn = (
        window as unknown as {
          __mdhtPerf?: () => Promise<{ sw?: { caches?: Record<string, number> } | null }>;
        }
      ).__mdhtPerf;
      if (perfFn) {
        const res = await perfFn();
        if (res?.sw?.caches) {
          swCached = Object.values(res.sw.caches).reduce((a, b) => a + b, 0);
        }
      }
      if (network) {
        const t0 = performance.now();
        await fetch("/api/weights", { credentials: "same-origin" });
        cacheRtt = Math.max(1, Math.round(performance.now() - t0));
        const t1 = performance.now();
        await fetch(`/api/weights?fresh=1&_=${Date.now()}`, {
          credentials: "same-origin",
          cache: "no-store",
        });
        liveRtt = Math.max(1, Math.round(performance.now() - t1));
      }
    } catch {
      // ignore offline
    } finally {
      probing = false;
    }
  }

  function startDrag(key: string, e: PointerEvent) {
    if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
    const target = e.currentTarget as HTMLElement;
    target.setPointerCapture?.(e.pointerId);
    topZ += 1;
    wins[key].z = topZ;
    wins[key].dragging = true;
    const startX = e.clientX - wins[key].x;
    const startY = e.clientY - wins[key].y;

    const onMove = (ev: PointerEvent) => {
      wins[key].x = Math.max(-180, Math.min(180, ev.clientX - startX));
      wins[key].y = Math.max(-120, Math.min(140, ev.clientY - startY));
    };
    const onUp = () => {
      wins[key].dragging = false;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerup", onUp);
  }

  function focusWin(key: string) {
    topZ += 1;
    wins[key].z = topZ;
  }

  let globeCv = $state<HTMLCanvasElement | null>(null);
  let voxelCv = $state<HTMLCanvasElement | null>(null);
  let pcbCv = $state<HTMLCanvasElement | null>(null);
  let scrollShift = $state(0);

  onMount(() => {
    setTimeout(() => runEdgeProbe(false), 350);

    let rafId = 0;
    let lastScroll = window.scrollY;
    let scrollVel = 0;
    let t = 0;

    const isPaused = () =>
      document.documentElement.dataset.motion === "paused" ||
      document.documentElement.dataset.theme !== "platinum" ||
      (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

    const onScroll = () => {
      const y = window.scrollY;
      scrollVel = Math.min(12, Math.max(-12, (y - lastScroll) * 0.25));
      lastScroll = y;
      scrollShift = Math.min(1, y / 1400);
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    const drawGlobe = () => {
      const cv = globeCv;
      if (!cv) return;
      const ctx = cv.getContext("2d");
      if (!ctx) return;
      const w = cv.width;
      const h = cv.height;
      ctx.clearRect(0, 0, w, h);

      const cx = w * 0.5;
      const cy = h * 0.54;
      const R = Math.min(w * 0.34, h * 0.44);
      const rotY = t * 0.22 + scrollShift * 1.6;
      const tilt = 0.24;

      for (let lat = -60; lat <= 60; lat += 20) {
        const phi = (lat * Math.PI) / 180;
        const r = R * Math.cos(phi);
        const y0 = R * Math.sin(phi);
        for (let lon = 0; lon < 360; lon += 7) {
          const th = (lon * Math.PI) / 180 + rotY;
          const x = r * Math.cos(th);
          const z = r * Math.sin(th);
          const y2 = y0 * Math.cos(tilt) - z * Math.sin(tilt);
          const z2 = y0 * Math.sin(tilt) + z * Math.cos(tilt);
          if (z2 > -R * 0.25) {
            ctx.fillStyle = z2 > 0 ? "rgba(173,172,166,0.58)" : "rgba(173,172,166,0.16)";
            ctx.fillRect(Math.round(cx + x), Math.round(cy + y2), 2, 2);
          }
        }
      }

      for (let lon = 0; lon < 180; lon += 22.5) {
        const th = (lon * Math.PI) / 180 + rotY;
        for (let lat = -84; lat <= 84; lat += 6) {
          const phi = (lat * Math.PI) / 180;
          const x = R * Math.cos(phi) * Math.cos(th);
          const y0 = R * Math.sin(phi);
          const z = R * Math.cos(phi) * Math.sin(th);
          const y2 = y0 * Math.cos(tilt) - z * Math.sin(tilt);
          const z2 = y0 * Math.sin(tilt) + z * Math.cos(tilt);
          if (z2 > -R * 0.15) {
            ctx.fillStyle = z2 > 0 ? "rgba(251,251,248,0.45)" : "rgba(173,172,166,0.14)";
            ctx.fillRect(Math.round(cx + x), Math.round(cy + y2), 2, 2);
          }
        }
      }

      const cPhi = (-30.04 * Math.PI) / 180;
      const cTh = (31.23 * Math.PI) / 180 + rotY;
      const bx = R * Math.cos(cPhi) * Math.cos(cTh);
      const by0 = R * Math.sin(cPhi);
      const bz = R * Math.cos(cPhi) * Math.sin(cTh);
      const by2 = by0 * Math.cos(tilt) - bz * Math.sin(tilt);
      const bz2 = by0 * Math.sin(tilt) + bz * Math.cos(tilt);
      if (bz2 > 0) {
        const pulse = 3 + Math.sin(t * 5) * 1.5;
        ctx.fillStyle = "#ff4238";
        ctx.fillRect(Math.round(cx + bx - 2), Math.round(cy + by2 - 2), 5, 5);
        ctx.strokeStyle = "rgba(255,66,56,0.65)";
        ctx.strokeRect(
          Math.round(cx + bx - pulse - 2),
          Math.round(cy + by2 - pulse - 2),
          Math.round((pulse + 2) * 2),
          Math.round((pulse + 2) * 2)
        );
      }
    };

    const CUBE_V = [
      [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
      [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1],
    ];
    const CUBE_E = [
      [0, 1], [1, 2], [2, 3], [3, 0],
      [4, 5], [5, 6], [6, 7], [7, 4],
      [0, 4], [1, 5], [2, 6], [3, 7],
    ];

    const drawVoxel = () => {
      const cv = voxelCv;
      if (!cv) return;
      const ctx = cv.getContext("2d");
      if (!ctx) return;
      const w = cv.width;
      const h = cv.height;
      ctx.clearRect(0, 0, w, h);

      const ay = t * 0.9 + scrollShift * 3.8;
      const ax = 0.52 + Math.sin(t * 0.5) * 0.2;
      const proj = CUBE_V.map(([x, y, z]) => {
        const x1 = x * Math.cos(ay) - z * Math.sin(ay);
        const z1 = x * Math.sin(ay) + z * Math.cos(ay);
        const y2 = y * Math.cos(ax) - z1 * Math.sin(ax);
        const z2 = y * Math.sin(ax) + z1 * Math.cos(ax);
        const sc = 96 / (3.4 - z2);
        return [w / 2 + x1 * sc, h / 2 + y2 * sc];
      });

      ctx.strokeStyle = "#fff06c";
      ctx.lineWidth = 2;
      for (const [a, b] of CUBE_E) {
        ctx.beginPath();
        ctx.moveTo(Math.round(proj[a][0]), Math.round(proj[a][1]));
        ctx.lineTo(Math.round(proj[b][0]), Math.round(proj[b][1]));
        ctx.stroke();
      }
      ctx.fillStyle = "#ff4238";
      for (const [px, py] of proj) {
        ctx.fillRect(Math.round(px - 2), Math.round(py - 2), 4, 4);
      }
    };

    const drawPcb = () => {
      const cv = pcbCv;
      if (!cv) return;
      const ctx = cv.getContext("2d");
      if (!ctx) return;
      const w = cv.width;
      const h = cv.height;
      ctx.clearRect(0, 0, w, h);

      ctx.fillStyle = "rgba(173,172,166,0.12)";
      for (let y = 14; y < h; y += 16) {
        for (let x = 14; x < w; x += 16) {
          ctx.fillRect(x, y, 1, 1);
        }
      }

      const cx = Math.round(w / 2);
      const cy = Math.round(h / 2);
      const chipW = 154;
      const chipH = 74;

      const traces: [number, number, number, number][] = [
        [28, cy - 28, cx - chipW / 2, cy - 28],
        [28, cy - 10, cx - chipW / 2, cy - 10],
        [28, cy + 10, cx - chipW / 2, cy + 10],
        [28, cy + 28, cx - chipW / 2, cy + 28],
        [cx + chipW / 2, cy - 28, w - 28, cy - 28],
        [cx + chipW / 2, cy - 10, w - 28, cy - 10],
        [cx + chipW / 2, cy + 10, w - 28, cy + 10],
        [cx + chipW / 2, cy + 28, w - 28, cy + 28],
        [cx - 42, 18, cx - 42, cy - chipH / 2],
        [cx, 18, cx, cy - chipH / 2],
        [cx + 42, 18, cx + 42, cy - chipH / 2],
        [cx - 42, cy + chipH / 2, cx - 42, h - 18],
        [cx, cy + chipH / 2, cx, h - 18],
        [cx + 42, cy + chipH / 2, cx + 42, h - 18],
      ];

      ctx.strokeStyle = "rgba(173,172,166,0.34)";
      ctx.lineWidth = 1.5;
      for (const [x1, y1, x2, y2] of traces) {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.fillStyle = "#58575b";
        ctx.fillRect(x1 - 2, y1 - 2, 4, 4);
        ctx.fillRect(x2 - 2, y2 - 2, 4, 4);
      }

      traces.forEach(([x1, y1, x2, y2], idx) => {
        const p = (t * 0.55 + idx * 0.19) % 1;
        const px = x1 + (x2 - x1) * p;
        const py = y1 + (y2 - y1) * p;
        ctx.fillStyle = idx % 3 === 0 ? "#72f5d8" : idx % 3 === 1 ? "#fff06c" : "#ff4238";
        ctx.fillRect(Math.round(px - 2), Math.round(py - 2), 5, 5);
      });

      ctx.fillStyle = "#121218";
      ctx.fillRect(cx - chipW / 2, cy - chipH / 2, chipW, chipH);
      ctx.strokeStyle = "#fbfbf8";
      ctx.lineWidth = 2;
      ctx.strokeRect(cx - chipW / 2, cy - chipH / 2, chipW, chipH);
      ctx.strokeStyle = "#72f5d8";
      ctx.lineWidth = 1;
      ctx.strokeRect(cx - chipW / 2 + 5, cy - chipH / 2 + 5, chipW - 10, chipH - 10);

      ctx.fillStyle = "#fff06c";
      ctx.font = '700 13px "JetBrains Mono", monospace';
      ctx.textAlign = "center";
      ctx.fillText("MDHT 2.0 CORE", cx, cy - 2);
      ctx.fillStyle = "#72f5d8";
      ctx.font = '500 9.5px "JetBrains Mono", monospace';
      ctx.fillText("GO · ASTRO 5 · SW v16", cx, cy + 16);

      ctx.fillStyle = "#adaca6";
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.textAlign = "left";
      ctx.fillText("[GO.BIN]", 32, cy - 42);
      ctx.fillText("U22 · MCP", 32, cy + 52);
      ctx.textAlign = "right";
      ctx.fillText("[ASTRO.EDGE]", w - 32, cy - 42);
      ctx.fillText("C47 · 1MS RTT", w - 32, cy + 52);
    };

    const drawAll = () => {
      drawGlobe();
      drawVoxel();
      drawPcb();
    };

    const loop = () => {
      if (!isPaused()) {
        scrollVel *= 0.92;
        t += 0.02 + Math.abs(scrollVel) * 0.008;
        drawAll();
      }
      rafId = requestAnimationFrame(loop);
    };

    drawAll();
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
    };
  });
</script>

<div class="only-os9" aria-label="OS 9 Workstation Experience">
  <!-- BAND 1: Stippled Wireframe Globe Hero -->
  <section class="os9-hero">
    <div class="os9-hero-wrap">
      <div class="os9-sky">
        <canvas class="os9-globe-cv" width="960" height="360" bind:this={globeCv} aria-hidden="true"></canvas>
      </div>

      <div class="os9-hero-text">
        <p class="os9-kicker os9-kicker-dots os9-hero-kicker">
          <span>Go &amp; MCP Platform</span>
          <span>Cairo 30.04°N · {weightDeltaLabel} ({weightWeeks} wks)</span>
        </p>

        <h1 class="os9-giant">Build. Measure. Ship.</h1>

        <p class="os9-lede">
          Senior backend &amp; AI systems engineer. Go microservices, OAuth 2.0 MCP servers,
          self-hosted infra that cuts AWS bills by 95%, and public daily notebooks.
        </p>

        <div class="os9-hero-btns">
          <span class="os9-live"><a href="/hire" class="os9-btn-go">Hire / Consulting</a></span>
          <a href="/foods" class="os9-btn-ghost">Foods &amp; Macro Synth</a>
          <a href="/weight" class="os9-btn-ghost">Weight ({weightDeltaLabel})</a>
          <a href="/posts" class="os9-btn-ghost">Writing ({totalPostCount})</a>
        </div>
      </div>

      {#if !newsClosed}
        <div
          class={`os9-win os9-win-shadow os9-t-desk os9-news-win ${wins.news.dragging ? "is-dragging" : ""}`}
          style={`transform: translate3d(${wins.news.x}px, ${wins.news.y}px, 0); z-index: ${wins.news.z};`}
          onpointerdown={() => focusWin("news")}
        >
          <div class="os9-win-frame">
            <div class="os9-win-title">
              <button
                type="button"
                class="os9-win-close"
                onclick={() => { newsClosed = true; }}
                aria-label="Close news window"
              >
                [■]
              </button>
              <span
                class="os9-win-drag"
                role="button"
                tabindex="0"
                onpointerdown={(e) => startDrag("news", e)}
              >
                Mdht news
              </span>
            </div>
            <div class="os9-news-body">
              <span>Cairo · SW v16 · 0 KB React</span>
              <a href="/hire" class="os9-news-link">Available for Go &amp; AI/MCP Sprints →</a>
              {#if latestPost}
                <a href={`/posts/${latestPost.slug}`} style="font-size: 11px; color: #28282c;">
                  Latest: {latestPost.title} ↗
                </a>
              {/if}
            </div>
          </div>
        </div>
      {/if}
    </div>

    <div class="os9-hero-stack">
      <ul>
        <li><span class="os9-dot-sq" aria-hidden="true"></span> Go &amp; TypeScript</li>
        <li><span class="os9-dot-sq" aria-hidden="true"></span> 7-Tool MCP Server</li>
        <li><span class="os9-dot-sq" aria-hidden="true"></span> Astro 5 + Svelte 5</li>
        <li><span class="os9-dot-sq" aria-hidden="true"></span> ~1ms SW Offline Cache</li>
        <li><span class="os9-dot-sq" aria-hidden="true"></span> Drag Windows Below ↓</li>
      </ul>
    </div>
  </section>

  <!-- BAND 2: Staggered Overlapping Draggable Desktop -->
  <section class="os9-desk-band">
    <div class="os9-desktop">
      <!-- Window 1: Cobalt Blue TUI Query Console -->
      <div
        class={`os9-win os9-win-shadow os9-t-cobalt os9-w-query ${wins.query.dragging ? "is-dragging" : ""}`}
        style={`transform: translate3d(${wins.query.x}px, ${wins.query.y}px, 0); z-index: ${wins.query.z};`}
        onpointerdown={() => focusWin("query")}
      >
        <div class="os9-win-frame">
          <div class="os9-win-title">
            <span class="os9-win-close">[■]</span>
            <span
              class="os9-win-drag"
              role="button"
              tabindex="0"
              onpointerdown={(e) => startDrag("query", e)}
            >
              Search or ask mdht.me
            </span>
            <span class="os9-win-n">1</span>
          </div>

          <div class="os9-tui-input-row">
            <span style="color: #fff06c; font: 700 12px var(--font-mono);">&gt;</span>
            <input
              type="text"
              class="os9-tui-input"
              placeholder={activeQuery.ask}
              bind:value={customInput}
              aria-label="Ask mdht.me TUI console"
            />
          </div>

          <div class="os9-tui-chips">
            {#each (["aws", "mcp", "foods", "weight"] as const) as k (k)}
              <button
                type="button"
                class={`os9-tui-chip ${queryKey === k && !customInput ? "is-on" : ""}`}
                onclick={() => {
                  queryKey = k;
                  customInput = "";
                }}
              >
                {k.toUpperCase()}
              </button>
            {/each}
          </div>

          <div style="font: 400 12px/1.45 var(--font-mono); color: #fbfbf8;">
            {activeQuery.verdict}
          </div>

          <div class="os9-tui-rows">
            {#each activeQuery.hits as hit (hit.label)}
              <a href={hit.href} class="os9-tui-row" style="text-decoration: none; color: inherit;">
                <span class="os9-tui-tag">{hit.tag}</span>
                <span>{hit.label}</span>
                <span class="os9-tui-bar">{hit.bar} {hit.score}</span>
              </a>
            {/each}
          </div>

          <div class="os9-tui-actions">
            <a href={activeQuery.hits[0].href} class="os9-tui-btn">[ OPEN TOP HIT ]</a>
            <button
              type="button"
              class="os9-tui-btn alt"
              onclick={() => window.dispatchEvent(new Event("cmdk:open"))}
            >
              [ ⌘K FULL SEARCH ]
            </button>
          </div>

          <div class="os9-status">
            <span>F1 Drag titlebar</span>
            <span>F2 Live TUI</span>
            <span>ESC Reset</span>
          </div>
        </div>
      </div>

      <!-- Window 2: Warm Putty SYSTEM.TXT -->
      <div
        class={`os9-win os9-win-shadow os9-t-desk os9-w-txt ${wins.txt.dragging ? "is-dragging" : ""}`}
        style={`transform: translate3d(${wins.txt.x}px, ${wins.txt.y}px, 0); z-index: ${wins.txt.z};`}
        onpointerdown={() => focusWin("txt")}
      >
        <div class="os9-win-frame">
          <div class="os9-win-title">
            <span class="os9-win-close">[■]</span>
            <span
              class="os9-win-drag"
              role="button"
              tabindex="0"
              onpointerdown={(e) => startDrag("txt", e)}
            >
              SYSTEM.TXT
            </span>
            <span class="os9-win-n">2</span>
          </div>

          <ul class="os9-feat-list">
            <li>1ms SW Offline Cache</li>
            <li>Zero React Overhead</li>
            <li>Go + Kafka Sagas</li>
            <li>OAuth 2.0 MCP Server</li>
            <li>SFTPGo −95% AWS Bill</li>
            <li>Web Audio Macro Synth</li>
            <li>Shift-Invariant Weight</li>
            <li>Isagoge &amp; Classical Logic</li>
          </ul>

          <div style="display: flex; gap: 8px; flex-wrap: wrap; padding-top: 6px; border-top: 1px solid #8c8983;">
            <button
              type="button"
              class="os9-tui-btn"
              style="background: #0a0a0c; color: #fbfbf8;"
              onclick={() => { trashEmptied = true; }}
            >
              {trashEmptied ? "[ ✓ REACT.APP DELETED ]" : "[ 🗑 EMPTY REACT.APP ]"}
            </button>
            <a
              href="/oss"
              class="os9-tui-btn alt"
              style="color: #0a0a0c; border-color: #38383d;"
            >
              [ ALL REPOS → ]
            </a>
          </div>
        </div>
      </div>

      <!-- Window 3: Brick Red Rotating Pixel Voxel Cube -->
      <div
        class={`os9-win os9-win-shadow os9-t-brick os9-w-voxel ${wins.voxel.dragging ? "is-dragging" : ""}`}
        style={`transform: translate3d(${wins.voxel.x}px, ${wins.voxel.y}px, 0); z-index: ${wins.voxel.z};`}
        onpointerdown={() => focusWin("voxel")}
      >
        <div class="os9-win-frame" style="padding-bottom: 8px;">
          <div class="os9-win-title">
            <span
              class="os9-win-drag"
              role="button"
              tabindex="0"
              onpointerdown={(e) => startDrag("voxel", e)}
            >
              mdht 2.0
            </span>
          </div>
          <canvas class="os9-voxel-cv" width="200" height="150" bind:this={voxelCv} aria-hidden="true"></canvas>
          <div style="text-align: center; font: 500 10px var(--font-mono); color: #fff06c;">
            SCROLL TO SPIN VOXEL
          </div>
        </div>
      </div>

      <!-- Window 4: Carbon Monitor -->
      <div
        class={`os9-win os9-win-shadow os9-t-carbon os9-w-monitor ${wins.monitor.dragging ? "is-dragging" : ""}`}
        style={`transform: translate3d(${wins.monitor.x}px, ${wins.monitor.y}px, 0); z-index: ${wins.monitor.z};`}
        onpointerdown={() => focusWin("monitor")}
      >
        <div class="os9-win-frame">
          <div class="os9-win-title">
            <span class="os9-win-close">[■]</span>
            <span
              class="os9-win-drag"
              role="button"
              tabindex="0"
              onpointerdown={(e) => startDrag("monitor", e)}
            >
              mdht monitor
            </span>
            <span class="os9-win-n">3</span>
          </div>

          <div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; font-family: var(--font-mono);">
            <div>
              <div style="font-size: 10px; color: #adaca6;">PROGRESS</div>
              <div style="font-size: 18px; font-weight: 700; color: #72f5d8;">{weightDeltaLabel}</div>
              <div style="font-size: 10px; color: #adaca6;">{weightWeeks} wks</div>
            </div>
            <div>
              <div style="font-size: 10px; color: #adaca6;">AWS SAVED</div>
              <div style="font-size: 18px; font-weight: 700; color: #fff06c;">−95%</div>
              <div style="font-size: 10px; color: #adaca6;">sftpgo-go</div>
            </div>
            <div>
              <div style="font-size: 10px; color: #adaca6;">CACHE TTFB</div>
              <div style="font-size: 18px; font-weight: 700; color: #fbfbf8;">~1 ms</div>
              <div style="font-size: 10px; color: #adaca6;">SW v16</div>
            </div>
          </div>

          <div style="font: 400 11px/1.45 var(--font-mono); color: #adaca6; border-top: 1px solid #3a393d; padding-top: 8px;">
            [LIVE] Drag any window titlebar above · Click themes in the top bar to switch worlds.
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- BAND 3: PCB Silicon Die Schematic + indx.co 4-Column Hairline Systems Grid -->
  <section class="os9-section-band">
    <div class="os9-band-wrap">
      <p class="os9-kicker os9-kicker-dots">
        <span>The Engine · Silicon Die Schematic</span>
        <span>4 Open-Source Systems · Zero Client Bloat</span>
      </p>

      <div class="os9-win os9-win-shadow os9-t-carbon">
        <div class="os9-win-frame" style="padding: 14px 8px 8px;">
          <div class="os9-win-title">
            <span class="os9-win-close">[■]</span>
            <span>The engine — MDHT 2.0 DIE</span>
            <span class="os9-win-n">4</span>
          </div>
          <canvas class="os9-pcb-cv" width="960" height="230" bind:this={pcbCv} aria-hidden="true"></canvas>
        </div>
      </div>

      <div class="os9-cols4">
        {#each systems as sys, idx (sys.name)}
          <div class="os9-col4-cell">
            <div class="os9-col4-meta">
              <span>0{idx + 1}</span>
              <span>{sys.tag}</span>
            </div>
            <h3 class="os9-col4-title">{sys.name}</h3>
            <p class="os9-col4-desc">{sys.desc}</p>
            <a
              href={sys.href}
              target="_blank"
              rel="noopener noreferrer"
              class="os9-more-link"
            >
              Inspect repo ↗
            </a>
          </div>
        {/each}
      </div>
    </div>
  </section>

  <!-- BAND 4: Asymmetric Split — Cobalt AWS Cost Proof + Putty Edge Telemetry -->
  <section class="os9-section-band">
    <div class="os9-band-wrap">
      <div class="os9-band-head">
        <div>
          <p class="os9-kicker os9-kicker-dots">
            <span>Measured, Verified, Self-Hosted</span>
            <span>Cloud Savings &amp; Real Browser Telemetry</span>
          </p>
          <h2 class="os9-big">Cut the bill. Keep the speed.</h2>
        </div>
        <a href="/hire" class="os9-btn-go">Book 2-Week Sprint</a>
      </div>

      <div class="os9-pair">
        <!-- Cobalt Cost Proof Window -->
        <div class="os9-win os9-win-shadow os9-t-cobalt">
          <div class="os9-win-frame">
            <div class="os9-win-title">
              <span class="os9-win-close">[■]</span>
              <span>COST_AUDIT.EXE</span>
              <span class="os9-win-n">5</span>
            </div>

            <div class="os9-tui-chips">
              {#each COST_SCALES as sc (sc.id)}
                <button
                  type="button"
                  class={`os9-tui-chip ${costScaleId === sc.id ? "is-on" : ""}`}
                  onclick={() => { costScaleId = sc.id; }}
                >
                  {sc.label}
                </button>
              {/each}
            </div>

            <div class="os9-ascii-bars">
              <div class="os9-ascii-row">
                <div class="os9-ascii-lbl">
                  <span>AWS TRANSFER FAMILY</span>
                  <strong class="os9-tui-tag" style="font-size: 11px;">${activeScale.aws.toLocaleString()}/MO</strong>
                </div>
                <div class="os9-ascii-track" style="color: #ffb4ae;">████████████████████ 100%</div>
              </div>
              <div class="os9-ascii-row">
                <div class="os9-ascii-lbl">
                  <span>SELF-HOSTED SFTPGO (GO)</span>
                  <strong style="color: #fff06c;">${activeScale.go.toLocaleString()}/MO</strong>
                </div>
                <div class="os9-ascii-track" style="color: #72f5d8;">
                  {activeScale.goBars} {100 - savedPct}%
                </div>
              </div>
            </div>

            <div class="os9-kv3">
              <div><span>REDUCTION</span><strong>−{savedPct}%</strong></div>
              <div><span>MONTHLY</span><strong>${savedMonthly.toLocaleString()}</strong></div>
              <div><span>ANNUAL</span><strong style="color: #fff06c;">${savedYearly.toLocaleString()}/YR</strong></div>
            </div>

            <div class="os9-status">
              <span>F1 Go Binary</span>
              <span>F2 Multi-Tenant</span>
              <span>F3 Zero AWS Tax</span>
            </div>
          </div>
        </div>

        <!-- Putty Stone Live Edge Telemetry Window -->
        <div class="os9-win os9-win-shadow os9-t-desk">
          <div class="os9-win-frame">
            <div class="os9-win-title">
              <span class="os9-win-close">[■]</span>
              <span>EDGE_PROBE.SYS</span>
              <span class="os9-win-n">6</span>
            </div>

            <div class="os9-probe-grid">
              <div class="os9-probe-cell">
                <span>PAGE TTFB</span>
                <strong>{ttfbMs !== null ? `${ttfbMs} ms` : "—"}</strong>
              </div>
              <div class="os9-probe-cell">
                <span>DOM READY</span>
                <strong>{domMs !== null ? `${domMs} ms` : "—"}</strong>
              </div>
              <div class="os9-probe-cell">
                <span>SW CACHE</span>
                <strong>{swCached > 0 ? `${swCached} items` : "SW v16"}</strong>
              </div>
              <div class="os9-probe-cell">
                <span>SW vs EDGE</span>
                <strong>
                  {cacheRtt !== null && liveRtt !== null ? `${cacheRtt}ms / ${liveRtt}ms` : "READY"}
                </strong>
              </div>
            </div>

            <div style="display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; margin-top: auto;">
              <span style="font: 500 11px var(--font-mono); color: #28282c;">
                Pure HTML + Svelte islands · 0 KB React
              </span>
              <button
                type="button"
                class="os9-tui-btn"
                style="background: #0a0a0c; color: #fbfbf8;"
                disabled={probing}
                onclick={() => runEdgeProbe(true)}
              >
                {probing ? "[ PROBING… ]" : "[ RUN LIVE PROBE ]"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- BAND 5: Field Notes Directory Window (NOTES.DIR) -->
  <section class="os9-section-band">
    <div class="os9-band-wrap">
      <div class="os9-band-head">
        <div>
          <p class="os9-kicker os9-kicker-dots">
            <span>Written, Explored, Visualized</span>
            <span>{totalPostCount} Technical Field Notes</span>
          </p>
          <h2 class="os9-big">Field Notes</h2>
        </div>
        <a href="/posts" class="os9-btn-ghost">All {totalPostCount} notes →</a>
      </div>

      <div class="os9-win os9-win-shadow os9-t-carbon">
        <div class="os9-win-frame">
          <div class="os9-win-title">
            <span class="os9-win-close">[■]</span>
            <span>NOTES.DIR — /posts</span>
            <span class="os9-win-n">7</span>
          </div>

          <div class="os9-dir-list">
            {#each posts as post, idx (post.slug)}
              <a href={`/posts/${post.slug}`} class="os9-dir-row">
                <span class="os9-dir-idx">{String(idx + 1).padStart(2, "0")}</span>
                <div class="os9-dir-main">
                  <div class="os9-dir-title">{post.title}</div>
                  <div class="os9-dir-sum">{post.summary}</div>
                </div>
                <div class="os9-dir-tags">
                  {#each post.tags.slice(0, 2) as tg (tg)}
                    <span class="os9-dir-tag">{tg}</span>
                  {/each}
                </div>
                <span class="os9-dir-date">
                  {new Date(post.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })} ↗
                </span>
              </a>
            {/each}
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- BAND 6: Classical Logic & Engineering Library Two-Window Desk -->
  <section class="os9-section-band" style="padding-bottom: 52px;">
    <div class="os9-band-wrap">
      <p class="os9-kicker os9-kicker-dots">
        <span>Read, Annotated, Indexed</span>
        <span>Cairo Bookshelf · Classical Logic &amp; Systems</span>
      </p>

      <div class="os9-pair">
        <div class="os9-win os9-win-shadow os9-t-desk">
          <div class="os9-win-frame">
            <div class="os9-win-title">
              <span class="os9-win-close">[■]</span>
              <span>LIBRARY.IDX</span>
              <span class="os9-win-n">8</span>
            </div>

            <div class="os9-lib-dir">
              {#each BOOKS as bk, idx (bk.code)}
                <button
                  type="button"
                  class={`os9-lib-row ${bookIdx === idx ? "is-on" : ""}`}
                  onclick={() => { bookIdx = idx; }}
                >
                  <span>{bk.code}</span>
                  <span style="flex: 1; text-align: left;">{bk.file}</span>
                  <span>[{bk.tag}]</span>
                </button>
              {/each}
            </div>
          </div>
        </div>

        <div class="os9-win os9-win-shadow os9-t-cobalt">
          <div class="os9-win-frame">
            <div class="os9-win-title">
              <span class="os9-win-close">[■]</span>
              <span>{activeBook.file}</span>
              <span class="os9-win-n">9</span>
            </div>

            <div style="display: flex; justify-content: space-between; align-items: baseline; gap: 10px; flex-wrap: wrap;">
              <span class="os9-tui-tag">{activeBook.tag}</span>
              {#if activeBook.arabic}
                <span lang="ar" dir="rtl" style="font-family: 'Amiri', Georgia, serif; font-size: 1.15rem; color: #fff06c;">
                  {activeBook.arabic}
                </span>
              {/if}
            </div>

            <h3 style="margin: 4px 0 0; font-size: 1.3rem; color: #fff06c; letter-spacing: -0.02em;">
              {activeBook.title}
            </h3>
            <div style="font: 500 11.5px var(--font-mono); color: #72f5d8;">
              {activeBook.author}
            </div>
            <p style="margin: 6px 0 0; font-size: 13.5px; line-height: 1.55; color: #fbfbf8;">
              {activeBook.note}
            </p>

            <div class="os9-status">
              <span>F1 Select file</span>
              <span>F2 Cairo Shelf</span>
              <span><a href="/about" style="color: #0a0a0c; text-decoration: underline;">About →</a></span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</div>
