"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { WeightProgressPoint, WeightProgressSummary } from "@/lib/weights";
import { CopyLinkButton } from "@/components/FoodLogClient";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAY_MS = 86_400_000;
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

export function WeightProgressClient({ summary }: { summary: WeightProgressSummary }) {
  const { points } = summary;
  const lastIdx = Math.max(0, points.length - 1);

  const [activeIdx, setActiveIdx] = useState<number>(lastIdx);
  const [ticksOn, setTicksOn] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [showAllRows, setShowAllRows] = useState(false);

  const audioRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<number | null>(null);
  const diagramRef = useRef<SVGSVGElement | null>(null);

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

  // Peak (lowest relative delta) point
  const peakPoint = useMemo(() => {
    if (points.length === 0) return null;
    return points.reduce((best, p) => (p.delta_kg < best.delta_kg ? p : best), points[0]);
  }, [points]);

  // Redesigned minimal architectural trajectory geometry
  const W = 920;
  const H = 248;
  const padL = 18;
  const padR = 52;
  const padT = 22;
  const padB = 30;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const startMs = points.length > 0 ? parseISO(points[0].date) : Date.now();
  const endMs = points.length > 0 ? parseISO(points[lastIdx].date) : startMs + DAY_MS;
  const spanMs = Math.max(DAY_MS, endMs - startMs);

  const lowestYVal = points.length > 0 ? Math.min(...points.map((p) => p.delta_kg)) : -45;
  const minY = Math.floor((lowestYVal - 5) / 10) * 10;
  const maxY = 2;

  const xOf = (ms: number) => padL + ((ms - startMs) / spanMs) * plotW;
  const yOf = (delta: number) => padT + ((maxY - delta) / Math.max(1, maxY - minY)) * plotH;

  const yRails: number[] = [];
  for (let v = 0; v >= minY; v -= 10) yRails.push(v);

  const xMonthTicks: { ms: number; label: string }[] = [];
  {
    const d0 = new Date(startMs);
    let cur = Date.UTC(d0.getUTCFullYear(), d0.getUTCMonth(), 1);
    while (cur <= endMs) {
      if (cur >= startMs + 5 * DAY_MS) {
        const dt = new Date(cur);
        const label =
          dt.getUTCMonth() === 0
            ? `${MONTHS[0]} '${String(dt.getUTCFullYear()).slice(2)}`
            : MONTHS[dt.getUTCMonth()];
        xMonthTicks.push({ ms: cur, label });
      }
      const dt = new Date(cur);
      cur = Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth() + 2, 1);
    }
  }

  const fullPath = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${xOf(parseISO(p.date)).toFixed(1)},${yOf(p.delta_kg).toFixed(1)}`)
    .join(" ");

  const activeSlice = points.slice(0, activeIdx + 1);
  const activePath = activeSlice
    .map((p, i) => `${i === 0 ? "M" : "L"}${xOf(parseISO(p.date)).toFixed(1)},${yOf(p.delta_kg).toFixed(1)}`)
    .join(" ");

  const activeArea =
    activeSlice.length > 1
      ? `${activePath} L${xOf(parseISO(activeSlice[activeSlice.length - 1].date)).toFixed(1)},${(H - padB).toFixed(1)} L${xOf(parseISO(activeSlice[0].date)).toFixed(1)},${(H - padB).toFixed(1)} Z`
      : "";

  const benchPoints = useMemo(() => {
    if (points.length < 2) return [] as { x: number; y: number }[];
    const lastWk = points[lastIdx].wk;
    const out: { x: number; y: number }[] = [];
    for (let w = 0; w <= lastWk + 0.01; w += 1) {
      const clampedW = Math.min(w, lastWk);
      const ms = startMs + clampedW * 7 * DAY_MS;
      out.push({
        x: padL + ((ms - startMs) / spanMs) * plotW,
        y: padT + ((maxY - avgDieterAtWeek(clampedW)) / Math.max(1, maxY - minY)) * plotH,
      });
    }
    return out;
  }, [points, lastIdx, startMs, spanMs, plotW, padL, padT, maxY, minY, plotH]);

  const benchPath = benchPoints
    .map((pt, i) => `${i === 0 ? "M" : "L"}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`)
    .join(" ");
  const benchEnd = benchPoints[benchPoints.length - 1] ?? null;

  function findNearestPoint(clientX: number): number | null {
    const svg = diagramRef.current;
    if (!svg || points.length === 0) return null;
    const rect = svg.getBoundingClientRect();
    const svgX = ((clientX - rect.left) / Math.max(1, rect.width)) * W;
    let best = 0;
    let bestDist = Infinity;
    for (let i = 0; i < points.length; i++) {
      const d = Math.abs(xOf(parseISO(points[i].date)) - svgX);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    }
    return best;
  }

  const maxStepMag = Math.max(2, ...points.map((p) => Math.abs(p.step_kg)));
  const reversedPoints = useMemo(() => [...points].reverse(), [points]);
  const shownRows = showAllRows ? reversedPoints : reversedPoints.slice(0, 8);

  const curX = current ? xOf(parseISO(current.date)) : padL;
  const curY = current ? yOf(current.delta_kg) : padT;
  const tagW = 66;
  const tagX = Math.max(padL + 4, Math.min(W - padR - tagW - 4, curX - tagW / 2));
  const tagY = curY > padT + 30 ? curY - 26 : curY + 14;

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

      {/* UNIFIED COMPONENT: Vernier Scrubber + Web Audio 'Play 48 Weeks' Synth */}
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

      {/* REDESIGNED MINIMAL EDITORIAL TRAJECTORY DIAGRAM (synced with Vernier, zero layout shift) */}
      <section className="wt-diagram" aria-label="Weight progress trajectory diagram">
        <div className="wt-head">
          <span className="wt-eyebrow">Trajectory · Δ kg from Day 0</span>
          <span className="wt-telemetry">
            {current
              ? `Wk ${current.wk.toFixed(0)} · ${fmtShortDate(current.date)} · ${fmtDelta(current.delta_kg)}`
              : ""}
          </span>
        </div>

        <div className="wt-screen">
          <svg
            ref={diagramRef}
            className="wt-svg"
            viewBox={`0 0 ${W} ${H}`}
            role="img"
            aria-label="Relative weight trajectory from Day 0 compared to average dieter"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              const idx = findNearestPoint(e.clientX);
              if (idx !== null) scrubToIndex(idx, true);
            }}
            onPointerMove={(e) => {
              if (e.buttons !== 1 && e.pointerType === "mouse") return;
              const idx = findNearestPoint(e.clientX);
              if (idx !== null) scrubToIndex(idx, true);
            }}
          >
            <defs>
              <linearGradient id="wtSubtleWash" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#4ade80" stopOpacity="0.11" />
                <stop offset="100%" stopColor="#4ade80" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Clean horizontal 10-kg milestone rails */}
            {yRails.map((v) => {
              const y = yOf(v);
              return (
                <g key={v}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={W - padR}
                    y2={y}
                    stroke={v === 0 ? "rgba(255,255,255,0.16)" : "rgba(255,255,255,0.06)"}
                    strokeDasharray={v === 0 ? undefined : "2 5"}
                  />
                  <text
                    x={W - padR + 10}
                    y={y + 3.5}
                    textAnchor="start"
                    fill="#666666"
                    fontSize="10.5"
                    fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                  >
                    {v === 0 ? "0" : `−${Math.abs(v)}`}
                  </text>
                </g>
              );
            })}

            {/* Quiet month markers */}
            {xMonthTicks.map((t) => (
              <text
                key={t.ms}
                x={xOf(t.ms)}
                y={H - 8}
                textAnchor="middle"
                fill="#595959"
                fontSize="10.5"
                fontFamily="var(--font-sans), sans-serif"
              >
                {t.label}
              </text>
            ))}

            {/* Subtle area wash under active trace */}
            {activeArea && <path d={activeArea} fill="url(#wtSubtleWash)" />}

            {/* Quiet Avg Dieter benchmark with inline label */}
            {benchPath && (
              <path
                d={benchPath}
                fill="none"
                stroke="rgba(255,255,255,0.22)"
                strokeWidth="1.2"
                strokeDasharray="2 4"
              />
            )}
            {benchEnd && (
              <text
                x={benchEnd.x - 4}
                y={benchEnd.y - 7}
                textAnchor="end"
                fill="#737373"
                fontSize="10"
                fontFamily="var(--font-sans), sans-serif"
              >
                Avg dieter ({fmtDelta(summary.avg_dieter_end_delta_kg)})
              </text>
            )}

            {/* Full faint curve + crisp highlighted curve up to Vernier needle */}
            {fullPath && (
              <path
                d={fullPath}
                fill="none"
                stroke="rgba(255,255,255,0.18)"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
            )}
            {activePath && (
              <path
                d={activePath}
                fill="none"
                stroke="#f5f5f5"
                strokeWidth="2.2"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            )}

            {/* Quiet emerald ticks at reached 10-kg milestones */}
            {milestones.map((m) => {
              if (!m.reached || m.index === null) return null;
              const mp = points[m.index];
              if (!mp) return null;
              const mx = xOf(parseISO(mp.date));
              const my = yOf(mp.delta_kg);
              return (
                <circle
                  key={m.target}
                  cx={mx}
                  cy={my}
                  r="3"
                  fill="#050505"
                  stroke="#4ade80"
                  strokeWidth="1.5"
                />
              );
            })}

            {/* Peak callout dot */}
            {peakPoint && (
              <g>
                <circle
                  cx={xOf(parseISO(peakPoint.date))}
                  cy={yOf(peakPoint.delta_kg)}
                  r="3.2"
                  fill="#4ade80"
                />
                <text
                  x={xOf(parseISO(peakPoint.date))}
                  y={Math.min(H - padB - 6, yOf(peakPoint.delta_kg) + 15)}
                  textAnchor="middle"
                  fill="#4ade80"
                  fontSize="10"
                  fontWeight="600"
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                >
                  Peak {fmtDelta(peakPoint.delta_kg)}
                </text>
              </g>
            )}

            {/* Active OP-1 orange needle & inline readout badge */}
            {current && (
              <g>
                <line
                  x1={curX}
                  y1={padT}
                  x2={curX}
                  y2={H - padB}
                  stroke="rgba(255, 85, 0, 0.5)"
                  strokeWidth="1"
                  strokeDasharray="2 3"
                />
                <circle cx={curX} cy={curY} r="7" fill="rgba(255, 85, 0, 0.2)" />
                <circle cx={curX} cy={curY} r="4" fill="#ff5500" stroke="#050505" strokeWidth="1.6" />
                <rect
                  x={tagX}
                  y={tagY}
                  width={tagW}
                  height="18"
                  rx="4"
                  fill="#111111"
                  stroke="rgba(255, 85, 0, 0.55)"
                  strokeWidth="1"
                />
                <text
                  x={tagX + tagW / 2}
                  y={tagY + 12.5}
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="10"
                  fontWeight="600"
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                >
                  {fmtDelta(current.delta_kg)}
                </text>
              </g>
            )}
          </svg>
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
