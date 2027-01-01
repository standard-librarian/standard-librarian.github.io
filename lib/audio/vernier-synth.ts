/**
 * Framework-agnostic Web Audio synthesizer for the Vernier Scrubber & 48-Week Playback.
 * Zero React dependencies — reusable in React, Svelte, Solid, or vanilla TypeScript.
 */

const PENTATONIC_HZ = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99] as const;

export class VernierAudioEngine {
  private ctx: AudioContext | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!this.ctx) this.ctx = new AudioCtx();
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  /** Crisp OP-1 mechanical detent click when scrubbing across ruler ticks. */
  playTick(isNewLow: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(isNewLow ? 1280 : 760, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(160, ctx.currentTime + 0.024);
      gain.gain.setValueAtTime(0.065, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.028);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.03);
    } catch {
      // ignore autoplay blocks
    }
  }

  /** Musical pentatonic note mapped to cumulative relative loss + octave bell on 10-kg milestones. */
  playProgressNote(deltaKg: number, prevDeltaKg: number, isNewLow: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const norm = Math.min(1, Math.max(0, Math.abs(deltaKg) / 42));
      const freq =
        PENTATONIC_HZ[Math.min(PENTATONIC_HZ.length - 1, Math.floor(norm * PENTATONIC_HZ.length))];
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = isNewLow ? "sine" : "triangle";
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.17);

      if (Math.floor(Math.abs(deltaKg) / 10) > Math.floor(Math.abs(prevDeltaKg) / 10)) {
        const bell = ctx.createOscillator();
        const bg = ctx.createGain();
        bell.type = "sine";
        bell.frequency.setValueAtTime(freq * 2, ctx.currentTime);
        bg.gain.setValueAtTime(0.095, ctx.currentTime);
        bg.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.44);
        bell.connect(bg);
        bg.connect(ctx.destination);
        bell.start();
        bell.stop(ctx.currentTime + 0.46);
      }
    } catch {
      // ignore autoplay blocks
    }
  }

  dispose(): void {
    if (this.ctx && this.ctx.state !== "closed") {
      this.ctx.close().catch(() => {});
    }
    this.ctx = null;
  }
}
