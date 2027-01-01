"use client";

import { useMemo, useRef, useState } from "react";
import type { WeightProgressPoint, WeightProgressSummary } from "@/lib/weights";
import { CopyLinkButton } from "@/components/FoodLogClient";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAY_MS = 86_400_000;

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
  const [range, setRange] = useState<"all" | "6m" | "3m">("all");
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [scrubIdx, setScrubIdx] = useState<number | null>(null);
  const [showForecast, setShowForecast] = useState(true);
  const [showBench, setShowBench] = useState(true);
  const [showAllRows, setShowAllRows] = useState(false);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const lastIdx = Math.max(0, points.length - 1);
  const activeIdx = selectedIdx === null ? lastIdx : Math.min(selectedIdx, lastIdx);
  const isReplay = activeIdx !== lastIdx;
  const anchor = points[activeIdx];
  const latest = points[lastIdx];

  // Relative 10-kg drop milestones from Day 0 (strictly shift-invariant)
  const milestones = useMemo(() => {
    const targets = [-10, -20, -30, -40, -50];
    return targets.map((t) => {
      const hit = points.find((p) => p.delta_kg <= t);
      return {
        target: t,
        reached: Boolean(hit),
        date: hit?.date ?? null,
      };
    });
  }, [points]);

  // Visible slice for range zoom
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

  // Replay comparison against latest actual
  const replaySummary = useMemo(() => {
    if (!isReplay || !anchor || !latest || forecast.length === 0) return null;
    const latestMs = parseISO(latest.date);
    let projAtLatest = forecast[forecast.length - 1].mid;
    for (let i = 1; i < forecast.length; i++) {
      if (forecast[i].ms >= latestMs) {
        const span = Math.max(1, forecast[i].ms - forecast[i - 1].ms);
        const t = (latestMs - forecast[i - 1].ms) / span;
        projAtLatest = forecast[i - 1].mid + t * (forecast[i].mid - forecast[i - 1].mid);
        break;
      }
    }
    return {
      projAtLatest,
      actualLatest: latest.delta_kg,
      diff: latest.delta_kg - projAtLatest,
    };
  }, [isReplay, anchor, latest, forecast]);

  // SVG Geometry
  const W = 960;
  const H = 360;
  const padL = 54;
  const padR = 20;
  const padT = 20;
  const padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const startAllMs = points.length > 0 ? parseISO(points[0].date) : Date.now();
  const minMs =
    visiblePoints.length > 0 ? parseISO(visiblePoints[0].date) - 3 * DAY_MS : startAllMs;
  const endActualMs = points.length > 0 ? parseISO(points[lastIdx].date) : startAllMs + DAY_MS;
  const includeForecastInX = showForecast && (range === "all" || isReplay);
  const endFcMs =
    includeForecastInX && forecast.length > 0 ? forecast[forecast.length - 1].ms : endActualMs;
  const maxMs = Math.max(endActualMs, endFcMs) + 5 * DAY_MS;

  const yValues = [
    ...visiblePoints.map((p) => p.delta_kg),
    ...(range === "all" ? [0] : []),
    ...(includeForecastInX ? forecast.flatMap((f) => [f.p10, f.p90]) : []),
  ];
  const minYRaw = yValues.length ? Math.min(...yValues) : -50;
  const maxYRaw = yValues.length ? Math.max(...yValues) : 0;
  const minY = Math.floor((minYRaw - 3) / 5) * 5;
  const maxY = Math.ceil((maxYRaw + 2) / 5) * 5;

  const xOf = (ms: number) => padL + ((ms - minMs) / Math.max(1, maxMs - minMs)) * plotW;
  const yOf = (delta: number) => padT + ((maxY - delta) / Math.max(1, maxY - minY)) * plotH;

  // Y grid ticks (clean 10 kg steps, or 5 kg when zoomed)
  const yStep = maxY - minY <= 25 ? 5 : 10;
  const yTicks: number[] = [];
  for (let v = Math.floor(maxY / yStep) * yStep; v >= minY; v -= yStep) {
    yTicks.push(v);
  }

  // X month labels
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

  // Paths
  const actualLinePath = visiblePoints
    .map((p, i) => `${i === 0 ? "M" : "L"}${xOf(parseISO(p.date)).toFixed(1)},${yOf(p.delta_kg).toFixed(1)}`)
    .join(" ");

  const actualAreaPath =
    visiblePoints.length > 1
      ? `${actualLinePath} L${xOf(parseISO(visiblePoints[visiblePoints.length - 1].date)).toFixed(1)},${(H - padB).toFixed(1)} L${xOf(parseISO(visiblePoints[0].date)).toFixed(1)},${(H - padB).toFixed(1)} Z`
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

  // Pointer scrub across entire chart width
  function findNearestPoint(clientX: number): number | null {
    const svg = svgRef.current;
    if (!svg || visiblePoints.length === 0) return null;
    const rect = svg.getBoundingClientRect();
    const svgX = ((clientX - rect.left) / Math.max(1, rect.width)) * W;
    let bestIdx = visiblePoints[0].index;
    let bestDist = Infinity;
    for (const p of visiblePoints) {
      const dist = Math.abs(xOf(parseISO(p.date)) - svgX);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = p.index;
      }
    }
    return bestIdx;
  }

  const inspected = scrubIdx !== null ? points[scrubIdx] : anchor;
  const maxStepMag = Math.max(2, ...points.map((p) => Math.abs(p.step_kg)));
  const reversedPoints = useMemo(() => [...points].reverse(), [points]);
  const shownRows = showAllRows ? reversedPoints : reversedPoints.slice(0, 8);

  return (
    <div className="fl-page">
      {/* Iconic Hero */}
      <section className="fl-weight-hero">
        <div>
          <div className="fl-hero-eyebrow">Relative Progress · Since {fmtDate(summary.start_date)}</div>
          <div className="fl-hero-number">
            <span className="accent">{fmtDelta(summary.total_delta_kg)}</span>
          </div>
          <p className="fl-hero-caption">
            {summary.total_weeks} weeks · {summary.count} check-ins · peak low{" "}
            <strong style={{ color: "var(--ink)" }}>{fmtDelta(summary.peak_delta_kg)}</strong> ·{" "}
            updated {fmtDate(summary.latest_date)}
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
          <span className="fl-stat-sub">
            Latest step {fmtDelta(summary.latest_step_kg)}
          </span>
        </div>

        <div className="fl-stat-cell">
          <span className="fl-stat-label">Overall Net Pace</span>
          <span className="fl-stat-val">{fmtRate(summary.overall_rate_wk)}</span>
          <span className="fl-stat-sub">
            {summary.win_pct}% check-ins down · {summary.best_streak}-wk best streak
          </span>
        </div>

        <div className="fl-stat-cell">
          <span className="fl-stat-label">vs Avg Dieter</span>
          <span className="fl-stat-val" style={{ color: "var(--fl-blue)" }}>
            {summary.vs_avg_ratio.toFixed(1)}×
          </span>
          <span className="fl-stat-sub">
            {fmtDelta(summary.total_delta_kg)} vs {fmtDelta(summary.avg_dieter_end_delta_kg)} benchmark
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

      {/* Full-Width Interactive Scrubber Chart */}
      <section className="fl-chart-shell">
        <div className="fl-chart-readout">
          {inspected && (
            <div className="fl-readout-main">
              <span className="fl-readout-date">{fmtDate(inspected.date)}</span>
              <span
                className="fl-readout-delta"
                style={{ color: inspected.delta_kg <= 0 ? "var(--fl-good)" : "var(--fl-orange)" }}
              >
                {fmtDelta(inspected.delta_kg)}
              </span>
              <span className="fl-readout-step">
                Step{" "}
                <strong
                  style={{
                    color:
                      inspected.step_kg < 0
                        ? "var(--fl-good)"
                        : inspected.step_kg > 0
                          ? "var(--fl-orange)"
                          : "var(--muted)",
                  }}
                >
                  {fmtDelta(inspected.step_kg)}
                </strong>{" "}
                · Wk {inspected.wk.toFixed(1)}
              </span>
            </div>
          )}

          {isReplay && replaySummary ? (
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", fontSize: "0.78rem" }}>
              <span style={{ color: "var(--muted)" }}>
                Replay: projected{" "}
                <strong style={{ color: "var(--ink)" }}>{fmtDelta(replaySummary.projAtLatest)}</strong> vs actual{" "}
                <strong style={{ color: replaySummary.diff <= 0 ? "var(--fl-good)" : "var(--fl-orange)" }}>
                  {fmtDelta(replaySummary.actualLatest)}
                </strong>
              </span>
              <button
                type="button"
                className="fl-btn active"
                style={{ height: 26, padding: "0 9px", fontSize: "0.74rem" }}
                onClick={() => setSelectedIdx(null)}
              >
                Reset replay
              </button>
            </div>
          ) : (
            <span style={{ fontSize: "0.74rem", color: "var(--muted)" }}>
              Glide to inspect · Click to replay pace
            </span>
          )}
        </div>

        <svg
          ref={svgRef}
          className="fl-chart-svg"
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label="Relative weight change chart in kg from Day 0"
          onPointerMove={(e) => {
            const idx = findNearestPoint(e.clientX);
            if (idx !== null) setScrubIdx(idx);
          }}
          onPointerLeave={() => setScrubIdx(null)}
          onClick={(e) => {
            const idx = findNearestPoint(e.clientX);
            if (idx !== null) setSelectedIdx(idx === lastIdx ? null : idx);
          }}
        >
          <defs>
            <linearGradient id="mdhtWeightFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4ade80" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#4ade80" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Y Grid */}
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

          {/* X Months */}
          {xTicks.map((t) => {
            const x = xOf(t.ms);
            return (
              <text
                key={t.ms}
                x={x}
                y={H - 10}
                textAnchor="middle"
                fill="#737373"
                fontSize="11"
                fontFamily="var(--font-sans), sans-serif"
              >
                {t.label}
              </text>
            );
          })}

          {/* Soft gradient fill under actual progress */}
          {actualAreaPath && <path d={actualAreaPath} fill="url(#mdhtWeightFill)" />}

          {/* Forecast 80% uncertainty cloud & pace line */}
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

          {/* Avg dieter ghost curve */}
          {benchPath && (
            <path
              d={benchPath}
              fill="none"
              stroke="rgba(255,255,255,0.24)"
              strokeWidth="1.35"
              strokeDasharray="3 5"
            />
          )}

          {/* Main progress curve */}
          {actualLinePath && (
            <path
              d={actualLinePath}
              fill="none"
              stroke="#f5f5f5"
              strokeWidth="2.2"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          )}

          {/* Vertical scrub crosshair */}
          {inspected && (
            <g>
              <line
                x1={xOf(parseISO(inspected.date))}
                y1={padT}
                x2={xOf(parseISO(inspected.date))}
                y2={H - padB}
                stroke="rgba(255,255,255,0.2)"
                strokeDasharray="2 4"
              />
              <circle
                cx={xOf(parseISO(inspected.date))}
                cy={yOf(inspected.delta_kg)}
                r="8"
                fill="rgba(74, 222, 128, 0.18)"
              />
              <circle
                cx={xOf(parseISO(inspected.date))}
                cy={yOf(inspected.delta_kg)}
                r="4.5"
                fill={inspected.step_kg > 0 ? "#fb923c" : "#4ade80"}
                stroke="#000000"
                strokeWidth="1.8"
              />
            </g>
          )}

          {/* Subtle check-in points */}
          {visiblePoints.map((p) => {
            const cx = xOf(parseISO(p.date));
            const cy = yOf(p.delta_kg);
            if (inspected && p.index === inspected.index) return null;
            return (
              <circle
                key={p.date}
                cx={cx}
                cy={cy}
                r={p.index === lastIdx ? 4 : 2.3}
                fill={p.is_new_low ? "#4ade80" : p.step_kg > 0 ? "#fb923c" : "#f5f5f5"}
                opacity={p.index === lastIdx ? 1 : 0.72}
              />
            );
          })}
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
          <span>Y-axis: Δ kg from Day 0 (progress only)</span>
        </div>
      </section>

      {/* Compact Bar-Visualized Check-in History */}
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
                className={`fl-checkin-row ${p.index === activeIdx && isReplay ? "selected" : ""}`}
                onClick={() => setSelectedIdx(p.index === lastIdx ? null : p.index)}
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
                        opacity: isDown ? 0.75 : 0.65,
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
