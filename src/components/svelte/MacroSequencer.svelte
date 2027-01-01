<script lang="ts">
  import { onDestroy } from "svelte";
  import type { DailyFoodLog, FoodEntry } from "@/lib/daily-food-baseline";
  import { formatShortDate } from "@/lib/core/date";

  interface Props {
    log: DailyFoodLog | null;
  }

  let { log }: Props = $props();

  interface TrackStep {
    id: string;
    slot: string;
    title: string;
    kcal: number;
    protein: number;
    carbs: number;
    fat: number;
    freq: number;
    noteLabel: string;
  }

  // D minor / Dorian warm pentatonic frequencies (Hz)
  const SCALE = [
    { hz: 220.0, name: "A3" },
    { hz: 261.63, name: "C4" },
    { hz: 293.66, name: "D4" },
    { hz: 329.63, name: "E4" },
    { hz: 392.0, name: "G4" },
    { hz: 440.0, name: "A4" },
    { hz: 523.25, name: "C5" },
    { hz: 587.33, name: "D5" },
  ];

  function sortKey(time: string, fallback: number): number {
    const t = time.trim().toLowerCase();
    const m = t.match(/(\d{1,2}):(\d{2})/);
    if (m) return Number(m[1]) * 60 + Number(m[2]);
    if (t.includes("dawn") || t.includes("فجر")) return 300;
    if (t.includes("breakfast") || t.includes("فطار")) return 600;
    if (t.includes("lunch") || t.includes("غداء")) return 860;
    if (t.includes("dinner") || t.includes("عشاء")) return 1170;
    return 1300 + fallback;
  }

  function compactSlot(item: FoodEntry, idx: number): string {
    const raw = (item.time || "").trim();
    if (!raw) return `Meal ${idx + 1}`;
    const short = raw.split(/[·(—-]/)[0].trim();
    return short.length > 14 ? short.slice(0, 14) : short;
  }

  const steps = $derived.by<TrackStep[]>(() => {
    if (!log || log.items.length === 0) return [];
    const sorted = [...log.items]
      .map((item, idx) => ({ item, idx }))
      .sort((a, b) => sortKey(a.item.time, a.idx) - sortKey(b.item.time, b.idx));

    return sorted.slice(0, 8).map(({ item, idx }) => {
      // Map protein_g (0..75g) onto pentatonic scale index
      const pIdx = Math.min(
        SCALE.length - 1,
        Math.max(0, Math.round((Math.min(item.protein_g, 70) / 70) * (SCALE.length - 1)))
      );
      const tone = SCALE[pIdx];
      return {
        id: item.id || `${idx}`,
        slot: compactSlot(item, idx),
        title: item.title,
        kcal: item.calories,
        protein: item.protein_g,
        carbs: item.carbs_g,
        fat: item.fat_g,
        freq: tone.hz,
        noteLabel: tone.name,
      };
    });
  });

  let activeIdx = $state<number | null>(null);
  let playing = $state(false);
  let audioCtx: AudioContext | null = null;
  let timers: ReturnType<typeof setTimeout>[] = [];

  function ensureAudio(): AudioContext | null {
    if (typeof window === "undefined") return null;
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    if (!audioCtx) audioCtx = new Ctor();
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function triggerTone(step: TrackStep) {
    const ctx = ensureAudio();
    if (!ctx) return;

    const now = ctx.currentTime;
    const duration = Math.min(0.55, Math.max(0.18, 0.16 + step.kcal / 1600));
    const peakGain = Math.min(0.13, Math.max(0.035, 0.035 + (step.kcal / 900) * 0.08));

    const osc = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(step.freq, now);

    // Subtle fifth harmonic driven by protein density
    harmonic.type = "sine";
    harmonic.frequency.setValueAtTime(step.freq * (step.protein >= 25 ? 1.5 : 2), now);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(750 + Math.min(2400, step.protein * 38), now);
    filter.Q.setValueAtTime(2.2, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const harmGain = ctx.createGain();
    harmGain.gain.setValueAtTime(0.28, now);

    osc.connect(filter);
    harmonic.connect(harmGain);
    harmGain.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + duration + 0.02);
    harmonic.stop(now + duration + 0.02);
  }

  function stopSequence() {
    for (const id of timers) clearTimeout(id);
    timers = [];
    playing = false;
    activeIdx = null;
  }

  function playPad(idx: number) {
    const step = steps[idx];
    if (!step) return;
    stopSequence();
    activeIdx = idx;
    triggerTone(step);
    const id = setTimeout(() => {
      if (activeIdx === idx) activeIdx = null;
    }, 340);
    timers.push(id);
  }

  function togglePlayAll() {
    if (playing) {
      stopSequence();
      return;
    }
    if (steps.length === 0) return;
    stopSequence();
    playing = true;
    const stepMs = 310;
    steps.forEach((step, idx) => {
      const id = setTimeout(() => {
        activeIdx = idx;
        triggerTone(step);
      }, idx * stepMs);
      timers.push(id);
    });
    const endId = setTimeout(() => {
      playing = false;
      activeIdx = null;
    }, steps.length * stepMs + 280);
    timers.push(endId);
  }

  onDestroy(() => {
    stopSequence();
    if (audioCtx && audioCtx.state !== "closed") {
      audioCtx.close().catch(() => {});
    }
  });
</script>

{#if log && steps.length > 0}
  <section class="seq-shell spotlight-card" aria-label="Macro synth sequencer">
    <div class="seq-head">
      <div>
        <div class="seq-eyebrow">
          <span>W17 // MACRO SEQUENCER</span>
          <span class="seq-date">{formatShortDate(log.date)}</span>
        </div>
        <p class="seq-sub">
          Protein sets pitch · Calories set envelope · Tap any meal pad or play the full day
        </p>
      </div>
      <div class="seq-actions">
        <button
          type="button"
          class={`seq-play-btn ${playing ? "is-playing" : ""}`}
          onclick={togglePlayAll}
        >
          {playing ? "■ Stop" : `▶ Play ${steps.length} meals`}
        </button>
      </div>
    </div>

    <div class="seq-grid">
      {#each steps as step, idx (step.id)}
        {@const kcalPct = Math.min(100, Math.max(12, Math.round((step.kcal / 800) * 100)))}
        {@const protPct = Math.min(100, Math.max(10, Math.round((step.protein / 60) * 100)))}
        <button
          type="button"
          class={`seq-pad ${activeIdx === idx ? "is-lit" : ""}`}
          onclick={() => playPad(idx)}
        >
          <div class="seq-pad-top">
            <span class="seq-slot">{step.slot}</span>
            <span class="seq-note">{step.noteLabel}</span>
          </div>
          <div class="seq-pad-title" dir="auto">{step.title}</div>
          <div class="seq-bars" aria-hidden="true">
            <span class="seq-bar kcal" style={`width: ${kcalPct}%`}></span>
            <span class="seq-bar prot" style={`width: ${protPct}%`}></span>
          </div>
          <div class="seq-pad-nums">
            <span>{step.kcal} kcal</span>
            <span class="seq-prot">{step.protein}g P</span>
          </div>
        </button>
      {/each}
    </div>
  </section>
{/if}
