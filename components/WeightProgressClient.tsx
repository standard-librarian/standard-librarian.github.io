"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { WeightProgressPoint, WeightProgressSummary } from "@/lib/weights";
import { CopyLinkButton } from "@/components/FoodLogClient";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAY_MS = 86_400_000;
const SYNTH_SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99];

function parseISO(s: string): number {
  const [y, m, d] = s.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

function toISO(ms: number): string {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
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

function avgDieterAtWeek(wk: number): number {
  if (wk <= 0) return 0;
  const loss = -10.2 * (1 - Math.exp(-wk / 10.5));
  const regain = wk > 20 ? 0.115 * (wk - 20) : 0;
  return Math.round(Math.min(0, loss + regain) * 100) / 100;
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

interface ForecastPoint {
  date: string;
  ms: number;
  mid: number;
  p10: number;
  p90: number;
}

/**
 * Strictly shift-invariant 6-month pace projection (Δ kg from Day 0 only).
 */
function buildRelativeForecast(points: WeightProgressPoint[], anchorIdx: number): ForecastPoint[] {
  const anchor = points[anchorIdx];
  const anchorMs = parseISO(anchor.date);

  const rates: number[] = [];
  for (let i = 1; i <= anchorIdx; i++) {
    const gapDays = (parseISO(points[i].date) - parseISO(points[i - 1].date)) / DAY_MS;
    if (gapDays > 0 && gapDays <= 14) {
      rates.push(points[i].step_kg / (gapDays / 7));
    }
  }

  let sigmaWk = 0.85;
  if (rates.length >= 3) {
    const mean = rates.reduce((a, b) => a + b, 0) / rates.length;
    const variance = rates.reduce((a, b) => a + (b - mean) ** 2, 0) / rates.length;
    sigmaWk = Math.max(0.5, Math.min(1.25, Math.sqrt(variance)));
  }

  const elapsedWks = Math.max(1, anchor.wk);
  const empiricalRate = anchor.delta_kg / elapsedWks;
  const weeklyLoss = Math.max(0.45, Math.min(0.88, Math.abs(empiricalRate) * 0.9));

  const out: ForecastPoint[] = [];
  for (let wkStep = 0; wkStep <= 24; wkStep += 2) {
    const ms = anchorMs + wkStep * 7 * DAY_MS;
    const decay = wkStep === 0 ? 0 : (1 - Math.exp(-wkStep / 42)) * 42;
    const mid = Math.round((anchor.delta_kg - weeklyLoss * decay) * 10) / 10;
    const band = 1.28 * sigmaWk * Math.sqrt(wkStep) * 0.7;
    out.push({
      date: toISO(ms),
      ms,
      mid,
      p10: Math.round((mid - band) * 10) / 10,
      p90: Math.round((mid + band) * 10) / 10,
    });
  }
  return out;
}

export function WeightProgressClient({ summary }: { summary: WeightProgressSummary }) {
  const { points } = summary;
  const lastIdx = Math.max(0, points.length - 1);

  const [range, setRange] = useState<"all" | "6m" | "3m">("all");
  const [activeIdx, setActiveIdx] = useState<number>(lastIdx);
  const [ticksOn, setTicksOn] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [showForecast, setShowForecast] = useState(true);
  const [showBench, setShowBench] = useState(true);
  const [showAllRows, setShowAllRows] = useState(false);

  const audioRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<number | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const isReplay = activeIdx !== lastIdx && !playing;
  const current = points[activeIdx] ?? points[lastIdx];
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
    setRange("all");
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
      return { target: t, reached: Boolean(hit), date: hit?.date ?? null };
    });
  }, [points]);

  // Visible slice for chart range zoom
  const visiblePoints = useMemo(() => {
    if (range === "all" || points.length === 0) return points;
    const latestMs = parseISO(points[lastIdx].date);
    const cutoff = latestMs - (range === "6m" ? 182 : 92) * DAY_MS;
    const sliced = points.filter((p) => parseISO(p.date) >= cutoff);
    return sliced.length >= 2 ? sliced : points;
  }, [points, range, lastIdx]);

  const forecast = useMemo(
    () => (points.length > 0 ? buildRelativeForecast(points, activeIdx) : []),
    [points, activeIdx]
  );

  // SVG chart dimensions
  const W = 960;
  const H = 310;
  const padL = 50;
  const padR = 18;
  const padT = 18;
  const padB = 32;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const startAllMs = points.length > 0 ? parseISO(points[0].date) : Date.now();
  const minMs = visiblePoints.length > 0 ? parseISO(visiblePoints[0].date) - 3 * DAY_MS : startAllMs;
  const endActualMs = points.length > 0 ? parseISO(points[lastIdx].date) : startAllMs + DAY_MS;
  const includeForecastInX = showForecast && !playing && (range === "all" || isReplay);
  const endFcMs = includeForecastInX && forecast.length > 0 ? forecast[forecast.length - 1].ms : endActualMs;
  const maxMs = Math.max(endActualMs, endFcMs) + 5 * DAY_MS;

  const yValues = [
    ...visiblePoints.map((p) => p.delta_kg),
    ...(range === "all" ? [0] : []),
    ...(includeForecastInX ? forecast.flatMap((f) => [f.p10, f.p90]) : []),
  ];
  const minY = Math.floor(((yValues.length ? Math.min(...yValues) : -50) - 3) / 5) * 5;
  const maxY = Math.ceil(((yValues.length ? Math.max(...yValues) : 0) + 2) / 5) * 5;

  const xOf = (ms: number) => padL + ((ms - minMs) / Math.max(1, maxMs - minMs)) * plotW;
  const yOf = (delta: number) => padT + ((maxY - delta) / Math.max(1, maxY - minY)) * plotH;

  const yStep = maxY - minY <= 25 ? 5 : 10;
  const yTicks: number[] = [];
  for (let v = Math.floor(maxY / yStep) * yStep; v >= minY; v -= yStep) yTicks.push(v);

  const xTicks: { ms: number; label: string }[] = [];
  {
    const d0 = new Date(minMs);
    let cur = Date.UTC(d0.getUTCFullYear(), d0.getUTCMonth(), 1);
    const stepMonths = range === "3m" ? 1 : 2;
    while (cur <= maxMs) {
      if (cur >= minMs) {
        const dt = new Date(cur);
        const label =
          dt.getUTCMonth() === 0
            ? `${MONTHS[0]} '${String(dt.getUTCFullYear()).slice(2)}`
            : MONTHS[dt.getUTCMonth()];
        xTicks.push({ ms: cur, label });
      }
      const dt = new Date(cur);
      cur = Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth() + stepMonths, 1);
    }
  }

  const actualLinePath = visiblePoints
    .map((p, i) => `${i === 0 ? "M" : "L"}${xOf(parseISO(p.date)).toFixed(1)},${yOf(p.delta_kg).toFixed(1)}`)
    .join(" ");

  const activeLinePoints = visiblePoints.filter((p) => p.index <= activeIdx);
  const activeLinePath = activeLinePoints
    .map((p, i) => `${i === 0 ? "M" : "L"}${xOf(parseISO(p.date)).toFixed(1)},${yOf(p.delta_kg).toFixed(1)}`)
    .join(" ");

  const activeAreaPath =
    activeLinePoints.length > 1
      ? `${activeLinePath} L${xOf(parseISO(activeLinePoints[activeLinePoints.length - 1].date)).toFixed(1)},${(H - padB).toFixed(1)} L${xOf(parseISO(activeLinePoints[0].date)).toFixed(1)},${(H - padB).toFixed(1)} Z`
      : "";

  const benchPath = (() => {
    if (!showBench || visiblePoints.length < 2) return "";
    const firstWk = Math.max(0, visiblePoints[0].wk);
    const lastWk = visiblePoints[visiblePoints.length - 1].wk;
    const segs: string[] = [];
    for (let w = firstWk; w <= lastWk + 0.01; w += 1) {
      const clampedW = Math.min(w, lastWk);
      const ms = startAllMs + clampedW * 7 * DAY_MS;
      segs.push(
        `${segs.length === 0 ? "M" : "L"}${xOf(ms).toFixed(1)},${yOf(avgDieterAtWeek(clampedW)).toFixed(1)}`
      );
    }
    return segs.join(" ");
  })();

  const visibleForecast = includeForecastInX
    ? forecast.filter((f) => f.ms >= minMs && f.ms <= maxMs)
    : [];
  const fcMidPath = visibleForecast
    .map((f, i) => `${i === 0 ? "M" : "L"}${xOf(f.ms).toFixed(1)},${yOf(f.mid).toFixed(1)}`)
    .join(" ");
  const fcBandPath =
    visibleForecast.length > 1
      ? [
          ...visibleForecast.map((f, i) => `${i === 0 ? "M" : "L"}${xOf(f.ms).toFixed(1)},${yOf(f.p10).toFixed(1)}`),
          ...[...visibleForecast].reverse().map((f) => `L${xOf(f.ms).toFixed(1)},${yOf(f.p90).toFixed(1)}`),
          "Z",
        ].join(" ")
      : "";

  function findNearestVisible(clientX: number): number | null {
    const svg = svgRef.current;
    if (!svg || visiblePoints.length === 0) return null;
    const rect = svg.getBoundingClientRect();
    const svgX = ((clientX - rect.left) / Math.max(1, rect.width)) * W;
    let best = visiblePoints[0].index;
    let bestDist = Infinity;
    for (const p of visiblePoints) {
      const d = Math.abs(xOf(parseISO(p.date)) - svgX);
      if (d < bestDist) {
        bestDist = d;
        best = p.index;
      }
    }
    return best;
  }

  const maxStepMag = Math.max(2, ...points.map((p) => Math.abs(p.step_kg)));
  const reversedPoints = useMemo(() => [...points].reverse(), [points]);
  const shownRows = showAllRows ? reversedPoints : reversedPoints.slice(0, 8);
  const currentInVisible = visiblePoints.some((p) => p.index === current?.index);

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
          <div className="fl-seg" role="group" aria-label="Time range">
            {(
              [
                ["all", "All"],
                ["6m", "6M"],
                ["3m", "3M"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={`fl-seg-btn ${range === id ? "active" : ""}`}
                onClick={() => setRange(id)}
              >
                {label}
              </button>
            ))}
          </div>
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

        <div className="fl-stat-cell">
          <span className="fl-stat-label">vs Avg Dieter</span>
          <span className="fl-stat-val" style={{ color: "var(--fl-blue)" }}>
            {summary.vs_avg_ratio.toFixed(1)}×
          </span>
          <span className="fl-stat-sub">
            {fmtDelta(summary.total_delta_kg)} vs {fmtDelta(summary.avg_dieter_end_delta_kg)}
          </span>
        </div>
      </section>

      {/* UNIFIED COMPONENT: Vernier Scrubber + Web Audio 'Play 48 Weeks' Synth */}
      <section className="wv-instrument" aria-label="Interactive Vernier Scrubber and Year Audio Playback">
        <div className="wv-top">
          <div>
            <div className="wv-eyebrow">
              {current ? `${current.date} · WK ${current.wk.toFixed(1)}` : ""}
              {isReplay && " · REPLAY"}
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
                        ? "var(--fl-orange)"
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
            {isReplay && (
              <button
                type="button"
                className="fl-btn subtle"
                onClick={() => scrubToIndex(lastIdx, false)}
              >
                Latest
              </button>
            )}
          </div>
        </div>

        {/* Interactive combined Bar Silhouette + OP-1 Vernier Tick Track */}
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
          {/* Top half: Year Synth rising silhouette bars */}
          <div className="wv-bars">
            {points.map((p, i) => {
              const barH = Math.max(10, Math.round((Math.abs(p.delta_kg) / maxBarAbs) * 100));
              const isCur = i === activeIdx;
              const isPast = i < activeIdx;
              return (
                <div key={p.date} className="wv-bar-col">
                  <div
                    className="wv-bar"
                    style={{
                      height: `${barH}%`,
                      background: isCur
                        ? "#ff5500"
                        : isPast
                          ? playing
                            ? "#4ade80"
                            : "rgba(74, 222, 128, 0.42)"
                          : "rgba(255, 255, 255, 0.12)",
                    }}
                  />
                </div>
              );
            })}
          </div>

          {/* Bottom half: Precision Vernier Ruler Ticks */}
          <div className="wv-ticks">
            {points.map((p, i) => {
              const isCur = i === activeIdx;
              const major = i % 5 === 0 || p.is_new_low;
              return (
                <div key={p.date} className="wv-tick-col">
                  <div
                    className="wv-tick"
                    style={{
                      height: isCur ? 34 : major ? 22 : 12,
                      width: isCur ? 3 : 1.5,
                      background: isCur
                        ? "#ff5500"
                        : p.is_new_low
                          ? "#4ade80"
                          : "rgba(255, 255, 255, 0.28)",
                    }}
                  />
                </div>
              );
            })}
          </div>
        </div>

        <div className="wv-foot">
          <span>Drag across ruler ticks or press Play to hear your 48-week progression</span>
          <span>
            {latest ? `Latest: ${fmtShortDate(latest.date)} (${fmtDelta(latest.delta_kg)})` : ""}
          </span>
        </div>
      </section>

      {/* Relative 10-kg Milestone Track */}
      <section className="fl-milestones" aria-label="10 kg relative progress milestones">
        {milestones.map((m) => (
          <div key={m.target} className={`fl-ms-node ${m.reached ? "reached" : "next"}`}>
            <span className="fl-ms-val">
              −{Math.abs(m.target)} kg {m.reached ? "✓" : ""}
            </span>
            <span className="fl-ms-sub">
              {m.reached && m.date ? fmtShortDate(m.date) : "Next milestone"}
            </span>
          </div>
        ))}
      </section>

      {/* Synced Full-Width Progress Curve */}
      <section className="fl-chart-shell">
        <svg
          ref={svgRef}
          className="fl-chart-svg"
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label="Relative weight change chart in kg from Day 0"
          onPointerMove={(e) => {
            if (e.buttons !== 1 && e.pointerType === "touch") return;
            const idx = findNearestVisible(e.clientX);
            if (idx !== null) scrubToIndex(idx, false);
          }}
          onClick={(e) => {
            const idx = findNearestVisible(e.clientX);
            if (idx !== null) scrubToIndex(idx, true);
          }}
        >
          <defs>
            <linearGradient id="mdhtWeightFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4ade80" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#4ade80" stopOpacity="0" />
            </linearGradient>
          </defs>

          {yTicks.map((v) => {
            const y = yOf(v);
            return (
              <g key={v}>
                <line
                  x1={padL}
                  y1={y}
                  x2={W - padR}
                  y2={y}
                  stroke={v === 0 ? "rgba(255,255,255,0.18)" : "rgba(255,255,255,0.06)"}
                  strokeDasharray={v === 0 ? undefined : "2 6"}
                />
                <text
                  x={padL - 10}
                  y={y + 4}
                  textAnchor="end"
                  fill="#737373"
                  fontSize="11"
                  fontFamily="var(--font-sans), sans-serif"
                >
                  {v === 0 ? "0" : `−${Math.abs(v)}`}
                </text>
              </g>
            );
          })}

          {xTicks.map((t) => (
            <text
              key={t.ms}
              x={xOf(t.ms)}
              y={H - 8}
              textAnchor="middle"
              fill="#737373"
              fontSize="11"
              fontFamily="var(--font-sans), sans-serif"
            >
              {t.label}
            </text>
          ))}

          {activeAreaPath && <path d={activeAreaPath} fill="url(#mdhtWeightFill)" />}
          {fcBandPath && <path d={fcBandPath} fill="rgba(74, 222, 128, 0.08)" />}
          {fcMidPath && (
            <path
              d={fcMidPath}
              fill="none"
              stroke="#4ade80"
              strokeWidth="1.6"
              strokeDasharray="4 5"
              opacity="0.85"
            />
          )}
          {benchPath && (
            <path
              d={benchPath}
              fill="none"
              stroke="rgba(255,255,255,0.24)"
              strokeWidth="1.35"
              strokeDasharray="3 5"
            />
          )}

          {/* Full muted curve + highlighted active curve up to needle */}
          {actualLinePath && (
            <path
              d={actualLinePath}
              fill="none"
              stroke="rgba(255,255,255,0.22)"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
          )}
          {activeLinePath && (
            <path
              d={activeLinePath}
              fill="none"
              stroke="#f5f5f5"
              strokeWidth="2.3"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          )}

          {current && currentInVisible && (
            <g>
              <line
                x1={xOf(parseISO(current.date))}
                y1={padT}
                x2={xOf(parseISO(current.date))}
                y2={H - padB}
                stroke="rgba(255, 85, 0, 0.45)"
                strokeDasharray="2 4"
              />
              <circle
                cx={xOf(parseISO(current.date))}
                cy={yOf(current.delta_kg)}
                r="8"
                fill="rgba(255, 85, 0, 0.22)"
              />
              <circle
                cx={xOf(parseISO(current.date))}
                cy={yOf(current.delta_kg)}
                r="4.5"
                fill="#ff5500"
                stroke="#000000"
                strokeWidth="1.8"
              />
            </g>
          )}
        </svg>

        <div className="fl-chart-foot">
          <div className="fl-legend-toggles">
            <button
              type="button"
              className={`fl-legend-btn ${!showForecast ? "off" : ""}`}
              onClick={() => setShowForecast((v) => !v)}
            >
              <span className="fl-swatch" style={{ background: "#4ade80" }} />
              6-mo pace
            </button>
            <button
              type="button"
              className={`fl-legend-btn ${!showBench ? "off" : ""}`}
              onClick={() => setShowBench((v) => !v)}
            >
              <span className="fl-swatch" style={{ background: "rgba(255,255,255,0.4)" }} />
              Avg dieter
            </button>
          </div>
          <span>Δ kg from Day 0</span>
        </div>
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
          {shownRows.map((p) => {
            const barPct = Math.min(100, Math.round((Math.abs(p.step_kg) / maxStepMag) * 100));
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
                  {p.step_kg !== 0 && (
                    <div
                      className="fl-step-bar"
                      style={{
                        width: `${Math.max(6, barPct)}%`,
                        background: isDown ? "var(--fl-good)" : "var(--fl-orange)",
                        opacity: isDown ? 0.78 : 0.65,
                      }}
                    />
                  )}
                </div>
                <span
                  style={{
                    textAlign: "right",
                    fontWeight: 600,
                    color: isDown ? "var(--fl-good)" : isUp ? "var(--fl-orange)" : "var(--muted)",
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
