"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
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

function fmtDuration(days: number): string {
  if (days <= 0) return "0 days";
  const mos = days / 30.4375;
  if (mos < 2) return `${Math.round(days)} days`;
  if (mos >= 24) return `${(mos / 12).toFixed(1)} yrs`;
  return `${mos.toFixed(1)} mos`;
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
  wk: number;
  mid: number;
  opt: number;
  p10: number;
  p90: number;
}

/**
 * Purely shift-invariant pace projection (strictly in Δ kg from Day 0).
 * Uses only relative weekly pace + empirical variance — zero absolute weights or BMR/TDEE.
 */
function buildRelativeForecast(points: WeightProgressPoint[], anchorIdx: number): ForecastPoint[] {
  const anchor = points[anchorIdx];
  const anchorMs = parseISO(anchor.date);
  const startMs = parseISO(points[0].date);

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

  // Steady realistic pace (-0.65 kg/wk avg with gentle adaptation decay) & focused pace (-0.85 kg/wk)
  const elapsedWks = Math.max(1, anchor.wk);
  const empiricalRate = anchor.delta_kg / elapsedWks;
  const baseWeeklyLoss = Math.max(0.45, Math.min(0.85, Math.abs(empiricalRate) * 0.85));
  const focusedWeeklyLoss = Math.min(1.05, baseWeeklyLoss * 1.24);

  const out: ForecastPoint[] = [];
  for (let wkStep = 0; wkStep <= 26; wkStep += 2) {
    const ms = anchorMs + wkStep * 7 * DAY_MS;
    const wk = (ms - startMs) / (7 * DAY_MS);
    // Gentle diminishing returns over 6 months (shift-invariant)
    const decay = wkStep === 0 ? 0 : (1 - Math.exp(-wkStep / 42)) * 42;
    const mid = Math.round((anchor.delta_kg - baseWeeklyLoss * decay) * 10) / 10;
    const opt = Math.round((anchor.delta_kg - focusedWeeklyLoss * decay) * 10) / 10;
    const band = 1.28 * sigmaWk * Math.sqrt(wkStep) * 0.72;
    out.push({
      date: toISO(ms),
      ms,
      wk,
      mid,
      opt,
      p10: Math.round((mid - band) * 10) / 10,
      p90: Math.round((mid + band) * 10) / 10,
    });
  }
  return out;
}

export function WeightProgressClient({ summary }: { summary: WeightProgressSummary }) {
  const { points } = summary;
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [showForecast, setShowForecast] = useState(true);
  const [showBench, setShowBench] = useState(true);

  const lastIdx = Math.max(0, points.length - 1);
  const activeIdx = selectedIdx === null ? lastIdx : Math.min(selectedIdx, lastIdx);
  const isReplay = activeIdx !== lastIdx;
  const anchor = points[activeIdx];

  const forecast = useMemo(
    () => (points.length > 0 ? buildRelativeForecast(points, activeIdx) : []),
    [points, activeIdx]
  );

  // Missed weekly check-in markers (gaps >= 12 days)
  const missedMarkers = useMemo(() => {
    const out: { ms: number; delta: number }[] = [];
    for (let i = 1; i < points.length; i++) {
      const prevMs = parseISO(points[i - 1].date);
      const currMs = parseISO(points[i].date);
      const gapDays = (currMs - prevMs) / DAY_MS;
      if (gapDays >= 12) {
        const missedCount = Math.floor(gapDays / 7) - 1;
        for (let k = 1; k <= missedCount; k++) {
          const frac = (k * 7) / gapDays;
          out.push({
            ms: prevMs + k * 7 * DAY_MS,
            delta: points[i - 1].delta_kg + frac * (points[i].delta_kg - points[i - 1].delta_kg),
          });
        }
      }
    }
    return out;
  }, [points]);

  // SVG layout dimensions
  const W = 1040;
  const H = 420;
  const padL = 62;
  const padR = 24;
  const padT = 26;
  const padB = 42;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const startMs = points.length > 0 ? parseISO(points[0].date) : Date.now();
  const endActualMs = points.length > 0 ? parseISO(points[lastIdx].date) : startMs + DAY_MS;
  const endFcMs = showForecast && forecast.length > 0 ? forecast[forecast.length - 1].ms : endActualMs;
  const maxMs = Math.max(endActualMs, endFcMs) + 7 * DAY_MS;
  const minMs = startMs - 4 * DAY_MS;

  const allDeltas = [
    0,
    ...points.map((p) => p.delta_kg),
    ...(showForecast ? forecast.flatMap((f) => [f.p10, f.p90, f.opt]) : []),
  ];
  const minYRaw = Math.min(...allDeltas);
  const maxYRaw = Math.max(2, ...allDeltas);
  const minY = Math.floor(minYRaw / 10) * 10 - 2;
  const maxY = Math.ceil(maxYRaw / 5) * 5;

  const xOf = (ms: number) => padL + ((ms - minMs) / Math.max(1, maxMs - minMs)) * plotW;
  const yOf = (delta: number) => padT + ((maxY - delta) / Math.max(1, maxY - minY)) * plotH;

  // Y grid ticks every 10 kg (relative change from Day 0)
  const yTicks: number[] = [];
  for (let v = 0; v >= minY; v -= 10) yTicks.push(v);

  // X month ticks
  const xTicks: { ms: number; label: string }[] = [];
  {
    const d0 = new Date(startMs);
    let cur = Date.UTC(d0.getUTCFullYear(), d0.getUTCMonth(), 1);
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
      cur = Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth() + 2, 1);
    }
  }

  // Average dieter benchmark polyline (shift-invariant)
  const benchPath = (() => {
    if (!points.length) return "";
    const totalWks = (endActualMs - startMs) / (7 * DAY_MS);
    const segs: string[] = [];
    for (let w = 0; w <= totalWks; w += 1) {
      const ms = startMs + w * 7 * DAY_MS;
      const d = avgDieterAtWeek(w);
      segs.push(`${segs.length === 0 ? "M" : "L"}${xOf(ms).toFixed(1)},${yOf(d).toFixed(1)}`);
    }
    return segs.join(" ");
  })();

  const actualPath = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${xOf(parseISO(p.date)).toFixed(1)},${yOf(p.delta_kg).toFixed(1)}`)
    .join(" ");

  const fcMidPath = forecast
    .map((f, i) => `${i === 0 ? "M" : "L"}${xOf(f.ms).toFixed(1)},${yOf(f.mid).toFixed(1)}`)
    .join(" ");

  const fcOptPath = forecast
    .map((f, i) => `${i === 0 ? "M" : "L"}${xOf(f.ms).toFixed(1)},${yOf(f.opt).toFixed(1)}`)
    .join(" ");

  const fcBandPath =
    forecast.length > 1
      ? [
          ...forecast.map((f, i) => `${i === 0 ? "M" : "L"}${xOf(f.ms).toFixed(1)},${yOf(f.p10).toFixed(1)}`),
          ...[...forecast].reverse().map((f) => `L${xOf(f.ms).toFixed(1)},${yOf(f.p90).toFixed(1)}`),
          "Z",
        ].join(" ")
      : "";

  const hovered = hoverIdx !== null ? points[hoverIdx] : null;
  const elapsedAtAnchor = anchor ? Math.round((parseISO(anchor.date) - startMs) / DAY_MS) : 0;
  const rateAtAnchor = anchor && anchor.wk > 0 ? anchor.delta_kg / anchor.wk : 0;

  // Replay comparison against actual latest if replaying a past point
  const replaySummary = useMemo(() => {
    if (!isReplay || !anchor || forecast.length === 0) return null;
    const latest = points[lastIdx];
    const latestMs = parseISO(latest.date);
    // Interpolate projected mid delta at latestMs
    let projAtLatest = forecast[forecast.length - 1].mid;
    for (let i = 1; i < forecast.length; i++) {
      if (forecast[i].ms >= latestMs) {
        const span = Math.max(1, forecast[i].ms - forecast[i - 1].ms);
        const t = (latestMs - forecast[i - 1].ms) / span;
        projAtLatest = forecast[i - 1].mid + t * (forecast[i].mid - forecast[i - 1].mid);
        break;
      }
    }
    const diff = latest.delta_kg - projAtLatest;
    return {
      projAtLatest,
      actualLatest: latest.delta_kg,
      diff,
    };
  }, [isReplay, anchor, forecast, points, lastIdx]);

  return (
    <div className="fl-page">
      <div className="fl-topbar">
        <div className="fl-crumbs">
          <Link href="/">mdht.me</Link>
          <span className="sep">/</span>
          <span className="cur">Weight</span>
        </div>

        <div className="fl-nav-group">
          <button
            type="button"
            className={`fl-btn ${showForecast ? "active" : ""}`}
            onClick={() => setShowForecast((v) => !v)}
          >
            6-mo pace
          </button>
          <button
            type="button"
            className={`fl-btn ${showBench ? "active" : ""}`}
            onClick={() => setShowBench((v) => !v)}
          >
            Avg dieter
          </button>
          <Link className="fl-btn" href="/foods">Foods</Link>
          <Link className="fl-btn" href="/foods/latest">Latest 7d</Link>
          <CopyLinkButton path="/weight" label="Share" />
        </div>
      </div>

      <header className="fl-head">
        <div className="fl-title-row">
          <h1 className="fl-title">Weight Progress</h1>
          <span className="fl-tag green">Progress only · Relative Δ from Day 0</span>
        </div>
        <p className="fl-sub">
          Relative change since {fmtDate(summary.start_date)} ({summary.count} check-ins through{" "}
          {fmtDate(summary.latest_date)}). No absolute numbers — only cumulative progress, pace, and consistency.
          Click any check-in dot to replay the trend from that date.
        </p>
      </header>

      <section className="fl-callout">
        <div className="fl-metrics cols-3">
          <div className="fl-metric">
            <small>{isReplay ? "Selected Change" : "Total Change"}</small>
            <strong style={{ color: "var(--fl-good)" }}>
              {anchor ? fmtDelta(anchor.delta_kg) : "0.0 kg"}
            </strong>
            <span className="fl-m-sub">
              {isReplay
                ? `Anchor · ${fmtDate(anchor.date)}`
                : `Latest step ${fmtDelta(summary.latest_step_kg)} · ${fmtDate(summary.latest_date)}`}
            </span>
          </div>

          <div className="fl-metric">
            <small>Best Low (Peak Drop)</small>
            <strong style={{ color: "var(--fl-good)" }}>{fmtDelta(summary.peak_delta_kg)}</strong>
            <span className="fl-m-sub">Reached on {fmtDate(summary.peak_date)}</span>
          </div>

          <div className="fl-metric">
            <small>Recent Weekly Pace</small>
            <strong style={{ color: "var(--fl-good)" }}>{fmtRate(summary.recent_rate_wk)}</strong>
            <span className="fl-m-sub">Mean across weekly check-ins</span>
          </div>

          <div className="fl-metric">
            <small>Overall Net Pace</small>
            <strong>{fmtRate(isReplay ? rateAtAnchor : summary.overall_rate_wk)}</strong>
            <span className="fl-m-sub">
              Across {isReplay ? `${anchor.wk.toFixed(1)}` : summary.total_weeks} weeks
            </span>
          </div>

          <div className="fl-metric">
            <small>Time &amp; Consistency</small>
            <strong>{fmtDuration(isReplay ? elapsedAtAnchor : summary.elapsed_days)}</strong>
            <span className="fl-m-sub">
              {summary.count} check-ins · {summary.win_pct}% down · {summary.best_streak}-wk best streak
            </span>
          </div>

          <div className="fl-metric">
            <small>vs Avg Dieter</small>
            <strong style={{ color: "var(--fl-blue)" }}>{summary.vs_avg_ratio.toFixed(1)}×</strong>
            <span className="fl-m-sub">
              {fmtDelta(summary.total_delta_kg)} vs {fmtDelta(summary.avg_dieter_end_delta_kg)} benchmark
            </span>
          </div>
        </div>
      </section>

      {isReplay && anchor && replaySummary && (
        <div className="fl-replay-bar">
          <div>
            Replaying from <strong>{fmtDate(anchor.date)}</strong> ({fmtDelta(anchor.delta_kg)} from start):
            projected <strong>{fmtDelta(replaySummary.projAtLatest)}</strong> by{" "}
            {fmtDate(summary.latest_date)} vs actual{" "}
            <strong style={{ color: replaySummary.diff <= 0 ? "var(--fl-good)" : "var(--fl-orange)" }}>
              {fmtDelta(replaySummary.actualLatest)}
            </strong>{" "}
            ({replaySummary.diff <= 0 ? `${Math.abs(replaySummary.diff).toFixed(1)} kg ahead` : `${replaySummary.diff.toFixed(1)} kg behind`}).
          </div>
          <button type="button" className="fl-btn active" onClick={() => setSelectedIdx(null)}>
            Back to latest
          </button>
        </div>
      )}

      <section className="fl-chart-box">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Relative weight change progress chart in kg from Day 0">
          {/* Y grid lines & labels */}
          {yTicks.map((v) => {
            const y = yOf(v);
            return (
              <g key={v}>
                <line
                  x1={padL}
                  y1={y}
                  x2={W - padR}
                  y2={y}
                  stroke={v === 0 ? "rgba(255,255,255,0.2)" : "rgba(255,255,255,0.07)"}
                  strokeDasharray={v === 0 ? undefined : "3 5"}
                />
                <text
                  x={padL - 10}
                  y={y + 4}
                  textAnchor="end"
                  fill="#737373"
                  fontSize="11"
                  fontFamily="var(--font-sans), sans-serif"
                >
                  {v === 0 ? "0 kg" : `−${Math.abs(v)} kg`}
                </text>
              </g>
            );
          })}

          {/* X month labels */}
          {xTicks.map((t) => {
            const x = xOf(t.ms);
            return (
              <g key={t.ms}>
                <line x1={x} y1={padT} x2={x} y2={H - padB} stroke="rgba(255,255,255,0.04)" />
                <text
                  x={x}
                  y={H - 14}
                  textAnchor="middle"
                  fill="#737373"
                  fontSize="11"
                  fontFamily="var(--font-sans), sans-serif"
                >
                  {t.label}
                </text>
              </g>
            );
          })}

          {/* 80% uncertainty band */}
          {showForecast && fcBandPath && (
            <path d={fcBandPath} fill="rgba(74, 222, 128, 0.08)" />
          )}

          {/* Avg dieter benchmark */}
          {showBench && benchPath && (
            <path
              d={benchPath}
              fill="none"
              stroke="rgba(255,255,255,0.28)"
              strokeWidth="1.5"
              strokeDasharray="4 4"
            />
          )}

          {/* Forecast curves */}
          {showForecast && fcMidPath && (
            <path
              d={fcMidPath}
              fill="none"
              stroke="rgba(255,255,255,0.55)"
              strokeWidth="1.75"
              strokeDasharray="6 4"
            />
          )}
          {showForecast && fcOptPath && (
            <path
              d={fcOptPath}
              fill="none"
              stroke="#4ade80"
              strokeWidth="1.75"
              strokeDasharray="3 4"
              opacity="0.85"
            />
          )}

          {/* Actual progress polyline */}
          {actualPath && (
            <path d={actualPath} fill="none" stroke="#f5f5f5" strokeWidth="2.25" strokeLinejoin="round" />
          )}

          {/* Missed check-in hollow markers */}
          {missedMarkers.map((m, i) => (
            <circle
              key={i}
              cx={xOf(m.ms)}
              cy={yOf(m.delta)}
              r={2.5}
              fill="#000000"
              stroke="rgba(255,255,255,0.32)"
              strokeWidth="1.2"
            />
          ))}

          {/* Actual check-in dots */}
          {points.map((p) => {
            const cx = xOf(parseISO(p.date));
            const cy = yOf(p.delta_kg);
            const isSelected = p.index === activeIdx;
            const isHovered = p.index === hoverIdx;
            const fill = p.is_new_low ? "#4ade80" : p.step_kg > 0 ? "#fb923c" : "#f5f5f5";
            return (
              <g
                key={p.date}
                style={{ cursor: "pointer" }}
                onMouseEnter={() => setHoverIdx(p.index)}
                onMouseLeave={() => setHoverIdx(null)}
                onClick={() => setSelectedIdx(p.index === lastIdx ? null : p.index)}
              >
                <circle cx={cx} cy={cy} r={12} fill="transparent" />
                {isSelected && (
                  <circle cx={cx} cy={cy} r={8} fill="none" stroke="#f5f5f5" strokeWidth="1.5" opacity="0.65" />
                )}
                <circle
                  cx={cx}
                  cy={cy}
                  r={isHovered || isSelected ? 5 : 3.5}
                  fill={fill}
                  stroke="#000000"
                  strokeWidth="1.4"
                />
              </g>
            );
          })}

          {/* Legend */}
          <g transform={`translate(${padL + 10}, ${padT + 8})`} fontSize="11" fill="#a3a3a3">
            <circle cx="0" cy="0" r="3.5" fill="#4ade80" />
            <text x="9" y="4">New low</text>
            <circle cx="76" cy="0" r="3.5" fill="#fb923c" />
            <text x="85" y="4">Rebound</text>
            {showBench && (
              <>
                <line x1="154" y1="0" x2="174" y2="0" stroke="rgba(255,255,255,0.35)" strokeDasharray="4 4" strokeWidth="1.5" />
                <text x="180" y="4">Avg dieter</text>
              </>
            )}
            {showForecast && (
              <>
                <line x1="254" y1="0" x2="274" y2="0" stroke="#4ade80" strokeDasharray="3 4" strokeWidth="1.75" />
                <text x="280" y="4">6-mo pace</text>
              </>
            )}
          </g>
        </svg>

        {hovered && (
          <div className="fl-tooltip">
            <div className="fl-tt-title">
              <span>{fmtDate(hovered.date)}</span>
              <span style={{ color: "var(--muted)" }}>Wk {hovered.wk.toFixed(1)}</span>
            </div>
            <div className="fl-tt-row">
              <span>Change from Day 0</span>
              <strong style={{ color: hovered.delta_kg <= 0 ? "var(--fl-good)" : "var(--fl-orange)" }}>
                {fmtDelta(hovered.delta_kg)}
              </strong>
            </div>
            <div className="fl-tt-row">
              <span>vs Previous check-in</span>
              <strong style={{ color: hovered.step_kg <= 0 ? "var(--fl-good)" : "var(--fl-orange)" }}>
                {fmtDelta(hovered.step_kg)}
              </strong>
            </div>
            <div className="fl-tt-row">
              <span>Avg dieter at wk {hovered.wk.toFixed(0)}</span>
              <strong>{fmtDelta(avgDieterAtWeek(hovered.wk))}</strong>
            </div>
          </div>
        )}
      </section>

      <section>
        <div className="fl-section-head">
          <h2 className="fl-section-title">Recent Check-ins (Relative Progress)</h2>
          <span className="fl-tag gray">{points.length} total</span>
        </div>
        <div className="fl-table-wrap">
          <table className="fl-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Week</th>
                <th className="num">Step Δ</th>
                <th className="num">Total Δ (from Day 0)</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {[...points].reverse().slice(0, 14).map((p) => (
                <tr
                  key={p.date}
                  style={{ cursor: "pointer" }}
                  onClick={() => setSelectedIdx(p.index === lastIdx ? null : p.index)}
                >
                  <td>{fmtDate(p.date)}</td>
                  <td style={{ color: "var(--muted)" }}>Wk {p.wk.toFixed(1)}</td>
                  <td
                    className="num"
                    style={{
                      color:
                        p.step_kg < 0
                          ? "var(--fl-good)"
                          : p.step_kg > 0
                            ? "var(--fl-orange)"
                            : "var(--muted)",
                      fontWeight: 600,
                    }}
                  >
                    {fmtDelta(p.step_kg)}
                  </td>
                  <td className="num" style={{ fontWeight: 600 }}>
                    {fmtDelta(p.delta_kg)}
                  </td>
                  <td>
                    {p.is_new_low ? (
                      <span className="fl-tag green">New low</span>
                    ) : p.step_kg < 0 ? (
                      <span className="fl-tag blue">Down</span>
                    ) : p.step_kg === 0 ? (
                      <span className="fl-tag gray">Flat</span>
                    ) : (
                      <span className="fl-tag orange">Up</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
