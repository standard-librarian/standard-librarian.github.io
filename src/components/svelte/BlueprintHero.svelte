<script lang="ts">
  import { onMount } from "svelte";
  import McpQuickCopy from "./McpQuickCopy.svelte";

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

  type Persona = "engineer" | "human";
  type FieldMode = "ascii" | "mashrabiya";

  let persona = $state<Persona>("engineer");
  let fieldMode = $state<FieldMode>("ascii");
  let manualField = $state(false);
  let canvasEl = $state<HTMLCanvasElement | null>(null);
  let sheetEl = $state<HTMLElement | null>(null);

  function setPersona(next: Persona) {
    persona = next;
    if (!manualField) {
      fieldMode = next === "engineer" ? "ascii" : "mashrabiya";
    }
    try {
      localStorage.setItem("mdht_persona", next);
    } catch {
      // ignore storage quota errors
    }
  }

  function setField(next: FieldMode) {
    manualField = true;
    fieldMode = next;
  }

  onMount(() => {
    try {
      const saved = localStorage.getItem("mdht_persona");
      if (saved === "human" || saved === "engineer") {
        persona = saved;
        fieldMode = saved === "engineer" ? "ascii" : "mashrabiya";
      }
    } catch {
      // ignore
    }

    const cv = canvasEl;
    const sheet = sheetEl;
    if (!cv || !sheet) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = 600;
    let height = 340;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let pointerX = width * 0.72;
    let pointerY = height * 0.45;
    let targetX = pointerX;
    let targetY = pointerY;
    let t = 0;
    let rafId = 0;
    let visible = true;

    const resize = () => {
      const rect = cv.getBoundingClientRect();
      width = Math.max(240, Math.round(rect.width));
      height = Math.max(200, Math.round(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(width * dpr);
      cv.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(cv);

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
        if (visible && !rafId && !reducedMotion) {
          rafId = requestAnimationFrame(loop);
        }
      },
      { threshold: 0.02 }
    );
    io.observe(sheet);

    const onPointerMove = (e: PointerEvent) => {
      const rect = cv.getBoundingClientRect();
      targetX = e.clientX - rect.left;
      targetY = e.clientY - rect.top;
      if (reducedMotion) drawFrame();
    };

    sheet.addEventListener("pointermove", onPointerMove, { passive: true });

    const ASCII_CHARS = " ·:+*#@";

    const drawAsciiField = () => {
      ctx.clearRect(0, 0, width, height);
      const stepX = width < 480 ? 16 : 15;
      const stepY = width < 480 ? 18 : 17;
      const cols = Math.ceil(width / stepX);
      const rows = Math.ceil(height / stepY);

      ctx.font = '600 11px "JetBrains Mono", ui-monospace, monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      for (let r = 0; r < rows; r++) {
        const y = r * stepY + stepY * 0.5;
        for (let c = 0; c < cols; c++) {
          const x = c * stepX + stepX * 0.5;
          const dist = Math.hypot(x - pointerX, y - pointerY);
          const wave =
            Math.sin(c * 0.28 + t) +
            Math.cos(r * 0.36 - t * 0.82) +
            Math.exp(-dist / 105) * 2.75;
          const norm = (wave + 2.2) / 5.7;
          const idx = Math.max(
            0,
            Math.min(ASCII_CHARS.length - 1, Math.floor(norm * ASCII_CHARS.length))
          );
          if (idx === 0) continue;

          if (idx >= 5) {
            ctx.fillStyle = "rgba(74, 222, 128, 0.72)";
          } else if (idx >= 3) {
            ctx.fillStyle = "rgba(180, 190, 200, 0.28)";
          } else {
            ctx.fillStyle = "rgba(130, 130, 145, 0.16)";
          }
          ctx.fillText(ASCII_CHARS[idx], x, y);
        }
      }
    };

    const drawMashrabiyaField = () => {
      ctx.clearRect(0, 0, width, height);
      const spacing = width < 480 ? 54 : 58;
      const cols = Math.ceil(width / spacing) + 1;
      const rows = Math.ceil(height / spacing) + 1;

      for (let r = 0; r < rows; r++) {
        const y = r * spacing + 26;
        for (let c = 0; c < cols; c++) {
          const x = c * spacing + 28;
          const dist = Math.hypot(x - pointerX, y - pointerY);
          const inf = Math.max(0, 1 - dist / 185);
          const breath = Math.sin(t * 0.55 + (r + c) * 0.4) * 0.06;
          const size = 12 + inf * 4.5;

          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(inf * 0.72 + breath);

          const alpha = 0.14 + inf * 0.56;
          ctx.strokeStyle = `rgba(228, 192, 120, ${alpha.toFixed(2)})`;
          ctx.lineWidth = inf > 0.35 ? 1.15 : 0.85;

          // 8-fold Cairene star rosette (two rotated squares + inner diamond)
          ctx.strokeRect(-size, -size, size * 2, size * 2);
          ctx.rotate(Math.PI / 4);
          ctx.strokeRect(-size, -size, size * 2, size * 2);

          if (inf > 0.22) {
            ctx.strokeStyle = `rgba(74, 222, 128, ${(inf * 0.36).toFixed(2)})`;
            const inner = size * 0.46;
            ctx.strokeRect(-inner, -inner, inner * 2, inner * 2);
          }

          ctx.restore();
        }
      }
    };

    const drawFrame = () => {
      if (fieldMode === "ascii") {
        drawAsciiField();
      } else {
        drawMashrabiyaField();
      }
    };

    const loop = () => {
      if (!visible) {
        rafId = 0;
        return;
      }
      t += 0.032;
      pointerX += (targetX - pointerX) * 0.12;
      pointerY += (targetY - pointerY) * 0.12;
      drawFrame();
      rafId = requestAnimationFrame(loop);
    };

    drawFrame();
    if (!reducedMotion) {
      rafId = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      sheet.removeEventListener("pointermove", onPointerMove);
    };
  });
</script>

<section class="bp-hero" aria-label="Introduction">
  <div class="container">
    <div class="bp-sheet reveal" bind:this={sheetEl}>
      <!-- Architectural registration marks -->
      <span class="bp-corner bp-tl" aria-hidden="true"></span>
      <span class="bp-corner bp-tr" aria-hidden="true"></span>
      <span class="bp-corner bp-bl" aria-hidden="true"></span>
      <span class="bp-corner bp-br" aria-hidden="true"></span>

      <!-- Generative W12 ASCII / W08 Mashrabiya live canvas backdrop -->
      <canvas class="bp-canvas" bind:this={canvasEl} aria-hidden="true"></canvas>
      <div class="bp-vignette" aria-hidden="true"></div>

      <!-- Top blueprint spec bar -->
      <div class="bp-topbar">
        <div class="bp-meta-left">
          <span class="bp-sheet-id">SHEET 01 // CAIRO 30.04°N</span>
          <a href="/hire" class="bp-avail">
            <span class="live-dot" aria-hidden="true"></span>
            <span>Open for Go &amp; AI/MCP Sprints</span>
          </a>
        </div>

        <div class="bp-controls">
          <div class="bp-seg" role="tablist" aria-label="Persona perspective">
            <button
              type="button"
              role="tab"
              aria-selected={persona === "engineer"}
              class={`bp-seg-btn ${persona === "engineer" ? "is-on" : ""}`}
              onclick={() => setPersona("engineer")}
            >
              Engineer
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={persona === "human"}
              class={`bp-seg-btn ${persona === "human" ? "is-on" : ""}`}
              onclick={() => setPersona("human")}
            >
              Human
            </button>
          </div>

          <div class="bp-seg bp-seg-field" role="group" aria-label="Interactive generative field">
            <button
              type="button"
              class={`bp-seg-btn ${fieldMode === "ascii" ? "is-on" : ""}`}
              onclick={() => setField("ascii")}
              title="W12 Kinetic ASCII Fluid Wave"
            >
              ASCII
            </button>
            <button
              type="button"
              class={`bp-seg-btn ${fieldMode === "mashrabiya" ? "is-on" : ""}`}
              onclick={() => setField("mashrabiya")}
              title="W08 Generative Mashrabiya Star-Lattice"
            >
              Mashrabiya
            </button>
          </div>
        </div>
      </div>

      <!-- Main blueprint editorial split -->
      <div class="bp-body">
        <div class="bp-primary">
          {#if persona === "engineer"}
            <p class="bp-kicker">MEDHAT MOHAMMED · STANDARD-LIBRARIAN</p>
            <h1 class="bp-title">
              Backend systems, deterministic AI agents &amp; craft that holds under load.
            </h1>
            <p class="bp-lead">
              Senior backend &amp; AI systems engineer building Go microservices, OAuth 2.0 MCP servers,
              and self-hosted cloud infrastructure that cuts AWS bills without cutting corners.
            </p>
            <div class="bp-actions">
              <a class="btn primary" href="/hire">Hire / Consulting</a>
              <a class="btn ghost" href="/posts">Read notes ({postCount})</a>
              <a class="btn ghost" href="/oss">Open Source</a>
            </div>
            <div class="bp-mcp-wrap">
              <McpQuickCopy />
            </div>
          {:else}
            <p class="bp-kicker bp-kicker-gold">
              CAIRO · <span lang="ar" dir="rtl" class="bp-ar">إيساغوجي وَدَفْتَرُ الأَيَّام</span>
            </p>
            <h1 class="bp-title">
              Old books, formal logic, clean fuel &amp; deliberate days.
            </h1>
            <p class="bp-lead">
              Away from distributed systems I read classical Arabic logic texts, trace category theory,
              track nutrition in public, and log a long-horizon transformation one week at a time.
            </p>
            <div class="bp-actions">
              <a class="btn primary" href="/foods">Today&apos;s Food Ledger</a>
              <a class="btn ghost" href="/weight">Weight Progress ({weightDeltaLabel})</a>
              <a class="btn ghost" href="/about">About &amp; Portrait</a>
              <a class="btn ghost" href="/now">/now</a>
            </div>
          {/if}
        </div>

        <aside class="bp-spec-card" aria-label="Live telemetry specifications">
          <div class="bp-spec-head">
            <span>{persona === "engineer" ? "SYSTEM SPEC" : "HUMAN LOG"}</span>
            <span class="bp-field-tag">
              {fieldMode === "ascii" ? "FIELD // ASCII WAVE" : "FIELD // MASHRABIYA"}
            </span>
          </div>

          {#if persona === "engineer"}
            <dl class="bp-spec-list">
              <div>
                <dt>Primary Stack</dt>
                <dd>Go · TypeScript · Postgres · Redis · Kafka</dd>
              </div>
              <div>
                <dt>MCP Endpoint</dt>
                <dd><a href="/api/mcp">mdht.me/api/mcp · 7 tools</a></dd>
              </div>
              <div>
                <dt>Site Engine</dt>
                <dd>Astro 5 + Svelte 5 + SW v7 (~1ms cache)</dd>
              </div>
              {#if latestPostSlug && latestPostTitle}
                <div>
                  <dt>Latest Note</dt>
                  <dd><a href={`/posts/${latestPostSlug}`}>{latestPostTitle} ↗</a></dd>
                </div>
              {/if}
            </dl>
          {:else}
            <dl class="bp-spec-list">
              <div>
                <dt>Relative Progress</dt>
                <dd class="bp-val-good">
                  <a href="/weight">{weightDeltaLabel} over {weightWeeks} wks ↗</a>
                </dd>
              </div>
              <div>
                <dt>Nutrition Ledger</dt>
                <dd><a href="/foods">7-day macros + synth sequencer ↗</a></dd>
              </div>
              <div>
                <dt>Currently Reading</dt>
                <dd>Isagoge (Al-Abhari) · APOSD · Borges</dd>
              </div>
              <div>
                <dt>Base</dt>
                <dd>Cairo, Egypt · Africa/Cairo (UTC+2)</dd>
              </div>
            </dl>
          {/if}
        </aside>
      </div>
    </div>
  </div>
</section>
