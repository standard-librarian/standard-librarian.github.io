"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { WeightProgressSummary } from "@/lib/weights";
import { CopyLinkButton } from "@/components/FoodLogClient";
import { VernierAudioEngine } from "@/lib/audio/vernier-synth";
import {
  formatMediumDate,
  formatMonthDay,
  formatSignedKg,
  formatSignedRate,
} from "@/lib/core/date";

export function WeightProgressClient({ summary }: { summary: WeightProgressSummary }) {
  const { points } = summary;
  const lastIdx = Math.max(0, points.length - 1);

  const [activeIdx, setActiveIdx] = useState<number>(lastIdx);
  const [ticksOn, setTicksOn] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [showAllRows, setShowAllRows] = useState(false);

  const audioRef = useRef<VernierAudioEngine | null>(null);
  const timerRef = useRef<number | null>(null);

  function getAudio(): VernierAudioEngine {
    if (!audioRef.current) audioRef.current = new VernierAudioEngine();
    return audioRef.current;
  }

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
    const engine = getAudio();
    let i = 0;
    setActiveIdx(0);
    engine.playProgressNote(points[0].delta_kg, 0, points[0].is_new_low);
    i = 1;

    timerRef.current = window.setInterval(() => {
      if (i >= points.length) {
        stopPlayback();
        setActiveIdx(lastIdx);
        return;
      }
      setActiveIdx(i);
      engine.playProgressNote(points[i].delta_kg, points[i - 1].delta_kg, points[i].is_new_low);
      i++;
    }, 145);
  }

  useEffect(() => {
    return () => {
      stopPlayback();
      audioRef.current?.dispose();
    };
  }, []);

  function scrubToIndex(next: number, playAudio = true) {
    if (playing) stopPlayback();
    const clamped = Math.max(0, Math.min(lastIdx, next));
    if (clamped !== activeIdx) {
      setActiveIdx(clamped);
      if (playAudio && ticksOn && points[clamped]) {
        getAudio().playTick(points[clamped].is_new_low);
      }
    }
  }

  const milestones = useMemo(() => {
    return [-10, -20, -30, -40, -50].map((target) => {
      const hit = points.find((p) => p.delta_kg <= target);
      return {
        target,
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
      <section className="fl-weight-hero">
        <div>
          <div className="fl-hero-eyebrow">
            Relative Progress · {formatMediumDate(summary.start_date)} → {formatMediumDate(summary.latest_date)}
          </div>
          <div className="fl-hero-number">
            <span className="accent">{formatSignedKg(current?.delta_kg ?? summary.total_delta_kg)}</span>
          </div>
          <p className="fl-hero-caption">
            {summary.total_weeks} weeks · {summary.count} check-ins · peak{" "}
            <strong style={{ color: "var(--ink)" }}>{formatSignedKg(summary.peak_delta_kg)}</strong> ·{" "}
            progress only (no absolute weights)
          </p>
        </div>

        <div className="fl-nav-group">
          <CopyLinkButton path="/weight" label="Share" />
        </div>
      </section>

      <section className="fl-stat-strip">
        <div className="fl-stat-cell">
          <span className="fl-stat-label">Recent Pace</span>
          <span className="fl-stat-val" style={{ color: "var(--fl-good)" }}>
            {formatSignedRate(summary.recent_rate_wk)}
          </span>
          <span className="fl-stat-sub">Latest step {formatSignedKg(summary.latest_step_kg)}</span>
        </div>

        <div className="fl-stat-cell">
          <span className="fl-stat-label">Overall Pace</span>
          <span className="fl-stat-val">{formatSignedRate(summary.overall_rate_wk)}</span>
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
            {formatSignedKg(summary.total_delta_kg)} vs {formatSignedKg(summary.avg_dieter_end_delta_kg)} · methodology
          </span>
        </Link>
      </section>

      <section className="wv-instrument" aria-label="Interactive Vernier Scrubber and Year Audio Playback">
        <div className="wv-top">
          <div>
            <div className="wv-eyebrow">
              {current ? `${current.date} · WK ${current.wk.toFixed(1)}` : ""}
              {isReplay ? " · REPLAY" : " · LATEST"}
            </div>
            <div className="wv-readout">
              <strong style={{ color: "var(--fl-good)" }}>
                {current ? formatSignedKg(current.delta_kg) : "0.0 kg"}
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
                Step {current ? formatSignedKg(current.step_kg) : "0.0 kg"}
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
              className="fl-btn"
              disabled={!isReplay}
              style={{ opacity: isReplay ? 1 : 0.42, cursor: isReplay ? "pointer" : "default" }}
              onClick={() => scrubToIndex(lastIdx, false)}
            >
              Latest
            </button>
          </div>
        </div>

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
              <span>{formatMonthDay(first.date)}</span>
              {mid && <span>{formatMonthDay(mid.date)}</span>}
              <span>{formatMonthDay(latest.date)}</span>
            </div>
          )}
        </div>

        <div className="wv-foot">
          <span>Drag across ruler ticks or press Play to hear your 48-week progression</span>
          <span>
            {latest ? `Latest: ${formatMonthDay(latest.date)} (${formatSignedKg(latest.delta_kg)})` : ""}
          </span>
        </div>
      </section>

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
                {m.reached && m.date ? formatMonthDay(m.date) : "Next milestone"}
              </span>
            </button>
          );
        })}
      </section>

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
                <span style={{ fontWeight: 500 }}>{formatMediumDate(p.date)}</span>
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
                  {formatSignedKg(p.step_kg)}
                </span>
                <span style={{ textAlign: "right", fontWeight: 650 }}>
                  {formatSignedKg(p.delta_kg)}
                </span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
