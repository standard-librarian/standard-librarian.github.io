<script lang="ts">
  import { onDestroy } from "svelte";
  import type { WeightProgressSummary } from "@/lib/weights";
  import { VernierAudioEngine } from "@/lib/audio/vernier-synth";
  import {
    formatMediumDate,
    formatMonthDay,
    formatSignedKg,
    formatSignedRate,
  } from "@/lib/core/date";
  import CopyLinkButton from "./CopyLinkButton.svelte";

  interface Props {
    summary: WeightProgressSummary;
  }

  let { summary }: Props = $props();

  const points = $derived(summary.points);
  const lastIdx = $derived(Math.max(0, points.length - 1));

  let activeIdx = $state(Math.max(0, summary.points.length - 1));
  let ticksOn = $state(true);
  let playing = $state(false);
  let showAllRows = $state(false);
  let targetPace = $state(0.8);

  const projDelta12w = $derived(
    Math.round(((summary.total_delta_kg ?? 0) - targetPace * 12) * 10) / 10
  );
  const projWeek12 = $derived(Math.round((summary.total_weeks ?? 48) + 12));
  const dailyDeficitKcal = $derived(Math.round((targetPace * 7700) / 7));
  const weeksToMinus50 = $derived.by(() => {
    const rem = 50 - Math.abs(Math.min(0, summary.total_delta_kg ?? 0));
    if (rem <= 0) return 0;
    return Math.ceil(rem / Math.max(0.1, targetPace));
  });

  let audio: VernierAudioEngine | null = null;
  let timer: ReturnType<typeof setInterval> | null = null;

  function getAudio(): VernierAudioEngine {
    if (!audio) audio = new VernierAudioEngine();
    return audio;
  }

  const isReplay = $derived(activeIdx !== lastIdx && !playing);
  const current = $derived(points[activeIdx] ?? points[lastIdx]);
  const first = $derived(points[0]);
  const mid = $derived(points[Math.floor(points.length / 2)]);
  const latest = $derived(points[lastIdx]);
  const maxBarAbs = $derived(Math.max(42, ...points.map((p) => Math.abs(p.delta_kg))));
  const maxStepMag = $derived(Math.max(2, ...points.map((p) => Math.abs(p.step_kg))));

  const milestones = $derived(
    [-10, -20, -30, -40, -50].map((target) => {
      const hit = points.find((p) => p.delta_kg <= target);
      return {
        target,
        reached: Boolean(hit),
        date: hit?.date ?? null,
        index: hit?.index ?? null,
      };
    })
  );

  const shownRows = $derived.by(() => {
    const rev = [...points].reverse();
    return showAllRows ? rev : rev.slice(0, 8);
  });

  function stopPlayback() {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
    playing = false;
  }

  function startPlayback() {
    stopPlayback();
    if (points.length === 0) return;
    playing = true;
    const engine = getAudio();
    activeIdx = 0;
    engine.playProgressNote(points[0].delta_kg, 0, points[0].is_new_low);
    let i = 1;

    timer = setInterval(() => {
      if (i >= points.length) {
        stopPlayback();
        activeIdx = lastIdx;
        return;
      }
      activeIdx = i;
      engine.playProgressNote(points[i].delta_kg, points[i - 1].delta_kg, points[i].is_new_low);
      i += 1;
    }, 145);
  }

  function scrubToIndex(next: number, playAudio = true) {
    if (playing) stopPlayback();
    const clamped = Math.max(0, Math.min(lastIdx, next));
    if (clamped !== activeIdx) {
      activeIdx = clamped;
      if (playAudio && ticksOn && points[clamped]) {
        getAudio().playTick(points[clamped].is_new_low);
      }
    }
  }

  function handleDeckPointer(e: PointerEvent, isDown: boolean) {
    if (!isDown && e.buttons !== 1 && e.pointerType === "mouse") return;
    const el = e.currentTarget as HTMLDivElement;
    if (isDown) el.setPointerCapture(e.pointerId);
    const r = el.getBoundingClientRect();
    const frac = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    scrubToIndex(Math.round(frac * lastIdx), true);
  }

  onDestroy(() => {
    stopPlayback();
    audio?.dispose();
  });
</script>

<div class="fl-page">
  <section class="fl-weight-hero">
    <div>
      <div class="fl-hero-eyebrow">
        Relative Progress · {formatMediumDate(summary.start_date)} → {formatMediumDate(summary.latest_date)}
      </div>
      <div class="fl-hero-number">
        <span class="accent">{formatSignedKg(current?.delta_kg ?? summary.total_delta_kg)}</span>
      </div>
      <p class="fl-hero-caption">
        {summary.total_weeks} weeks · {summary.count} check-ins · peak
        <strong style="color:var(--ink);">{formatSignedKg(summary.peak_delta_kg)}</strong> ·
        progress only (no absolute weights)
      </p>
    </div>

    <div class="fl-nav-group">
      <CopyLinkButton path="/weight" label="Share" />
    </div>
  </section>

  <section class="fl-stat-strip">
    <div class="fl-stat-cell">
      <span class="fl-stat-label">Recent Pace</span>
      <span class="fl-stat-val" style="color:var(--fl-good);">
        {formatSignedRate(summary.recent_rate_wk)}
      </span>
      <span class="fl-stat-sub">Latest step {formatSignedKg(summary.latest_step_kg)}</span>
    </div>

    <div class="fl-stat-cell">
      <span class="fl-stat-label">Overall Pace</span>
      <span class="fl-stat-val">{formatSignedRate(summary.overall_rate_wk)}</span>
      <span class="fl-stat-sub">
        {summary.win_pct}% down · {summary.best_streak}-wk streak
      </span>
    </div>

    <a href="/weight/avg-dieter" class="fl-stat-cell fl-stat-link">
      <span class="fl-stat-label">vs Avg Dieter ↗</span>
      <span class="fl-stat-val" style="color:var(--fl-blue);">
        {summary.vs_avg_ratio.toFixed(1)}×
      </span>
      <span class="fl-stat-sub">
        {formatSignedKg(summary.total_delta_kg)} vs {formatSignedKg(summary.avg_dieter_end_delta_kg)} · methodology
      </span>
    </a>
  </section>

  <section class="wv-instrument" aria-label="Interactive Vernier Scrubber and Year Audio Playback">
    <div class="wv-top">
      <div>
        <div class="wv-eyebrow">
          {current ? `${current.date} · WK ${current.wk.toFixed(1)}` : ""}{isReplay ? " · REPLAY" : " · LATEST"}
        </div>
        <div class="wv-readout">
          <strong style="color:var(--fl-good);">
            {current ? formatSignedKg(current.delta_kg) : "0.0 kg"}
          </strong>
          <span
            class="wv-step"
            style={`color:${current && current.step_kg < 0 ? "var(--fl-good)" : current && current.step_kg > 0 ? "#f87171" : "var(--muted)"}`}
          >
            Step {current ? formatSignedKg(current.step_kg) : "0.0 kg"}
          </span>
        </div>
      </div>

      <div class="wv-actions">
        <button
          type="button"
          class={`fl-btn ${playing ? "active" : "primary"}`}
          onclick={playing ? stopPlayback : startPlayback}
        >
          {playing ? "■ Stop" : "▶ Play 48 weeks (5s)"}
        </button>
        <button
          type="button"
          class={`fl-btn ${ticksOn ? "active" : ""}`}
          onclick={() => { ticksOn = !ticksOn; }}
          aria-pressed={ticksOn}
        >
          {ticksOn ? "Ticks: ON" : "Ticks: OFF"}
        </button>
        <button
          type="button"
          class="fl-btn"
          disabled={!isReplay}
          style={`opacity:${isReplay ? 1 : 0.42};cursor:${isReplay ? "pointer" : "default"}`}
          onclick={() => scrubToIndex(lastIdx, false)}
        >
          Latest
        </button>
      </div>
    </div>

    <div
      class="wv-deck"
      onpointerdown={(e) => handleDeckPointer(e, true)}
      onpointermove={(e) => handleDeckPointer(e, false)}
    >
      <div class="wv-bars">
        {#each points as p, i (p.date)}
          {@const barH = Math.max(8, Math.round((Math.abs(p.delta_kg) / maxBarAbs) * 100))}
          {@const isCur = i === activeIdx}
          {@const isPast = i < activeIdx}
          <div class="wv-bar-col">
            <div
              class="wv-bar"
              style={`height:${barH}%;background:${isCur ? "#ef4444" : isPast ? (playing ? "#4ade80" : "rgba(74, 222, 128, 0.44)") : "rgba(255, 255, 255, 0.12)"}`}
            ></div>
          </div>
        {/each}
      </div>

      <div class="wv-ticks">
        {#each points as p, i (p.date)}
          {@const isCur = i === activeIdx}
          {@const major = i % 5 === 0 || p.is_new_low}
          <div class="wv-tick-col">
            <div
              class="wv-tick"
              style={`height:${isCur ? 44 : major ? 28 : 14}px;width:${isCur ? 3 : 1.5}px;background:${isCur ? "#ef4444" : p.is_new_low ? "#4ade80" : "rgba(255, 255, 255, 0.28)"}`}
            ></div>
          </div>
        {/each}
      </div>

      {#if first && latest}
        <div class="wv-axis">
          <span>{formatMonthDay(first.date)}</span>
          {#if mid}<span>{formatMonthDay(mid.date)}</span>{/if}
          <span>{formatMonthDay(latest.date)}</span>
        </div>
      {/if}
    </div>

    <div class="wv-foot">
      <span>Drag across ruler ticks or press Play to hear your 48-week progression</span>
      <span>{latest ? `Latest: ${formatMonthDay(latest.date)} (${formatSignedKg(latest.delta_kg)})` : ""}</span>
    </div>
  </section>

  <section class="fl-milestones" aria-label="10 kg relative progress milestones">
    {#each milestones as m (m.target)}
      {@const isSelected = m.index !== null && m.index === activeIdx}
      <button
        type="button"
        disabled={!m.reached || m.index === null}
        onclick={() => m.index !== null && scrubToIndex(m.index, true)}
        class={`fl-ms-node ${m.reached ? "reached" : "next"} ${isSelected ? "selected" : ""}`}
      >
        <span class="fl-ms-val">−{Math.abs(m.target)} kg {m.reached ? "✓" : ""}</span>
        <span class="fl-ms-sub">{m.reached && m.date ? formatMonthDay(m.date) : "Next milestone"}</span>
      </button>
    {/each}
  </section>

  <section class="wv-proj" aria-label="Next 12-week relative pace projector">
    <div class="wv-proj-head">
      <div>
        <span class="wv-proj-kicker">PACE SIMULATOR · RELATIVE Δ ONLY</span>
        <h2 class="fl-section-title" style="margin: 2px 0 0;">Next 12-Week Trajectory</h2>
      </div>
      <div class="wv-proj-readouts">
        <div>
          <span class="wv-proj-lbl">WK {projWeek12} Δ</span>
          <strong style="color: #4ade80;">{formatSignedKg(projDelta12w)}</strong>
        </div>
        <div>
          <span class="wv-proj-lbl">DAILY DEFICIT</span>
          <strong style="color: #fbbf24;">−{dailyDeficitKcal.toLocaleString()} kcal/d</strong>
        </div>
        <div>
          <span class="wv-proj-lbl">TO −50 KG</span>
          <strong style="color: #60a5fa;">{weeksToMinus50 === 0 ? "Reached ✓" : `~${weeksToMinus50} wks`}</strong>
        </div>
      </div>
    </div>

    <div class="wv-proj-slider-row">
      <label for="wv-pace-range">Target pace: <b style="color: #4ade80;">−{targetPace.toFixed(1)} kg / wk</b></label>
      <input
        id="wv-pace-range"
        type="range"
        min="0.2"
        max="1.5"
        step="0.1"
        bind:value={targetPace}
      />
      <div class="wv-proj-presets">
        <button type="button" class="fl-btn subtle" onclick={() => (targetPace = 0.5)}>Steady 0.5</button>
        <button type="button" class="fl-btn subtle" onclick={() => (targetPace = 0.8)}>Current 0.8</button>
        <button type="button" class="fl-btn subtle" onclick={() => (targetPace = 1.2)}>Cut 1.2</button>
      </div>
    </div>
  </section>

  <section>
    <div class="fl-section-head">
      <h2 class="fl-section-title">Check-in History</h2>
      {#if points.length > 8}
        <button type="button" class="fl-btn subtle" onclick={() => { showAllRows = !showAllRows; }}>
          {showAllRows ? "Show recent 8" : `Show all ${points.length}`}
        </button>
      {/if}
    </div>

    <div class="fl-checkin-list">
      <div class="fl-checkin-header" aria-hidden="true">
        <span>Date</span>
        <span>Week</span>
        <div class="fl-step-axis-labels">
          <span class="is-gain">← +gain</span>
          <span>0</span>
          <span class="is-loss">−loss →</span>
        </div>
        <span style="text-align:right;">Step</span>
        <span style="text-align:right;">Total Δ</span>
      </div>

      {#each shownRows as p (p.date)}
        {@const halfPct = Math.min(50, (Math.abs(p.step_kg) / maxStepMag) * 50)}
        {@const isDown = p.step_kg < 0}
        {@const isUp = p.step_kg > 0}
        <div
          class={`fl-checkin-row ${p.index === activeIdx ? "selected" : ""}`}
          role="button"
          tabindex="0"
          onclick={() => scrubToIndex(p.index, true)}
          onkeydown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); scrubToIndex(p.index, true); } }}
        >
          <span style="font-weight:500;">{formatMediumDate(p.date)}</span>
          <span style="color:var(--muted);">Wk {p.wk.toFixed(0)}</span>
          <div class="fl-step-bar-wrap">
            <span class="fl-step-zero" aria-hidden="true"></span>
            {#if p.step_kg !== 0}
              <div
                class={`fl-step-bar ${isDown ? "is-loss" : "is-gain"}`}
                style={`width:${Math.max(2, halfPct).toFixed(1)}%`}
              ></div>
            {/if}
          </div>
          <span
            style={`text-align:right;font-weight:600;color:${isDown ? "#4ade80" : isUp ? "#f87171" : "var(--muted)"}`}
          >
            {formatSignedKg(p.step_kg)}
          </span>
          <span style="text-align:right;font-weight:650;">{formatSignedKg(p.delta_kg)}</span>
        </div>
      {/each}
    </div>
  </section>
</div>

<style>
  .wv-proj {
    margin: 22px 0 32px;
    padding: 18px 20px;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: 14px;
  }
  .wv-proj-head {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: 14px;
    flex-wrap: wrap;
    margin-bottom: 14px;
  }
  .wv-proj-kicker {
    font-family: var(--font-mono);
    font-size: 0.68rem;
    letter-spacing: 0.12em;
    color: #4ade80;
  }
  .wv-proj-readouts {
    display: flex;
    gap: 18px;
    flex-wrap: wrap;
    font-family: var(--font-mono);
    font-variant-numeric: tabular-nums;
  }
  .wv-proj-readouts > div {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .wv-proj-lbl {
    font-size: 0.66rem;
    letter-spacing: 0.1em;
    color: var(--muted);
  }
  .wv-proj-readouts strong {
    font-size: 1rem;
    font-weight: 700;
  }
  .wv-proj-slider-row {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .wv-proj-slider-row label {
    font-family: var(--font-mono);
    font-size: 0.78rem;
    color: var(--muted);
  }
  .wv-proj-slider-row input[type="range"] {
    width: 100%;
    accent-color: #4ade80;
    cursor: pointer;
  }
  .wv-proj-presets {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
  }
</style>
