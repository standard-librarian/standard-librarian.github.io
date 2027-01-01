import { unstable_cache } from "next/cache";
import { ensureWeightsSchema, getDb } from "@/lib/db";
import { BASELINE_WEIGHTS, type WeightEntry } from "@/lib/weights-baseline";

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86_400_000;

export interface WeightProgressPoint {
  index: number;
  date: string;
  wk: number;
  delta_kg: number; // Strictly relative to Day 0 (start = 0.0)
  step_kg: number; // Change vs previous check-in
  is_new_low: boolean;
}

export interface WeightProgressSummary {
  start_date: string;
  latest_date: string;
  count: number;
  elapsed_days: number;
  total_weeks: number;
  total_delta_kg: number;
  latest_step_kg: number;
  peak_delta_kg: number;
  peak_date: string;
  recent_rate_wk: number;
  overall_rate_wk: number;
  best_streak: number;
  win_pct: number;
  avg_dieter_end_delta_kg: number;
  vs_avg_ratio: number;
  points: WeightProgressPoint[];
}

function parseIsoUtc(iso: string): number {
  const [y, m, d] = iso.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * Purely elapsed-time shift-invariant benchmark curve (average behavioral dieter delta from Day 0).
 * Does not depend on absolute weight in any way.
 */
export function avgDieterDeltaAtWeek(wk: number): number {
  if (wk <= 0) return 0;
  // Classic behavioral weight-loss curve: peaks around -10.2 kg near week 24, then partially regains
  const loss = -10.2 * (1 - Math.exp(-wk / 10.5));
  const regain = wk > 20 ? 0.115 * (wk - 20) : 0;
  return round2(Math.min(0, loss + regain));
}

async function loadMergedWeightsUncached(): Promise<WeightEntry[]> {
  const byDate = new Map<string, WeightEntry>();
  for (const row of BASELINE_WEIGHTS) {
    byDate.set(row.date, { ...row });
  }

  if (process.env.TURSO_DATABASE_URL) {
    try {
      await ensureWeightsSchema();
      const res = await getDb().execute(
        "SELECT date, weight_kg, source, notes FROM weights ORDER BY date ASC"
      );
      for (const r of res.rows) {
        const date = String(r.date);
        const weight_kg = round1(Number(r.weight_kg));
        if (ISO_DATE_RE.test(date) && Number.isFinite(weight_kg)) {
          byDate.set(date, {
            date,
            weight_kg,
            source: String(r.source || "curl"),
            notes: String(r.notes || ""),
          });
        }
      }
    } catch (err) {
      console.error("[weights] Turso read failed; serving baseline:", err);
    }
  }

  return Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
}

const loadMergedWeightsCached = unstable_cache(
  loadMergedWeightsUncached,
  ["weights-merged"],
  { revalidate: 300, tags: ["weights"] }
);

export async function loadMergedWeights(opts?: { fresh?: boolean }): Promise<WeightEntry[]> {
  if (opts?.fresh || process.env.VITEST) {
    return loadMergedWeightsUncached();
  }
  return loadMergedWeightsCached();
}

/**
 * Builds a strictly shift-invariant progress payload.
 * Every returned field is invariant under w_i -> w_i + C, so absolute weight cannot be derived.
 */
export function buildPublicWeightProgress(entries: WeightEntry[]): WeightProgressSummary {
  if (entries.length === 0) {
    return {
      start_date: "",
      latest_date: "",
      count: 0,
      elapsed_days: 0,
      total_weeks: 0,
      total_delta_kg: 0,
      latest_step_kg: 0,
      peak_delta_kg: 0,
      peak_date: "",
      recent_rate_wk: 0,
      overall_rate_wk: 0,
      best_streak: 0,
      win_pct: 0,
      avg_dieter_end_delta_kg: 0,
      vs_avg_ratio: 0,
      points: [],
    };
  }

  const start = entries[0];
  const startMs = parseIsoUtc(start.date);
  let bestDelta = 0;
  let peakDate = start.date;
  let streak = 0;
  let bestStreak = 0;
  let wins = 0;

  const points: WeightProgressPoint[] = entries.map((e, idx) => {
    const ms = parseIsoUtc(e.date);
    const wk = Math.round(((ms - startMs) / (7 * DAY_MS)) * 1000) / 1000;
    const delta = round1(e.weight_kg - start.weight_kg);
    const step = idx === 0 ? 0 : round1(e.weight_kg - entries[idx - 1].weight_kg);
    const isNewLow = idx === 0 || delta < bestDelta;
    if (delta < bestDelta) {
      bestDelta = delta;
      peakDate = e.date;
    }
    if (idx > 0) {
      if (step < 0) {
        wins += 1;
        streak += 1;
        if (streak > bestStreak) bestStreak = streak;
      } else {
        streak = 0;
      }
    }
    return {
      index: idx,
      date: e.date,
      wk,
      delta_kg: delta,
      step_kg: step,
      is_new_low: isNewLow,
    };
  });

  const latest = points[points.length - 1];
  const elapsedDays = Math.max(0, Math.round((parseIsoUtc(latest.date) - startMs) / DAY_MS));
  const totalWeeks = round1(elapsedDays / 7);
  const overallRateWk = totalWeeks > 0 ? round2(latest.delta_kg / totalWeeks) : 0;

  // Recent pace: mean rate across weekly (<= 8 day) check-in intervals
  const weeklyRates: number[] = [];
  for (let i = 1; i < points.length; i++) {
    const gapDays = (parseIsoUtc(points[i].date) - parseIsoUtc(points[i - 1].date)) / DAY_MS;
    if (gapDays > 0 && gapDays <= 8) {
      weeklyRates.push(points[i].step_kg / (gapDays / 7));
    }
  }
  const recentRateWk =
    weeklyRates.length > 0
      ? round2(weeklyRates.reduce((a, b) => a + b, 0) / weeklyRates.length)
      : overallRateWk;

  const avgEnd = avgDieterDeltaAtWeek(totalWeeks);
  const vsAvgRatio = avgEnd < 0 ? round1(Math.abs(latest.delta_kg / avgEnd)) : 0;
  const winPct = points.length > 1 ? Math.round((wins / (points.length - 1)) * 100) : 0;

  return {
    start_date: start.date,
    latest_date: latest.date,
    count: points.length,
    elapsed_days: elapsedDays,
    total_weeks: totalWeeks,
    total_delta_kg: latest.delta_kg,
    latest_step_kg: latest.step_kg,
    peak_delta_kg: bestDelta,
    peak_date: peakDate,
    recent_rate_wk: recentRateWk,
    overall_rate_wk: overallRateWk,
    best_streak: bestStreak,
    win_pct: winPct,
    avg_dieter_end_delta_kg: round1(avgEnd),
    vs_avg_ratio: vsAvgRatio,
    points,
  };
}
