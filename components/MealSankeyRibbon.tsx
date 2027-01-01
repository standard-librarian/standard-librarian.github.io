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
  if (hint.includes("dinner")) return "dn";
  if (hint.includes("lunch") || hint.includes("shish") || hint.includes("tandoori") || hint.includes("bokolai") || hint.includes("tuna")) {
    return "ln";
  }
  if (hint.includes("breakfast") || hint.includes("toast") || hint.includes("omelet") || hint.includes("eggs")) {
    return "bf";
  }
  if (
    hint.includes("snack") ||
    hint.includes("drink") ||
    hint.includes("cafe") ||
    hint.includes("latte") ||
    hint.includes("tea") ||
    hint.includes("noon") ||
    hint.includes("evening") ||
    hint.includes("morning") ||
    hint.includes("dawn") ||
    hint.includes("popcorn") ||
    hint.includes("bar")
  ) {
    return "sn";
  }
  return "ln";
}

export function MealSankeyRibbon({
  logs,
  scopeLabel,
}: {
  logs: DailyFoodLog[];
  scopeLabel: string;
}) {
  const [focus, setFocus] = useState<string | null>(null);

  const { buckets, totalKcal, totalP, proteinKcal, otherKcal, proteinPct } = useMemo(() => {
    const sums: Record<"bf" | "ln" | "sn" | "dn", { kcal: number; p: number }> = {
      bf: { kcal: 0, p: 0 },
      ln: { kcal: 0, p: 0 },
      sn: { kcal: 0, p: 0 },
      dn: { kcal: 0, p: 0 },
    };

    for (const log of logs) {
      for (const item of log.items) {
        if (item.calories <= 0 && item.protein_g <= 0) continue;
        const k = classifyMeal(item);
        sums[k].kcal += item.calories;
        sums[k].p += item.protein_g;
      }
    }

    const raw: Bucket[] = [
      { id: "bf", name: "Breakfast", color: "#60a5fa", ...sums.bf },
      { id: "ln", name: "Lunch", color: "#4ade80", ...sums.ln },
      { id: "sn", name: "Snacks & Drinks", color: "#fbbf24", ...sums.sn },
      { id: "dn", name: "Dinner", color: "#c084fc", ...sums.dn },
    ];

    const nonEmpty = raw.filter((b) => b.kcal > 0 || b.p > 0);
    const tk = nonEmpty.reduce((a, b) => a + b.kcal, 0);
    const tp = Math.round(nonEmpty.reduce((a, b) => a + b.p, 0));
    const pk = Math.min(tk, tp * 4);
    const ok = Math.max(0, tk - pk);
    const pct = tk > 0 ? Math.round((pk / tk) * 100) : 0;

    return {
      buckets: nonEmpty,
      totalKcal: tk,
      totalP: tp,
      proteinKcal: pk,
      otherKcal: ok,
      proteinPct: pct,
    };
  }, [logs]);

  if (buckets.length === 0 || totalKcal <= 0) {
    return null;
  }

  const W = 540;
  const H = 212;
  const xLeft = 132;
  const xRight = 382;
  const gap = 8;
  const availH = H - 28 - gap * Math.max(0, buckets.length - 1);

  const rightTotalH = H - 36;
  const rightProtH = Math.max(36, Math.min(rightTotalH - 42, (proteinKcal / totalKcal) * rightTotalH + 24));
  const rightOtherH = Math.max(36, rightTotalH - rightProtH - 12);
  const rightProtTop = 14;
  const rightOtherTop = rightProtTop + rightProtH + 12;

  let yL = 14;
  let yRP = rightProtTop;
  let yRO = rightOtherTop;

  const activeBucket = buckets.find((b) => b.id === focus) ?? null;

  return (
    <section className="fl-sankey-shell" aria-label="Meals to Macros Flow">
      <div className="fl-sankey-head">
        <div>
          <h2 className="fl-section-title" style={{ margin: 0 }}>
            Meals → Macros Flow
          </h2>
          <span className="fl-sankey-sub">{scopeLabel}</span>
        </div>
        {activeBucket ? (
          <button
            type="button"
            className="fl-btn subtle"
            style={{ height: 26, fontSize: "0.74rem" }}
            onClick={() => setFocus(null)}
          >
            Show all
          </button>
        ) : (
          <span className="fl-sankey-hint">Tap a meal to isolate</span>
        )}
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="fl-sankey-svg" role="img" aria-label="Sankey flow from meals to protein and carbs plus fat">
        {buckets.map((b) => {
          const hL = Math.max(18, (b.kcal / totalKcal) * availH);
          const bProtKcal = Math.min(b.kcal, b.p * 4);
          const bOtherKcal = Math.max(0, b.kcal - bProtKcal);

          const hP = totalP > 0 ? Math.max(4, (b.p / totalP) * (rightProtH - 4)) : 4;
          const hO = otherKcal > 0 ? Math.max(4, (bOtherKcal / otherKcal) * (rightOtherH - 4)) : 4;

          const srcY = yL;
          const dstPY = yRP;
          const dstOY = yRO;

          yL += hL + gap;
          yRP += hP;
          yRO += hO;

          const protPortionH = b.kcal > 0 ? Math.max(3, (bProtKcal / b.kcal) * hL) : hL * 0.5;
          const otherPortionH = Math.max(3, hL - protPortionH);

          const syP = srcY + protPortionH / 2;
          const syO = srcY + hL - otherPortionH / 2;
          const dyP = dstPY + hP / 2;
          const dyO = dstOY + hO / 2;

          const dimmed = focus !== null && focus !== b.id;

          return (
            <g
              key={b.id}
              opacity={dimmed ? 0.14 : 1}
              style={{ cursor: "pointer", transition: "opacity 0.2s ease" }}
              onMouseEnter={() => setFocus(b.id)}
              onMouseLeave={() => setFocus(null)}
              onClick={() => setFocus(focus === b.id ? null : b.id)}
            >
              <rect x={xLeft} y={srcY} width="9" height={hL} rx="3" fill={b.color} />
              <text
                x={xLeft - 12}
                y={srcY + hL / 2 + 4}
                textAnchor="end"
                fill="#e5e5e5"
                fontSize="12.5"
                fontWeight={focus === b.id ? 650 : 500}
                fontFamily="var(--font-sans), sans-serif"
              >
                {b.name}
              </text>

              {/* Ribbon to Protein */}
              {b.p > 0 && (
                <path
                  d={`M ${xLeft + 9},${syP.toFixed(1)} C ${(xLeft + 115).toFixed(1)},${syP.toFixed(1)} ${(xRight - 115).toFixed(1)},${dyP.toFixed(1)} ${xRight},${dyP.toFixed(1)}`}
                  fill="none"
                  stroke="#4ade80"
                  strokeWidth={Math.max(3, hP * 0.82)}
                  opacity="0.58"
                />
              )}

              {/* Ribbon to Carbs & Fat */}
              {bOtherKcal > 0 && (
                <path
                  d={`M ${xLeft + 9},${syO.toFixed(1)} C ${(xLeft + 115).toFixed(1)},${syO.toFixed(1)} ${(xRight - 115).toFixed(1)},${dyO.toFixed(1)} ${xRight},${dyO.toFixed(1)}`}
                  fill="none"
                  stroke={b.color}
                  strokeWidth={Math.max(3, hO * 0.72)}
                  opacity="0.28"
                />
              )}
            </g>
          );
        })}

        {/* Right Node: Protein */}
        <rect x={xRight} y={rightProtTop} width="10" height={rightProtH} rx="3.5" fill="#4ade80" />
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
          {totalP}g ({proteinPct}%)
        </text>

        {/* Right Node: Carbs & Fat */}
        <rect x={xRight} y={rightOtherTop} width="10" height={rightOtherH} rx="3.5" fill="#737373" />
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
          {otherKcal.toLocaleString()} kcal
        </text>
      </svg>

      {activeBucket && (
        <div className="fl-sankey-readout">
          <strong>{activeBucket.name}</strong> ·{" "}
          <span style={{ color: "#4ade80", fontWeight: 600 }}>
            {Math.round(activeBucket.p)}g protein ({totalP > 0 ? Math.round((activeBucket.p / totalP) * 100) : 0}% of total)
          </span>{" "}
          · {activeBucket.kcal.toLocaleString()} kcal ({Math.round((activeBucket.kcal / totalKcal) * 100)}% of kcal)
        </div>
      )}
    </section>
  );
}
