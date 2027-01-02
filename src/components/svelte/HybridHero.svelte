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
  type FieldMode = "ascii" | "mashrabiya" | "poster";

  let persona = $state<Persona>("engineer");
  let fieldMode = $state<FieldMode>("ascii");
  let manualField = $state(false);
  let shaded = $state(false);
  let closeNote = $state<string | null>(null);
  let trashOpen = $state(false);
  let trashEmptied = $state(false);
  let canvasEl = $state<HTMLCanvasElement | null>(null);
  let posterEl = $state<HTMLElement | null>(null);

  function chime(freq: number, dur = 0.06) {
    if (typeof window === "undefined") return;
    try {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      const ctx = new Ctor();
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      g.gain.setValueAtTime(0.055, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur + 0.01);
      setTimeout(() => ctx.close().catch(() => {}), 300);
    } catch {
      // ignore
    }
  }

  function setPersona(next: Persona) {
    persona = next;
    if (!manualField) {
      fieldMode = next === "engineer" ? "ascii" : "mashrabiya";
    }
    try {
      localStorage.setItem("mdht_persona", next);
    } catch {
      // ignore
    }
  }

  function setField(next: FieldMode) {
    manualField = true;
    fieldMode = next;
  }

  function handleCloseBox() {
    chime(220, 0.07);
    closeNote = "Nice try — you can't close Mdht HD. Toggling windowshade instead.";
    shaded = !shaded;
    setTimeout(() => {
      closeNote = null;
    }, 2600);
  }

  function clickTrash() {
    chime(180, 0.08);
    trashOpen = true;
  }

  function emptyTrash() {
    chime(560, 0.09);
    trashEmptied = true;
    trashOpen = false;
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
    const host = posterEl;
    if (!cv || !host) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = 560;
    let height = 390;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let pointerX = width * 0.72;
    let pointerY = height * 0.44;
    let targetX = pointerX;
    let targetY = pointerY;
    let t = 0;
    let rafId = 0;
    let visible = true;

    const resize = () => {
      const rect = cv.getBoundingClientRect();
      width = Math.max(220, Math.round(rect.width));
      height = Math.max(220, Math.round(rect.height));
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
    io.observe(host);

    const onMove = (e: PointerEvent) => {
      const rect = cv.getBoundingClientRect();
      targetX = e.clientX - rect.left;
      targetY = e.clientY - rect.top;
      if (reducedMotion) drawFrame();
    };
    host.addEventListener("pointermove", onMove, { passive: true });

    const ASCII_CHARS = " ·:+*#@";

    const drawAscii = () => {
      ctx.clearRect(0, 0, width, height);
      const stepX = 16;
      const stepY = 18;
      const cols = Math.ceil(width / stepX);
      const rows = Math.ceil(height / stepY);
      ctx.font = '700 11px "JetBrains Mono", ui-monospace, monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      for (let r = 0; r < rows; r++) {
        const y = r * stepY + stepY * 0.5;
        for (let c = 0; c < cols; c++) {
          const x = c * stepX + stepX * 0.5;
          const dist = Math.hypot(x - pointerX, y - pointerY);
          const wave =
            Math.sin(c * 0.28 + t) +
            Math.cos(r * 0.35 - t * 0.8) +
            Math.exp(-dist / 100) * 2.6;
          const idx = Math.max(
            0,
            Math.min(ASCII_CHARS.length - 1, Math.floor(((wave + 2.2) / 5.7) * ASCII_CHARS.length))
          );
          if (idx < 2) continue;
          ctx.fillStyle =
            idx >= 5
              ? "rgba(255, 255, 255, 0.36)"
              : "rgba(13, 13, 15, 0.22)";
          ctx.fillText(ASCII_CHARS[idx], x, y);
        }
      }
    };

    const drawMashrabiya = () => {
      ctx.clearRect(0, 0, width, height);
      const spacing = 56;
      const cols = Math.ceil(width / spacing) + 1;
      const rows = Math.ceil(height / spacing) + 1;
      for (let r = 0; r < rows; r++) {
        const y = r * spacing + 26;
        for (let c = 0; c < cols; c++) {
          const x = c * spacing + 26;
          const dist = Math.hypot(x - pointerX, y - pointerY);
          const inf = Math.max(0, 1 - dist / 170);
          const size = 11 + inf * 4.5;
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(inf * 0.72 + Math.sin(t * 0.5 + (r + c) * 0.4) * 0.05);
          ctx.strokeStyle = `rgba(247, 244, 236, ${(0.14 + inf * 0.4).toFixed(2)})`;
          ctx.lineWidth = inf > 0.35 ? 1.25 : 0.9;
          ctx.strokeRect(-size, -size, size * 2, size * 2);
          ctx.rotate(Math.PI / 4);
          ctx.strokeRect(-size, -size, size * 2, size * 2);
          ctx.restore();
        }
      }
    };

    const drawFrame = () => {
      if (fieldMode === "poster") {
        ctx.clearRect(0, 0, width, height);
      } else if (fieldMode === "ascii") {
        drawAscii();
      } else {
        drawMashrabiya();
      }
    };

    const loop = () => {
      if (!visible) {
        rafId = 0;
        return;
      }
      t += 0.03;
      pointerX += (targetX - pointerX) * 0.12;
      pointerY += (targetY - pointerY) * 0.12;
      drawFrame();
      rafId = requestAnimationFrame(loop);
    };

    drawFrame();
    if (!reducedMotion) rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      host.removeEventListener("pointermove", onMove);
    };
  });
</script>

<section class="hyb-hero" aria-label="Introduction">
  <div class="container">
    <div class="hyb-window reveal">
      <!-- U012 Classic Mac OS 9 Platinum Pinstripe Titlebar -->
      <div class="hyb-titlebar">
        <button
          type="button"
          class="hyb-close-btn"
          onclick={handleCloseBox}
          title="Windowshade / Close"
          aria-label="Toggle windowshade"
        >
          {shaded ? "+" : ""}
        </button>
        <div class="hyb-stripes" aria-hidden="true"></div>
        <span class="hyb-title-text">MDHT HD — POSTER 027 // CAIRO 30.04°N</span>
        <div class="hyb-stripes" aria-hidden="true"></div>
      </div>

      <!-- Toolbar: Availability + Dual-Persona Switcher -->
      <div class="hyb-toolbar">
        <div class="hyb-status-msg">
          <span class="live-dot" aria-hidden="true"></span>
          <span>
            {closeNote
              ? closeNote
              : trashEmptied
                ? "Trash emptied: 0 KB React · 1ms SW cache active"
                : "Available for Go & AI/MCP Sprints · Cairo (UTC+2)"}
          </span>
        </div>

        <div class="hyb-toolbar-ctrls">
          <div class="hyb-seg" role="tablist" aria-label="Persona perspective">
            <button
              type="button"
              role="tab"
              aria-selected={persona === "engineer"}
              class={`hyb-seg-btn ${persona === "engineer" ? "is-on" : ""}`}
              onclick={() => setPersona("engineer")}
            >
              Engineer
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={persona === "human"}
              class={`hyb-seg-btn ${persona === "human" ? "is-on" : ""}`}
              onclick={() => setPersona("human")}
            >
              Human
            </button>
          </div>
        </div>
      </div>

      {#if !shaded}
        <div class="hyb-split">
          <!-- LEFT: U018 1960s Swiss Diagonal Crimson Poster -->
          <div class="hyb-poster" bind:this={posterEl}>
            <div class="hyb-diag-bg" aria-hidden="true">
              <div class="hyb-diag-band hyb-diag-1">MDHT 027 // CAIRO</div>
              <div class="hyb-diag-rule"></div>
              <div class="hyb-diag-band hyb-diag-2">GO · MCP · ZERO REACT</div>
            </div>

            <canvas class="hyb-canvas" bind:this={canvasEl} aria-hidden="true"></canvas>

            <div class="hyb-poster-inner">
              <div class="hyb-poster-top">
                <span class="hyb-stamp">
                  {persona === "engineer"
                    ? "MEDHAT MOHAMMED // SYSTEMS"
                    : "CAIRO // إيساغوجي وَدَفْتَرُ الأَيَّام"}
                </span>
                <span class="hyb-poster-num">№ 027</span>
              </div>

              {#if persona === "engineer"}
                <h1 class="hyb-poster-title">
                  Fast Go backends, deterministic AI agents &amp; zero bloat.
                </h1>
                <p class="hyb-poster-lead">
                  Senior backend &amp; AI systems engineer. I build Go microservices, custom OAuth 2.0
                  MCP servers, and self-hosted infra that cuts AWS Transfer bills by 90%+.
                </p>
                <div class="hyb-poster-actions">
                  <a class="hyb-pbtn pri" href="/hire">Hire / Consulting →</a>
                  <a class="hyb-pbtn sec" href="/posts">Notes ({postCount})</a>
                  <a class="hyb-pbtn sec" href="/oss">Open Source</a>
                </div>
              {:else}
                <h1 class="hyb-poster-title">
                  Classical logic, clean nutrition &amp; deliberate days.
                </h1>
                <p class="hyb-poster-lead">
                  Reading Al-Abhari&apos;s Isagoge &amp; Borges in Cairo, logging daily food macros
                  with a Web Audio synth, and tracking a {weightDeltaLabel} relative journey across
                  {weightWeeks} weeks.
                </p>
                <div class="hyb-poster-actions">
                  <a class="hyb-pbtn pri" href="/foods">Food Ledger &amp; Synth →</a>
                  <a class="hyb-pbtn sec" href="/weight">Weight ({weightDeltaLabel})</a>
                  <a class="hyb-pbtn sec" href="/about">About</a>
                  <a class="hyb-pbtn sec" href="/now">/now</a>
                </div>
              {/if}
            </div>

            <div class="hyb-poster-foot">
              <div style="min-width: 0;">
                {#if persona === "engineer"}
                  <McpQuickCopy />
                {:else}
                  <span style="font-family: var(--font-mono); font-size: 0.7rem; color: rgba(255,255,255,0.9);">
                    SWISS POSTER × MAC OS 9 PLATINUM
                  </span>
                {/if}
              </div>
              <div class="hyb-field-pills" role="group" aria-label="Poster field overlay">
                <button
                  type="button"
                  class={`hyb-fpill ${fieldMode === "ascii" ? "is-on" : ""}`}
                  onclick={() => setField("ascii")}
                >
                  ASCII
                </button>
                <button
                  type="button"
                  class={`hyb-fpill ${fieldMode === "mashrabiya" ? "is-on" : ""}`}
                  onclick={() => setField("mashrabiya")}
                >
                  Mashrabiya
                </button>
                <button
                  type="button"
                  class={`hyb-fpill ${fieldMode === "poster" ? "is-on" : ""}`}
                  onclick={() => setField("poster")}
                >
                  Pure Ink
                </button>
              </div>
            </div>
          </div>

          <!-- RIGHT: U012 Interactive Classic Mac OS 9 Platinum Desktop Pane -->
          <aside class="hyb-desktop" aria-label="Classic Mac OS 9 desktop shortcuts">
            <div class="hyb-icons-grid">
              <a class="hyb-icon" href="/posts">
                <span class="hyb-icon-glyph" aria-hidden="true">📄</span>
                <span class="hyb-icon-lbl">Notes ({postCount})</span>
              </a>
              <a class="hyb-icon" href="/foods">
                <span class="hyb-icon-glyph" aria-hidden="true">🍱</span>
                <span class="hyb-icon-lbl">Foods</span>
              </a>
              <a class="hyb-icon" href="/weight">
                <span class="hyb-icon-glyph" aria-hidden="true">⚖️</span>
                <span class="hyb-icon-lbl">{weightDeltaLabel}</span>
              </a>
              <a class="hyb-icon" href="/oss">
                <span class="hyb-icon-glyph" aria-hidden="true">📦</span>
                <span class="hyb-icon-lbl">OSS.pkg</span>
              </a>
              <a class="hyb-icon" href="/hire">
                <span class="hyb-icon-glyph" aria-hidden="true">💼</span>
                <span class="hyb-icon-lbl">Hire.app</span>
              </a>
              <button type="button" class="hyb-icon" onclick={clickTrash}>
                <span class="hyb-icon-glyph" aria-hidden="true">{trashEmptied ? "✨" : "🗑️"}</span>
                <span class="hyb-icon-lbl">{trashEmptied ? "Trash (0 KB)" : "React.app"}</span>
              </button>
            </div>

            {#if trashOpen}
              <div class="hyb-trash-alert" role="alertdialog" aria-label="Empty Trash confirmation">
                <div>
                  <strong>Finder Alert:</strong>
                  {#if trashEmptied}
                    Trash is spotless. 0 KB React, 0 AWS Transfer fees, ~1ms SW cache.
                  {:else}
                    Trash contains <b>React.app (482 KB)</b> and <b>AWS Transfer ($2,190/mo)</b>. Permanently empty?
                  {/if}
                </div>
                <div class="hyb-trash-acts">
                  <button type="button" class="hyb-os-btn" onclick={() => { trashOpen = false; }}>
                    Close
                  </button>
                  {#if !trashEmptied}
                    <button type="button" class="hyb-os-btn pri" onclick={emptyTrash}>
                      Empty Trash
                    </button>
                  {/if}
                </div>
              </div>
            {/if}

            <div class="hyb-finder-box">
              <div class="hyb-finder-head">
                <span>{persona === "engineer" ? "GET INFO // SYSTEM" : "GET INFO // HUMAN"}</span>
                <span>48 WKS</span>
              </div>
              {#if persona === "engineer"}
                <dl class="hyb-spec-dl">
                  <div>
                    <dt>Stack</dt>
                    <dd>Go · TS · Postgres · Kafka</dd>
                  </div>
                  <div>
                    <dt>MCP</dt>
                    <dd><a href="/api/mcp">7 tools · /api/mcp</a></dd>
                  </div>
                  <div>
                    <dt>Engine</dt>
                    <dd>Astro 5 · Svelte 5 · SW v15</dd>
                  </div>
                  {#if latestPostSlug && latestPostTitle}
                    <div>
                      <dt>Latest</dt>
                      <dd><a href={`/posts/${latestPostSlug}`}>{latestPostTitle} ↗</a></dd>
                    </div>
                  {/if}
                </dl>
              {:else}
                <dl class="hyb-spec-dl">
                  <div>
                    <dt>Progress</dt>
                    <dd><a href="/weight">{weightDeltaLabel} ({weightWeeks} wks)</a></dd>
                  </div>
                  <div>
                    <dt>Fuel</dt>
                    <dd><a href="/foods">7d ledger + Macro Synth</a></dd>
                  </div>
                  <div>
                    <dt>Reading</dt>
                    <dd>Isagoge · APOSD · Borges</dd>
                  </div>
                  <div>
                    <dt>Location</dt>
                    <dd>Cairo · Africa/Cairo</dd>
                  </div>
                </dl>
              {/if}
            </div>
          </aside>
        </div>
      {/if}
    </div>
  </div>
</section>
