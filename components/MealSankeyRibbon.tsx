"use client";

import { useMemo, useState } from "react";
import type { DailyFoodLog } from "@/lib/daily-food-baseline";
import { aggregateMealFlow, computeSankeyLayout } from "@/lib/domain/sankey";

export function MealSankeyRibbon({
  logs,
  scopeLabel,
}: {
  logs: DailyFoodLog[];
  scopeLabel: string;
}) {
  const [hovered, setHovered] = useState<string | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);

  const flow = useMemo(() => aggregateMealFlow(logs), [logs]);
  const layout = useMemo(() => computeSankeyLayout(flow), [flow]);

  if (flow.buckets.length === 0 || flow.avgKcal <= 0) {
    return null;
  }

  const focus = pinned ?? hovered;
  const activeBucket = flow.buckets.find((b) => b.id === focus) ?? null;
  const isAvg = flow.dayCount > 1;
  const unit = isAvg ? "/day" : "";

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
        viewBox={`0 0 ${layout.W} ${layout.H}`}
        className="fl-sankey-svg"
        role="img"
        aria-label="Sankey flow from meals to protein and carbs plus fat"
        onMouseLeave={() => setHovered(null)}
      >
        {layout.nodes.map((node) => {
          const { bucket: b } = node;
          const dimmed = focus !== null && focus !== b.id;
          const isFocused = focus === b.id;

          return (
            <g
              key={b.id}
              opacity={dimmed ? 0.14 : 1}
              style={{ transition: "opacity 0.16s ease" }}
            >
              {node.protPath && (
                <path
                  d={node.protPath}
                  fill="#4ade80"
                  opacity="0.52"
                  style={{ pointerEvents: "none" }}
                />
              )}
              {node.otherPath && (
                <path
                  d={node.otherPath}
                  fill={b.color}
                  opacity="0.28"
                  style={{ pointerEvents: "none" }}
                />
              )}
              <rect
                x={layout.xLeft}
                y={node.srcY}
                width={layout.leftBarW}
                height={node.hL}
                rx="3"
                fill={b.color}
                style={{ pointerEvents: "none" }}
              />
              <text
                x={layout.xLeft - 12}
                y={node.srcY + node.hL / 2}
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
              <rect
                x={0}
                y={node.hitY}
                width={layout.xLeft + layout.leftBarW + 10}
                height={node.hitH}
                fill="transparent"
                style={{ cursor: "pointer" }}
                onMouseEnter={() => setHovered(b.id)}
                onClick={() => setPinned((prev) => (prev === b.id ? null : b.id))}
              />
            </g>
          );
        })}

        <rect
          x={layout.xRight}
          y={layout.rightProtTop}
          width={layout.rightBarW}
          height={layout.rightProtH}
          rx="3.5"
          fill="#4ade80"
        />
        <text
          x={layout.xRight + 20}
          y={layout.rightProtTop + layout.rightProtH / 2 - 3}
          fill="#4ade80"
          fontSize="13.5"
          fontWeight="700"
          fontFamily="var(--font-sans), sans-serif"
        >
          Protein
        </text>
        <text
          x={layout.xRight + 20}
          y={layout.rightProtTop + layout.rightProtH / 2 + 15}
          fill="#a3a3a3"
          fontSize="12"
          fontFamily="var(--font-sans), sans-serif"
        >
          {flow.avgP}g{unit} ({flow.proteinPct}%)
        </text>

        <rect
          x={layout.xRight}
          y={layout.rightOtherTop}
          width={layout.rightBarW}
          height={layout.rightOtherH}
          rx="3.5"
          fill="#737373"
        />
        <text
          x={layout.xRight + 20}
          y={layout.rightOtherTop + layout.rightOtherH / 2 - 3}
          fill="#f5f5f5"
          fontSize="13.5"
          fontWeight="650"
          fontFamily="var(--font-sans), sans-serif"
        >
          Carbs &amp; Fat
        </text>
        <text
          x={layout.xRight + 20}
          y={layout.rightOtherTop + layout.rightOtherH / 2 + 15}
          fill="#a3a3a3"
          fontSize="12"
          fontFamily="var(--font-sans), sans-serif"
        >
          {flow.otherKcal.toLocaleString()} kcal{unit}
        </text>
      </svg>

      <div className="fl-sankey-readout">
        {activeBucket ? (
          <>
            <strong>{activeBucket.name}</strong> ·{" "}
            <span style={{ color: "#4ade80", fontWeight: 600 }}>
              {Math.round(activeBucket.p)}g{unit} protein (
              {flow.avgP > 0 ? Math.round((activeBucket.p / flow.avgP) * 100) : 0}%)
            </span>{" "}
            · {activeBucket.kcal.toLocaleString()} kcal{unit} (
            {Math.round((activeBucket.kcal / flow.avgKcal) * 100)}%)
          </>
        ) : (
          <>
            <strong>{isAvg ? `Daily avg (${flow.dayCount}d)` : "Day total"}</strong> ·{" "}
            <span style={{ color: "#4ade80", fontWeight: 600 }}>
              {flow.avgP}g{unit} protein ({flow.proteinPct}%)
            </span>{" "}
            · {flow.avgKcal.toLocaleString()} kcal{unit}
          </>
        )}
      </div>
    </section>
  );
}
