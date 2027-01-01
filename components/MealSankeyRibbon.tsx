"use client";

import { useMemo, useState } from "react";
import type { DailyFoodLog, DailyMealItem } from "@/lib/daily-food-baseline";

interface Bucket {
  id: string;
  name: string;
  color: string;
  kcal: number;
  p: number;
}

function classifyMeal(item: DailyMealItem): "bf" | "ln" | "sn" | "dn" {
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

/**
 * Builds a closed, smoothly tapered cubic Bézier Sankey ribbon polygon whose
 * left edge spans [y0Top, y0Bot] at x0 and right edge spans [y1Top, y1Bot] at x1.
 */
function buildTaperedRibbonPath(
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

export function MealSankeyRibbon({
  logs,
  scopeLabel,
}: {
  logs: DailyFoodLog[];
  scopeLabel: string;
}) {
  const [hovered, setHovered] = useState<string | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);

  const focus = pinned ?? hovered;

  const { buckets, dayCount, avgKcal, avgP, proteinKcal, otherKcal, proteinPct } = useMemo(() => {
    const sums: Record<"bf" | "ln" | "sn" | "dn", { kcal: number; p: number }> = {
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

    const raw: Bucket[] = [
      { id: "bf", name: "Breakfast", color: "#60a5fa", kcal: Math.round(sums.bf.kcal / divisor), p: Math.round((sums.bf.p / divisor) * 10) / 10 },
      { id: "ln", name: "Lunch", color: "#4ade80", kcal: Math.round(sums.ln.kcal / divisor), p: Math.round((sums.ln.p / divisor) * 10) / 10 },
      { id: "sn", name: "Snacks & Drinks", color: "#fbbf24", kcal: Math.round(sums.sn.kcal / divisor), p: Math.round((sums.sn.p / divisor) * 10) / 10 },
      { id: "dn", name: "Dinner", color: "#c084fc", kcal: Math.round(sums.dn.kcal / divisor), p: Math.round((sums.dn.p / divisor) * 10) / 10 },
    ];

    const nonEmpty = raw.filter((b) => b.kcal > 0 || b.p > 0);
    const tk = nonEmpty.reduce((a, b) => a + b.kcal, 0);
    const tp = Math.round(nonEmpty.reduce((a, b) => a + b.p, 0));
    const pk = Math.min(tk, tp * 4);
    const ok = Math.max(0, tk - pk);
    const pct = tk > 0 ? Math.round((pk / tk) * 100) : 0;

    return {
      buckets: nonEmpty,
      dayCount: validLogs.length,
      avgKcal: tk,
      avgP: tp,
      proteinKcal: pk,
      otherKcal: ok,
      proteinPct: pct,
    };
  }, [logs]);

  if (buckets.length === 0 || avgKcal <= 0) {
    return null;
  }

  const isAvg = dayCount > 1;
  const unitSuffix = isAvg ? "/day" : "";

  const W = 560;
  const H = 228;
  const xLeft = 144;
  const leftBarW = 9;
  const xRight = 398;
  const rightBarW = 10;
  const padTop = 16;
  const padBottom = 20;
  const gap = 8;
  const availH = H - padTop - padBottom - gap * Math.max(0, buckets.length - 1);

  const rawLeftHeights = buckets.map((b) => Math.max(22, (b.kcal / avgKcal) * availH));
  const rawLeftSum = rawLeftHeights.reduce((a, h) => a + h, 0);
  const leftHeights = rawLeftHeights.map((h) => (h / rawLeftSum) * availH);

  const rightGap = 14;
  const rightTotalH = H - padTop - padBottom - rightGap;
  const rightProtH = Math.max(40, Math.min(rightTotalH - 44, (proteinKcal / avgKcal) * rightTotalH + 16));
  const rightOtherH = Math.max(40, rightTotalH - rightProtH);
  const rightProtTop = padTop;
  const rightOtherTop = rightProtTop + rightProtH + rightGap;

  // Normalize right slices against their exact unrounded sums so bottom slices never overflow the right bar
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

  const activeBucket = buckets.find((b) => b.id === focus) ?? null;
  const x0 = xLeft + leftBarW;
  const x1 = xRight;

  return (
    <section className="fl-sankey-shell" aria-label="Meals to Macros Flow">
      <div className="fl-sankey-head">
        <div>
          <h2 className="fl-section-title" style={{ margin: 0 }}>
            Meals → Macros Flow {isAvg ? "· Daily Avg" : ""}
          </h2>
          <span className="fl-sankey-sub">{scopeLabel}</span>
        </div>
        <div className="fl-sankey-head-action">
          {pinned ? (
            <button
              type="button"
              className="fl-btn subtle"
              style={{ height: 26, fontSize: "0.74rem" }}
              onClick={() => {
                setPinned(null);
                setHovered(null);
              }}
            >
              Show all
            </button>
          ) : (
            <span className="fl-sankey-hint">Hover or tap a meal label</span>
          )}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="fl-sankey-svg"
        role="img"
        aria-label="Sankey flow from meals to protein and carbs plus fat"
        onMouseLeave={() => setHovered(null)}
      >
        {buckets.map((b, idx) => {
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

          const dimmed = focus !== null && focus !== b.id;
          const isFocused = focus === b.id;

          return (
            <g
              key={b.id}
              opacity={dimmed ? 0.14 : 1}
              style={{ transition: "opacity 0.16s ease" }}
            >
              {/* Overlapping ribbons ignore pointer events so crossing curves never cause hover flicker */}
              {hasProt && (
                <path
                  d={buildTaperedRibbonPath(
                    x0,
                    srcProtTop,
                    srcProtBot,
                    x1,
                    dstPY + rightInsetP,
                    dstPY + hP - rightInsetP
                  )}
                  fill="#4ade80"
                  opacity="0.52"
                  style={{ pointerEvents: "none" }}
                />
              )}

              {hasOther && (
                <path
                  d={buildTaperedRibbonPath(
                    x0,
                    srcOtherTop,
                    srcOtherBot,
                    x1,
                    dstOY + rightInsetO,
                    dstOY + hO - rightInsetO
                  )}
                  fill={b.color}
                  opacity="0.28"
                  style={{ pointerEvents: "none" }}
                />
              )}

              <rect
                x={xLeft}
                y={srcY}
                width={leftBarW}
                height={hL}
                rx="3"
                fill={b.color}
                style={{ pointerEvents: "none" }}
              />
              <text
                x={xLeft - 12}
                y={srcY + hL / 2}
                dominantBaseline="central"
                textAnchor="end"
                fill={isFocused ? "#ffffff" : "#d4d4d8"}
                fontSize="12.5"
                fontWeight={500}
                fontFamily="var(--font-sans), sans-serif"
                style={{ pointerEvents: "none" }}
              >
                {b.name}
              </text>

              {/* Dedicated non-overlapping hit zone covering the meal label + bar */}
              <rect
                x={0}
                y={srcY - gap / 2}
                width={xLeft + leftBarW + 10}
                height={hL + gap}
                fill="transparent"
                style={{ cursor: "pointer" }}
                onMouseEnter={() => setHovered(b.id)}
                onClick={() => setPinned((prev) => (prev === b.id ? null : b.id))}
              />
            </g>
          );
        })}

        {/* Right Node: Protein */}
        <rect x={xRight} y={rightProtTop} width={rightBarW} height={rightProtH} rx="3.5" fill="#4ade80" />
        <text
          x={xRight + 20}
          y={rightProtTop + rightProtH / 2 - 3}
          fill="#4ade80"
          fontSize="13.5"
          fontWeight="700"
          fontFamily="var(--font-sans), sans-serif"
        >
          Protein
        </text>
        <text
          x={xRight + 20}
          y={rightProtTop + rightProtH / 2 + 15}
          fill="#a3a3a3"
          fontSize="12"
          fontFamily="var(--font-sans), sans-serif"
        >
          {avgP}g{unitSuffix} ({proteinPct}%)
        </text>

        {/* Right Node: Carbs & Fat */}
        <rect x={xRight} y={rightOtherTop} width={rightBarW} height={rightOtherH} rx="3.5" fill="#737373" />
        <text
          x={xRight + 20}
          y={rightOtherTop + rightOtherH / 2 - 3}
          fill="#f5f5f5"
          fontSize="13.5"
          fontWeight="650"
          fontFamily="var(--font-sans), sans-serif"
        >
          Carbs &amp; Fat
        </text>
        <text
          x={xRight + 20}
          y={rightOtherTop + rightOtherH / 2 + 15}
          fill="#a3a3a3"
          fontSize="12"
          fontFamily="var(--font-sans), sans-serif"
        >
          {otherKcal.toLocaleString()} kcal{unitSuffix}
        </text>
      </svg>

      {/* Always mounted with fixed single-line layout so hovering NEVER shifts page content */}
      <div className="fl-sankey-readout">
        {activeBucket ? (
          <>
            <strong>{activeBucket.name}</strong> ·{" "}
            <span style={{ color: "#4ade80", fontWeight: 600 }}>
              {Math.round(activeBucket.p)}g{unitSuffix} protein (
              {avgP > 0 ? Math.round((activeBucket.p / avgP) * 100) : 0}%)
            </span>{" "}
            · {activeBucket.kcal.toLocaleString()} kcal{unitSuffix} (
            {Math.round((activeBucket.kcal / avgKcal) * 100)}%)
          </>
        ) : (
          <>
            <strong>{isAvg ? `Daily avg (${dayCount}d)` : "Day total"}</strong> ·{" "}
            <span style={{ color: "#4ade80", fontWeight: 600 }}>
              {avgP}g{unitSuffix} protein ({proteinPct}%)
            </span>{" "}
            · {avgKcal.toLocaleString()} kcal{unitSuffix}
          </>
        )}
      </div>
    </section>
  );
}
