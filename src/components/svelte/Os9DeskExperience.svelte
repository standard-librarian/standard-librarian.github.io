<script lang="ts">
  import { onMount } from "svelte";

  interface Props {
    postCount: number;
    weightDeltaLabel: string;
    weightWeeks: number;
    latestPostSlug?: string;
    latestPostTitle?: string;
  }

  let {
    postCount,
    weightDeltaLabel,
    weightWeeks,
    latestPostSlug,
    latestPostTitle,
  }: Props = $props();

  // Interactive TUI Query Console inside Cobalt Window 1 (indx.co Search/Ask style)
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
        { tag: "PROOF", label: "AWS vs SFTPGo Cost Bar", bar: "████████░░", score: "$9.7k/yr", href: "/hire" },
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
        { tag: "LOG", label: "Gemini Ingest Flow", bar: "███████░░░", score: "HASH", href: "/days" },
      ],
    },
    weight: {
      ask: "48-week weight progress without absolute kg?",
      verdict: `Shift-invariant trajectory: ${weightDeltaLabel} over ${weightWeeks} weeks (3.2× avg dieter).`,
      hits: [
        { tag: "DELTA", label: `Relative Progress (${weightDeltaLabel})`, bar: "█████████░", score: "3.2× AVG", href: "/weight" },
        { tag: "STUDY", label: "Avg Dieter Benchmark Page", bar: "████████░░", score: "DATA", href: "/weight/avg-dieter" },
        { tag: "AUDIO", label: "48-Week Vernier Synth", bar: "███████░░░", score: "OP-1", href: "/weight" },
      ],
    },
  };

  let queryKey = $state<keyof typeof QUERIES>("aws");
  let customInput = $state("");
  let newsClosed = $state(false);
  let trashEmptied = $state(false);
  let topZ = $state(10);

  // Window drag offsets + z-index stacking (indx.co pointer-draggable desk windows!)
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
      scrollShift = Math.min(1, y / 1200);
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    // 1) Stippled Wireframe Globe (indx.co Hero Sky!)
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
      const rotY = t * 0.22 + scrollShift * 1.4;
      const tilt = 0.24;

      // Latitude dotted rings
      ctx.fillStyle = "rgba(173, 172, 166, 0.42)";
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
            const alpha = z2 > 0 ? 0.58 : 0.16;
            ctx.fillStyle = `rgba(173,172,166,${alpha})`;
            ctx.fillRect(Math.round(cx + x), Math.round(cy + y2), 2, 2);
          }
        }
      }

      // Longitude meridians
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

      // Glowing Cairo Beacon (30.04°N, 31.23°E)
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

    // 2) Rotating Pixelated Wireframe Voxel Cube (indx 6.1 brick window!)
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

      const ay = t * 0.9 + scrollShift * 3.5;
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

    // 3) Animated PCB / Silicon Die Schematic (indx.co The Engine PCB!)
    const drawPcb = () => {
      const cv = pcbCv;
      if (!cv) return;
      const ctx = cv.getContext("2d");
      if (!ctx) return;
      const w = cv.width;
      const h = cv.height;
      ctx.clearRect(0, 0, w, h);

      // Subtle copper grid
      ctx.fillStyle = "rgba(173,172,166,0.12)";
      for (let y = 14; y < h; y += 16) {
        for (let x = 14; x < w; x += 16) {
          ctx.fillRect(x, y, 1, 1);
        }
      }

      const cx = Math.round(w / 2);
      const cy = Math.round(h / 2);
      const chipW = 148;
      const chipH = 74;

      // Bus traces radiating left & right + top & bottom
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
        // Terminal solder pads
        ctx.fillStyle = "#58575b";
        ctx.fillRect(x1 - 2, y1 - 2, 4, 4);
        ctx.fillRect(x2 - 2, y2 - 2, 4, 4);
      }

      // Animated glowing data packets racing along traces
      traces.forEach(([x1, y1, x2, y2], idx) => {
        const p = (t * 0.55 + idx * 0.19) % 1;
        const px = x1 + (x2 - x1) * p;
        const py = y1 + (y2 - y1) * p;
        ctx.fillStyle = idx % 3 === 0 ? "#72f5d8" : idx % 3 === 1 ? "#fff06c" : "#ff4238";
        ctx.fillRect(Math.round(px - 2), Math.round(py - 2), 5, 5);
      });

      // Central Silicon Die Package
      ctx.fillStyle = "#121218";
      ctx.fillRect(cx - chipW / 2, cy - chipH / 2, chipW, chipH);
      ctx.strokeStyle = "#fbfbf8";
      ctx.lineWidth = 2;
      ctx.strokeRect(cx - chipW / 2, cy - chipH / 2, chipW, chipH);
      ctx.strokeStyle = "#72f5d8";
      ctx.lineWidth = 1;
      ctx.strokeRect(cx - chipW / 2 + 5, cy - chipH / 2 + 5, chipW - 10, chipH - 10);

      // Chip & Silkscreen labels
      ctx.fillStyle = "#fff06c";
      ctx.font = '700 13px "JetBrains Mono", monospace';
      ctx.textAlign = "center";
      ctx.fillText("MDHT 2.0 CORE", cx, cy - 2);
      ctx.fillStyle = "#72f5d8";
      ctx.font = '500 9.5px "JetBrains Mono", monospace';
      ctx.fillText("GO · ASTRO 5 · SW v13", cx, cy + 16);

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
  <!-- BAND 1: indx.co-style Hero with Stippled Wireframe Globe + Floating News Window -->
  <section class="os9-hero">
    <div class="os9-hero-wrap">
      <div class="os9-sky">
        <canvas class="os9-globe-cv" width="960" height="360" bind:this={globeCv} aria-hidden="true"></canvas>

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
                <span>Cairo · SW v13 · 0 KB React</span>
                <a href="/hire" class="os9-news-link">Available for Go &amp; AI/MCP Sprints →</a>
                {#if latestPostSlug && latestPostTitle}
                  <a href={`/posts/${latestPostSlug}`} style="font-size: 11px; color: #28282c;">
                    Latest: {latestPostTitle} ↗
                  </a>
                {/if}
              </div>
            </div>
          </div>
        {/if}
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
          <a href="/hire" class="os9-btn-go os9-live">Hire / Consulting</a>
          <a href="/foods" class="os9-btn-ghost">Foods &amp; Macro Synth</a>
          <a href="/weight" class="os9-btn-ghost">Weight ({weightDeltaLabel})</a>
          <a href="/posts" class="os9-btn-ghost">Writing ({postCount})</a>
        </div>
      </div>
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

  <!-- BAND 2: Staggered Overlapping Draggable Multi-Color OS Windows (indx.co deskBand) -->
  <section class="os9-desk-band">
    <div class="os9-desktop">
      <!-- WINDOW 1: Cobalt Blue TUI Query Console -->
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

      <!-- WINDOW 2: Warm Putty Stone FEATURES.TXT Directory -->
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

      <!-- WINDOW 3: Brick Red Rotating Pixel Voxel Cube -->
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

      <!-- WINDOW 4: Carbon Dark Monitor Telemetry -->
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
              <div style="font-size: 10px; color: #adaca6;">SW v13</div>
            </div>
          </div>

          <div style="font: 400 11px/1.45 var(--font-mono); color: #adaca6; border-top: 1px solid #3a393d; padding-top: 8px;">
            [LIVE] Drag any window titlebar above to rearrange the desk · Switch themes anytime in the top bar.
          </div>
        </div>
      </div>
    </div>

    <!-- BAND 3: Full-Width Animated PCB / Silicon Die Schematic (indx.co The Engine!) -->
    <div class="os9-pcb-band">
      <p class="os9-kicker os9-kicker-dots">
        <span>The Engine · Silicon Die Schematic</span>
        <span>Live Bus Telemetry · Zero Client Bloat</span>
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
    </div>
  </section>
</div>
