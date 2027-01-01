"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { WeightProgressPoint, WeightProgressSummary } from "@/lib/weights";
import { CopyLinkButton } from "@/components/FoodLogClient";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const SYNTH_SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99];

function parseISO(s: string): number {
  const [y, m, d] = s.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

function fmtDate(s: string): string {
  const d = new Date(parseISO(s));
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}

function fmtShortDate(s: string): string {
  const d = new Date(parseISO(s));
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
}

function fmtDelta(v: number): string {
  if (Math.abs(v) < 0.05) return "0.0 kg";
  return `${v > 0 ? "+" : "−"}${Math.abs(v).toFixed(1)} kg`;
}

function fmtRate(v: number): string {
  if (Math.abs(v) < 0.005) return "0.00 kg/wk";
  return `${v > 0 ? "+" : "−"}${Math.abs(v).toFixed(2)} kg/wk`;
}

function getAudioContext(ref: React.MutableRefObject<AudioContext | null>): AudioContext | null {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!ref.current) ref.current = new AudioCtx();
    if (ref.current.state === "suspended") ref.current.resume();
    return ref.current;
  } catch {
    return null;
  }
}

function playVernierTick(ref: React.MutableRefObject<AudioContext | null>, isNewLow: boolean) {
  const ctx = getAudioContext(ref);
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
    // ignore audio block
  }
}

function playSynthNote(
  ref: React.MutableRefObject<AudioContext | null>,
  p: WeightProgressPoint,
  prevDelta: number
) {
  const ctx = getAudioContext(ref);
  if (!ctx) return;
  try {
    const norm = Math.min(1, Math.max(0, Math.abs(p.delta_kg) / 42));
    const freq = SYNTH_SCALE[Math.min(SYNTH_SCALE.length - 1, Math.floor(norm * SYNTH_SCALE.length))];
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = p.is_new_low ? "sine" : "triangle";
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.17);

    // Harmonic chime on every 10 kg milestone crossing
    if (Math.floor(Math.abs(p.delta_kg) / 10) > Math.floor(Math.abs(prevDelta) / 10)) {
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
    // ignore audio block
  }
}

export function WeightProgressClient({ summary }: { summary: WeightProgressSummary }) {
  const { points } = summary;
  const lastIdx = Math.max(0, points.length - 1);

  const [activeIdx, setActiveIdx] = useState<number>(lastIdx);
  const [ticksOn, setTicksOn] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [showAllRows, setShowAllRows] = useState(false);

  const audioRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<number | null>(null);

  const isReplay = activeIdx !== lastIdx && !playing;
  const current = points[activeIdx] ?? points[lastIdx];
  const first = points[0];
  const mid = points[Math.floor(points.length / 2)];
  const latest = points[lastIdx];
  const maxBarAbs = Math.max(42, ...points.map((p) => Math.abs(p.delta_kg)));

  function stopPlayback() {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setPlaying(false);
  }

  function startPlayback() {
    stopPlayback();
    if (points.length === 0) return;
    setPlaying(true);
    let i = 0;
    setActiveIdx(0);
    playSynthNote(audioRef, points[0], 0);
    i = 1;

    timerRef.current = window.setInterval(() => {
      if (i >= points.length) {
        stopPlayback();
        setActiveIdx(lastIdx);
        return;
      }
      setActiveIdx(i);
      playSynthNote(audioRef, points[i], points[i - 1].delta_kg);
      i++;
    }, 145);
  }

  useEffect(() => () => stopPlayback(), []);

  function scrubToIndex(next: number, playAudio = true) {
    if (playing) stopPlayback();
    const clamped = Math.max(0, Math.min(lastIdx, next));
    if (clamped !== activeIdx) {
      setActiveIdx(clamped);
      if (playAudio && ticksOn && points[clamped]) {
        playVernierTick(audioRef, points[clamped].is_new_low);
      }
    }
  }

  // Relative 10-kg drop milestones from Day 0 (strictly shift-invariant)
  const milestones = useMemo(() => {
    const targets = [-10, -20, -30, -40, -50];
    return targets.map((t) => {
      const hit = points.find((p) => p.delta_kg <= t);
      return {
        target: t,
        reached: Boolean(hit),
        date: hit?.date ?? null,
        index: hit?.index ?? null,
      };
    });
  }, [points]);

  const maxStepMag = Math.max(2, ...points.map((p) => Math.abs(p.step_kg)));
  const reversedPoints = useMemo(() => [...points].reverse(), [points]);
  const shownRows = showAllRows ? reversedPoints : reversedPoints.slice(0, 8);

  return (
    <div className="fl-page">
      {/* Iconic Hero */}
      <section className="fl-weight-hero">
        <div>
          <div className="fl-hero-eyebrow">
            Relative Progress · {fmtDate(summary.start_date)} → {fmtDate(summary.latest_date)}
          </div>
          <div className="fl-hero-number">
            <span className="accent">{fmtDelta(current?.delta_kg ?? summary.total_delta_kg)}</span>
          </div>
          <p className="fl-hero-caption">
            {summary.total_weeks} weeks · {summary.count} check-ins · peak{" "}
            <strong style={{ color: "var(--ink)" }}>{fmtDelta(summary.peak_delta_kg)}</strong> ·{" "}
            progress only (no absolute weights)
          </p>
        </div>

        <div className="fl-nav-group">
          <CopyLinkButton path="/weight" label="Share" />
        </div>
      </section>

      {/* 3 calm inline metrics */}
      <section className="fl-stat-strip">
        <div className="fl-stat-cell">
          <span className="fl-stat-label">Recent Pace</span>
          <span className="fl-stat-val" style={{ color: "var(--fl-good)" }}>
            {fmtRate(summary.recent_rate_wk)}
          </span>
          <span className="fl-stat-sub">Latest step {fmtDelta(summary.latest_step_kg)}</span>
        </div>

        <div className="fl-stat-cell">
          <span className="fl-stat-label">Overall Pace</span>
          <span className="fl-stat-val">{fmtRate(summary.overall_rate_wk)}</span>
          <span className="fl-stat-sub">
            {summary.win_pct}% down · {summary.best_streak}-wk streak
          </span>
        </div>

        <Link href="/weight/avg-dieter" className="fl-stat-cell fl-stat-link">
          <span className="fl-stat-label">vs Avg Dieter ↗</span>
          <span className="fl-stat-val" style={{ color: "var(--fl-blue)" }}>
            {summary.vs_avg_ratio.toFixed(1)}×
          </span>
          <span className="fl-stat-sub">
            {fmtDelta(summary.total_delta_kg)} vs {fmtDelta(summary.avg_dieter_end_delta_kg)} · methodology
          </span>
        </Link>
      </section>

      {/* UNIFIED CENTERPIECE: Vernier Scrubber + Web Audio 'Play 48 Weeks' Synth */}
      <section className="wv-instrument" aria-label="Interactive Vernier Scrubber and Year Audio Playback">
        <div className="wv-top">
          <div>
            <div className="wv-eyebrow">
              {current ? `${current.date} · WK ${current.wk.toFixed(1)}` : ""}
              {isReplay ? " · REPLAY" : " · LATEST"}
            </div>
            <div className="wv-readout">
              <strong style={{ color: "var(--fl-good)" }}>
                {current ? fmtDelta(current.delta_kg) : "0.0 kg"}
              </strong>
              <span
                className="wv-step"
                style={{
                  color:
                    current && current.step_kg < 0
                      ? "var(--fl-good)"
                      : current && current.step_kg > 0
                        ? "#f87171"
                        : "var(--muted)",
                }}
              >
                Step {current ? fmtDelta(current.step_kg) : "0.0 kg"}
              </span>
            </div>
          </div>

          <div className="wv-actions">
            <button
              type="button"
              className={`fl-btn ${playing ? "active" : "primary"}`}
              onClick={playing ? stopPlayback : startPlayback}
            >
              {playing ? "■ Stop" : "▶ Play 48 weeks (5s)"}
            </button>
            <button
              type="button"
              className={`fl-btn ${ticksOn ? "active" : ""}`}
              onClick={() => setTicksOn((v) => !v)}
              aria-pressed={ticksOn}
            >
              {ticksOn ? "Ticks: ON" : "Ticks: OFF"}
            </button>
            <button
              type="button"
              className="fl-btn subtle"
              disabled={!isReplay}
              style={{ opacity: isReplay ? 1 : 0.35 }}
              onClick={() => scrubToIndex(lastIdx, false)}
            >
              Latest
            </button>
          </div>
        </div>

        {/* Interactive combined Bar Silhouette + Precision Vernier Tick Track */}
        <div
          className="wv-deck"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            const r = e.currentTarget.getBoundingClientRect();
            const frac = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
            scrubToIndex(Math.round(frac * lastIdx), true);
          }}
          onPointerMove={(e) => {
            if (e.buttons !== 1 && e.pointerType === "mouse") return;
            const r = e.currentTarget.getBoundingClientRect();
            const frac = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
            scrubToIndex(Math.round(frac * lastIdx), true);
          }}
        >
          <div className="wv-bars">
            {points.map((p, i) => {
              const barH = Math.max(8, Math.round((Math.abs(p.delta_kg) / maxBarAbs) * 100));
              const isCur = i === activeIdx;
              const isPast = i < activeIdx;
              return (
                <div key={p.date} className="wv-bar-col">
                  <div
                    className="wv-bar"
                    style={{
                      height: `${barH}%`,
                      background: isCur
                        ? "#ef4444"
                        : isPast
                          ? playing
                            ? "#4ade80"
                            : "rgba(74, 222, 128, 0.44)"
                          : "rgba(255, 255, 255, 0.12)",
                    }}
                  />
                </div>
              );
            })}
          </div>

          <div className="wv-ticks">
            {points.map((p, i) => {
              const isCur = i === activeIdx;
              const major = i % 5 === 0 || p.is_new_low;
              return (
                <div key={p.date} className="wv-tick-col">
                  <div
                    className="wv-tick"
                    style={{
                      height: isCur ? 44 : major ? 28 : 14,
                      width: isCur ? 3 : 1.5,
                      background: isCur
                        ? "#ef4444"
                        : p.is_new_low
                          ? "#4ade80"
                          : "rgba(255, 255, 255, 0.28)",
                    }}
                  />
                </div>
              );
            })}
          </div>

          {first && latest && (
            <div className="wv-axis">
              <span>{fmtShortDate(first.date)}</span>
              {mid && <span>{fmtShortDate(mid.date)}</span>}
              <span>{fmtShortDate(latest.date)}</span>
            </div>
          )}
        </div>

        <div className="wv-foot">
          <span>Drag across ruler ticks or press Play to hear your 48-week progression</span>
          <span>
            {latest ? `Latest: ${fmtShortDate(latest.date)} (${fmtDelta(latest.delta_kg)})` : ""}
          </span>
        </div>
      </section>

      {/* Relative 10-kg Milestone Track (tap any reached milestone to jump) */}
      <section className="fl-milestones" aria-label="10 kg relative progress milestones">
        {milestones.map((m) => {
          const isSelected = m.index !== null && m.index === activeIdx;
          return (
            <button
              key={m.target}
              type="button"
              disabled={!m.reached || m.index === null}
              onClick={() => m.index !== null && scrubToIndex(m.index, true)}
              className={`fl-ms-node ${m.reached ? "reached" : "next"} ${isSelected ? "selected" : ""}`}
            >
              <span className="fl-ms-val">
                −{Math.abs(m.target)} kg {m.reached ? "✓" : ""}
              </span>
              <span className="fl-ms-sub">
                {m.reached && m.date ? fmtShortDate(m.date) : "Next milestone"}
              </span>
            </button>
          );
        })}
      </section>

      {/* Compact Check-in History */}
      <section>
        <div className="fl-section-head">
          <h2 className="fl-section-title">Check-in History</h2>
          {points.length > 8 && (
            <button
              type="button"
              className="fl-btn subtle"
              onClick={() => setShowAllRows((v) => !v)}
            >
              {showAllRows ? "Show recent 8" : `Show all ${points.length}`}
            </button>
          )}
        </div>

        <div className="fl-checkin-list">
          <div className="fl-checkin-header" aria-hidden="true">
            <span>Date</span>
            <span>Week</span>
            <div className="fl-step-axis-labels">
              <span className="is-gain">← +gain</span>
              <span>0</span>
              <span className="is-loss">−loss →</span>
            </div>
            <span style={{ textAlign: "right" }}>Step</span>
            <span style={{ textAlign: "right" }}>Total Δ</span>
          </div>
          {shownRows.map((p) => {
            const halfPct = Math.min(50, (Math.abs(p.step_kg) / maxStepMag) * 50);
            const isDown = p.step_kg < 0;
            const isUp = p.step_kg > 0;
            return (
              <div
                key={p.date}
                className={`fl-checkin-row ${p.index === activeIdx ? "selected" : ""}`}
                onClick={() => scrubToIndex(p.index, true)}
              >
                <span style={{ fontWeight: 500 }}>{fmtDate(p.date)}</span>
                <span style={{ color: "var(--muted)" }}>Wk {p.wk.toFixed(0)}</span>
                <div className="fl-step-bar-wrap">
                  <span className="fl-step-zero" aria-hidden="true" />
                  {p.step_kg !== 0 && (
                    <div
                      className={`fl-step-bar ${isDown ? "is-loss" : "is-gain"}`}
                      style={{ width: `${Math.max(2, halfPct).toFixed(1)}%` }}
                    />
                  )}
                </div>
                <span
                  style={{
                    textAlign: "right",
                    fontWeight: 600,
                    color: isDown ? "#4ade80" : isUp ? "#f87171" : "var(--muted)",
                  }}
                >
                  {fmtDelta(p.step_kg)}
                </span>
                <span style={{ textAlign: "right", fontWeight: 650 }}>
                  {fmtDelta(p.delta_kg)}
                </span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
