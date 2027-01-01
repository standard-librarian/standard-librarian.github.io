/**
 * Pure domain module for Meals -> Macros Sankey classification, daily averaging,
 * and clamped tapered cubic Bézier geometry (APOSD: zero React, 100% unit-testable).
 */

import type { DailyFoodLog, DailyMealItem } from "@/lib/daily-food-baseline";

export type MealBucketId = "bf" | "ln" | "sn" | "dn";

export interface MealBucket {
  id: MealBucketId;
  name: string;
  color: string;
  kcal: number;
  p: number;
}

export interface AggregatedMealFlow {
  buckets: MealBucket[];
  dayCount: number;
  avgKcal: number;
  avgP: number;
  proteinKcal: number;
  otherKcal: number;
  proteinPct: number;
}

export interface SankeyNodeGeometry {
  bucket: MealBucket;
  srcY: number;
  hL: number;
  protPath: string | null;
  otherPath: string | null;
  hitY: number;
  hitH: number;
}

export interface SankeyLayout {
  W: number;
  H: number;
  xLeft: number;
  leftBarW: number;
  xRight: number;
  rightBarW: number;
  rightProtTop: number;
  rightProtH: number;
  rightOtherTop: number;
  rightOtherH: number;
  nodes: SankeyNodeGeometry[];
}

export function classifyMeal(item: DailyMealItem): MealBucketId {
  const hint = `${item.time} ${item.note ?? ""} ${item.title}`.toLowerCase();
  if (hint.includes("dinner") || hint.includes("عشاء") || hint.includes("عشا")) return "dn";
  if (
    hint.includes("lunch") ||
    hint.includes("غداء") ||
    hint.includes("غدا") ||
    hint.includes("shish") ||
    hint.includes("tandoori") ||
    hint.includes("bokolai") ||
    hint.includes("tuna") ||
    hint.includes("فراخ") ||
    hint.includes("دجاج") ||
    hint.includes("لحم")
  ) {
    return "ln";
  }
  if (
    hint.includes("breakfast") ||
    hint.includes("فطار") ||
    hint.includes("إفطار") ||
    hint.includes("toast") ||
    hint.includes("توست") ||
    hint.includes("omelet") ||
    hint.includes("eggs") ||
    hint.includes("بيض") ||
    hint.includes("فول")
  ) {
    return "bf";
  }
  if (
    hint.includes("snack") ||
    hint.includes("drink") ||
    hint.includes("cafe") ||
    hint.includes("latte") ||
    hint.includes("tea") ||
    hint.includes("شاي") ||
    hint.includes("قهوة") ||
    hint.includes("نسكافيه") ||
    hint.includes("noon") ||
    hint.includes("evening") ||
    hint.includes("morning") ||
    hint.includes("dawn") ||
    hint.includes("فجر") ||
    hint.includes("popcorn") ||
    hint.includes("bar")
  ) {
    return "sn";
  }
  return "ln";
}

export function aggregateMealFlow(logs: DailyFoodLog[]): AggregatedMealFlow {
  const sums: Record<MealBucketId, { kcal: number; p: number }> = {
    bf: { kcal: 0, p: 0 },
    ln: { kcal: 0, p: 0 },
    sn: { kcal: 0, p: 0 },
    dn: { kcal: 0, p: 0 },
  };

  const validLogs = logs.filter((l) => l.items.length > 0);
  const divisor = Math.max(1, validLogs.length);

  for (const log of validLogs) {
    for (const item of log.items) {
      if (item.calories <= 0 && item.protein_g <= 0) continue;
      const k = classifyMeal(item);
      sums[k].kcal += item.calories;
      sums[k].p += item.protein_g;
    }
  }

  const raw: MealBucket[] = [
    { id: "bf", name: "Breakfast", color: "#60a5fa", kcal: Math.round(sums.bf.kcal / divisor), p: Math.round((sums.bf.p / divisor) * 10) / 10 },
    { id: "ln", name: "Lunch", color: "#4ade80", kcal: Math.round(sums.ln.kcal / divisor), p: Math.round((sums.ln.p / divisor) * 10) / 10 },
    { id: "sn", name: "Snacks & Drinks", color: "#fbbf24", kcal: Math.round(sums.sn.kcal / divisor), p: Math.round((sums.sn.p / divisor) * 10) / 10 },
    { id: "dn", name: "Dinner", color: "#c084fc", kcal: Math.round(sums.dn.kcal / divisor), p: Math.round((sums.dn.p / divisor) * 10) / 10 },
  ];

  const buckets = raw.filter((b) => b.kcal > 0 || b.p > 0);
  const avgKcal = buckets.reduce((a, b) => a + b.kcal, 0);
  const avgP = Math.round(buckets.reduce((a, b) => a + b.p, 0));
  const proteinKcal = Math.min(avgKcal, avgP * 4);
  const otherKcal = Math.max(0, avgKcal - proteinKcal);
  const proteinPct = avgKcal > 0 ? Math.round((proteinKcal / avgKcal) * 100) : 0;

  return {
    buckets,
    dayCount: validLogs.length,
    avgKcal,
    avgP,
    proteinKcal,
    otherKcal,
    proteinPct,
  };
}

export function buildTaperedRibbonPath(
  x0: number,
  y0Top: number,
  y0Bot: number,
  x1: number,
  y1Top: number,
  y1Bot: number
): string {
  const cx = (x0 + x1) / 2;
  return [
    `M ${x0.toFixed(1)},${y0Top.toFixed(1)}`,
    `C ${cx.toFixed(1)},${y0Top.toFixed(1)} ${cx.toFixed(1)},${y1Top.toFixed(1)} ${x1.toFixed(1)},${y1Top.toFixed(1)}`,
    `L ${x1.toFixed(1)},${y1Bot.toFixed(1)}`,
    `C ${cx.toFixed(1)},${y1Bot.toFixed(1)} ${cx.toFixed(1)},${y0Bot.toFixed(1)} ${x0.toFixed(1)},${y0Bot.toFixed(1)}`,
    "Z",
  ].join(" ");
}

export function computeSankeyLayout(flow: AggregatedMealFlow): SankeyLayout {
  const W = 560;
  const H = 228;
  const xLeft = 144;
  const leftBarW = 9;
  const xRight = 398;
  const rightBarW = 10;
  const padTop = 16;
  const padBottom = 20;
  const gap = 8;

  const { buckets, avgKcal, proteinKcal } = flow;
  const availH = H - padTop - padBottom - gap * Math.max(0, buckets.length - 1);

  const rawLeftHeights = buckets.map((b) => Math.max(22, (b.kcal / Math.max(1, avgKcal)) * availH));
  const rawLeftSum = rawLeftHeights.reduce((a, h) => a + h, 0) || 1;
  const leftHeights = rawLeftHeights.map((h) => (h / rawLeftSum) * availH);

  const rightGap = 14;
  const rightTotalH = H - padTop - padBottom - rightGap;
  const rightProtH = Math.max(
    40,
    Math.min(rightTotalH - 44, (proteinKcal / Math.max(1, avgKcal)) * rightTotalH + 16)
  );
  const rightOtherH = Math.max(40, rightTotalH - rightProtH);
  const rightProtTop = padTop;
  const rightOtherTop = rightProtTop + rightProtH + rightGap;

  const exactProtSum = buckets.reduce((a, b) => a + Math.max(0, b.p), 0);
  const bucketOtherVals = buckets.map((b) => Math.max(0, b.kcal - Math.min(b.kcal, b.p * 4)));
  const exactOtherSum = bucketOtherVals.reduce((a, v) => a + v, 0);

  const rawProtSlices = buckets.map((b) =>
    b.p > 0 && exactProtSum > 0 ? (b.p / exactProtSum) * rightProtH : 0
  );
  const rawOtherSlices = bucketOtherVals.map((v) =>
    v > 0 && exactOtherSum > 0 ? (v / exactOtherSum) * rightOtherH : 0
  );

  let yL = padTop;
  let yRP = rightProtTop;
  let yRO = rightOtherTop;

  const x0 = xLeft + leftBarW;
  const x1 = xRight;

  const nodes: SankeyNodeGeometry[] = buckets.map((b, idx) => {
    const hL = leftHeights[idx];
    const bProtKcal = Math.min(b.kcal, b.p * 4);
    const bOtherKcal = bucketOtherVals[idx];

    const hP = rawProtSlices[idx];
    const hO = rawOtherSlices[idx];

    const srcY = yL;
    const dstPY = yRP;
    const dstOY = yRO;

    yL += hL + gap;
    yRP += hP;
    yRO += hO;

    const inset = Math.min(2, hL * 0.12);
    const innerTop = srcY + inset;
    const innerBot = srcY + hL - inset;
    const innerH = Math.max(2, innerBot - innerTop);

    const hasProt = b.p > 0 && hP > 0;
    const hasOther = bOtherKcal > 0 && hO > 0;
    const splitGap = hasProt && hasOther ? Math.min(2, innerH * 0.1) : 0;

    const protRatio =
      hasProt && hasOther
        ? Math.max(0.12, Math.min(0.88, bProtKcal / Math.max(1, b.kcal)))
        : hasProt
          ? 1
          : 0;

    const srcProtH = (innerH - splitGap) * protRatio;
    const srcProtTop = innerTop;
    const srcProtBot = srcProtTop + srcProtH;

    const srcOtherTop = hasProt ? srcProtBot + splitGap : innerTop;
    const srcOtherBot = innerBot;

    const rightInsetP = Math.min(1.5, hP * 0.12);
    const rightInsetO = Math.min(1.5, hO * 0.12);

    return {
      bucket: b,
      srcY,
      hL,
      protPath: hasProt
        ? buildTaperedRibbonPath(
            x0,
            srcProtTop,
            srcProtBot,
            x1,
            dstPY + rightInsetP,
            dstPY + hP - rightInsetP
          )
        : null,
      otherPath: hasOther
        ? buildTaperedRibbonPath(
            x0,
            srcOtherTop,
            srcOtherBot,
            x1,
            dstOY + rightInsetO,
            dstOY + hO - rightInsetO
          )
        : null,
      hitY: srcY - gap / 2,
      hitH: hL + gap,
    };
  });

  return {
    W,
    H,
    xLeft,
    leftBarW,
    xRight,
    rightBarW,
    rightProtTop,
    rightProtH,
    rightOtherTop,
    rightOtherH,
    nodes,
  };
}
