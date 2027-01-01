"use client";

import { useMemo, useState } from "react";
import type { WeightProgressPoint, WeightProgressSummary } from "@/lib/weights";
import { DAILY_TARGETS, type DailyFoodLog } from "@/lib/daily-food-baseline";

/* ============================================================================
   R4 #01 — Elastic Expanding Week Strip (click/center to expand organically)
   ============================================================================ */
export function DemoR401ElasticWeek({ days }: { days: DailyFoodLog[] }) {
  const week = days.slice(0, 7).reverse();
  const [openIdx, setOpenIdx] = useState(week.length - 2);

  return (
    <div style={{ padding: 14 }}>
      <div style={{ display: "flex", gap: 6, height: 152 }}>
        {week.map((d, i) => {
          const open = i === openIdx;
          const pct = Math.min(100, Math.round((d.total_calories / DAILY_TARGETS.calories_cap) * 100));
          return (
            <button
              key={d.date}
              type="button"
              onClick={() => setOpenIdx(i)}
              style={{
                flex: open ? 4.2 : 1,
                minWidth: 0,
                borderRadius: 10,
                border: open ? "1px solid rgba(74,222,128,0.5)" : "1px solid var(--line)",
                background: open ? "#0f1110" : "#070707",
                padding: open ? "12px 14px" : "10px 6px",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                alignItems: open ? "stretch" : "center",
                textAlign: "left",
                color: "var(--ink)",
                fontFamily: "inherit",
                cursor: "pointer",
                overflow: "hidden",
                transition: "flex 0.38s cubic-bezier(0.22, 1.15, 0.36, 1), border-color 0.2s",
              }}
            >
              <span style={{ fontSize: "0.68rem", color: open ? "#4ade80" : "var(--muted)", fontWeight: 600 }}>
                {open ? d.date : d.date.slice(8)}
              </span>

              {open ? (
                <div>
                  <div style={{ fontSize: "1.3rem", fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
                    {d.total_calories.toLocaleString()} kcal
                  </div>
                  <div style={{ fontSize: "0.8rem", color: "#4ade80", fontWeight: 600 }}>
                    {d.total_protein}g protein · {d.items.length} meals
                  </div>
                  <div className="fl-track" style={{ marginTop: 8 }}>
                    <div className="fl-fill good" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              ) : (
                <div style={{ width: 6, height: 64, borderRadius: 99, background: "rgba(255,255,255,0.08)", display: "flex", alignItems: "flex-end", overflow: "hidden" }}>
                  <div style={{ width: "100%", height: `${Math.max(8, pct)}%`, background: d.status === "on_track" ? "#4ade80" : "rgba(255,255,255,0.35)" }} />
                </div>
              )}

              <span style={{ fontSize: "0.64rem", color: "var(--muted)", whiteSpace: "nowrap" }}>
                {open ? d.status.replace("_", " ") : d.total_calories > 0 ? `${Math.round(d.total_calories / 100) / 10}k` : "—"}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================================
   R4 #02 — Morphing Progress Capsule (Calories <-> Protein <-> Deficit)
   ============================================================================ */
export function DemoR402MorphingCapsule() {
  const [mode, setMode] = useState<"kcal" | "protein" | "delta">("kcal");
  const cfg = {
    kcal: { val: "1,924", unit: "/ 2,000 kcal avg", pct: 96, color: "#f5f5f5", sub: "Complete days average" },
    protein: { val: "120g", unit: "/ 120g ideal", pct: 100, color: "#4ade80", sub: "100% of daily protein target" },
    delta: { val: "−76", unit: "kcal under cap", pct: 84, color: "#60a5fa", sub: "Consistent cut margin" },
  }[mode];

  return (
    <div style={{ padding: 16 }}>
      <div
        style={{
          borderRadius: 16,
          border: "1px solid var(--line-strong)",
          background: "#070707",
          padding: "16px 18px",
          transition: "border-color 0.25s",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <div>
            <span style={{ fontSize: "1.85rem", fontWeight: 700, color: cfg.color, fontVariantNumeric: "tabular-nums", letterSpacing: "-0.03em" }}>
              {cfg.val}
            </span>
            <span style={{ fontSize: "0.8rem", color: "var(--muted)", marginLeft: 8 }}>{cfg.unit}</span>
          </div>
          <div className="fl-seg">
            {(["kcal", "protein", "delta"] as const).map((m) => (
              <button
                key={m}
                type="button"
                className={`fl-seg-btn ${mode === m ? "active" : ""}`}
                style={{ height: 24, padding: "0 9px", fontSize: "0.72rem" }}
                onClick={() => setMode(m)}
              >
                {m === "kcal" ? "Kcal" : m === "protein" ? "Protein" : "Delta"}
              </button>
            ))}
          </div>
        </div>
        <div className="fl-track" style={{ height: 5, marginTop: 14 }}>
          <div
            style={{
              height: "100%",
              width: `${cfg.pct}%`,
              background: cfg.color,
              borderRadius: 99,
              transition: "width 0.4s cubic-bezier(0.22, 1.15, 0.36, 1), background 0.25s",
            }}
          />
        </div>
        <div style={{ marginTop: 8, fontSize: "0.74rem", color: "var(--muted)" }}>{cfg.sub}</div>
      </div>
    </div>
  );
}

/* ============================================================================
   R4 #03 — Minimalist Relative Runway (0 -> −37.2 -> −40 -> −50 -> −60 kg)
   ============================================================================ */
export function DemoR403DeficitRunway({ summary }: { summary: WeightProgressSummary }) {
  const cur = Math.abs(summary.total_delta_kg);
  const maxDrop = 60;
  const curPct = Math.min(100, (cur / maxDrop) * 100);
  const peakPct = Math.min(100, (Math.abs(summary.peak_delta_kg) / maxDrop) * 100);
  const pace = Math.max(0.5, Math.abs(summary.overall_rate_wk));

  const stops = [
    { kg: 10, label: "−10" },
    { kg: 20, label: "−20" },
    { kg: 30, label: "−30" },
    { kg: 40, label: "−40" },
    { kg: 50, label: "−50" },
    { kg: 60, label: "−60" },
  ];

  return (
    <div style={{ padding: 18 }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.76rem", marginBottom: 18 }}>
        <span>Day 0</span>
        <strong style={{ color: "#4ade80" }}>Now: −{cur.toFixed(1)} kg</strong>
        <span style={{ color: "var(--muted)" }}>−50 kg in ~{Math.round((50 - cur) / pace)} wks</span>
      </div>

      <div style={{ position: "relative", height: 42 }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 14, height: 2, background: "rgba(255,255,255,0.12)" }} />
        <div style={{ position: "absolute", left: 0, width: `${curPct}%`, top: 14, height: 2, background: "#4ade80" }} />

        {stops.map((s) => {
          const left = (s.kg / maxDrop) * 100;
          const passed = cur >= s.kg;
          return (
            <div key={s.kg} style={{ position: "absolute", left: `${left}%`, top: 9, transform: "translateX(-50%)", textAlign: "center" }}>
              <div
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 99,
                  margin: "0 auto",
                  background: passed ? "#4ade80" : "#0a0a0a",
                  border: passed ? "2px solid #4ade80" : "1.5px solid rgba(255,255,255,0.3)",
                }}
              />
              <span style={{ display: "block", marginTop: 6, fontSize: "0.66rem", color: passed ? "#d4d4d4" : "var(--muted)", fontVariantNumeric: "tabular-nums" }}>
                {s.label}
              </span>
            </div>
          );
        })}

        {/* Peak marker */}
        <div
          style={{
            position: "absolute",
            left: `${peakPct}%`,
            top: 4,
            transform: "translateX(-50%)",
            width: 2,
            height: 20,
            background: "rgba(255,255,255,0.5)",
          }}
          title={`Peak low −${Math.abs(summary.peak_delta_kg).toFixed(1)} kg`}
        />

        {/* Live position glow */}
        <div
          style={{
            position: "absolute",
            left: `${curPct}%`,
            top: 7,
            transform: "translateX(-50%)",
            width: 16,
            height: 16,
            borderRadius: 99,
            background: "rgba(74,222,128,0.28)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <span style={{ width: 8, height: 8, borderRadius: 99, background: "#ffffff" }} />
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   R4 #04 — Hover-Expandable Inline Macro Micro-Bars
   ============================================================================ */
export function DemoR404MicroBarMeals({ days }: { days: DailyFoodLog[] }) {
  const day = days.find((d) => d.date === "2026-12-30") ?? days[0];
  const [hoverId, setHoverId] = useState<string | null>(day.items[4]?.id ?? null);

  return (
    <div style={{ padding: 14, display: "flex", flexDirection: "column" }}>
      {day.items.slice(0, 5).map((m) => {
        const open = hoverId === m.id;
        const pPct = m.calories > 0 ? Math.min(100, Math.round(((m.protein_g * 4) / m.calories) * 100)) : 0;
        return (
          <div
            key={m.id}
            onMouseEnter={() => setHoverId(m.id)}
            style={{
              padding: "9px 6px",
              borderBottom: "1px solid var(--line)",
              cursor: "pointer",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10, fontSize: "0.82rem" }}>
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{m.title}</span>
              <span style={{ whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>
                <strong>{m.calories}k</strong>{" "}
                <span style={{ color: "#4ade80", marginLeft: 6 }}>{m.protein_g}g</span>
              </span>
            </div>
            <div
              style={{
                height: open ? 18 : 0,
                opacity: open ? 1 : 0,
                overflow: "hidden",
                transition: "height 0.2s ease, opacity 0.2s ease",
                display: "flex",
                alignItems: "center",
                gap: 8,
                marginTop: open ? 6 : 0,
              }}
            >
              <div style={{ flex: 1, height: 4, borderRadius: 99, background: "rgba(255,255,255,0.1)", overflow: "hidden" }}>
                <div style={{ width: `${pPct}%`, height: "100%", background: "#4ade80" }} />
              </div>
              <span style={{ fontSize: "0.68rem", color: "#4ade80", fontVariantNumeric: "tabular-nums" }}>
                {pPct}% protein kcal
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ============================================================================
   R4 #05 — Ambient Breathing Daily Score Halo
   ============================================================================ */
export function DemoR405ScoreHalo({ days }: { days: DailyFoodLog[] }) {
  const sample = days.filter((d) => d.items.length > 0).slice(0, 4);
  const [idx, setIdx] = useState(1);
  const d = sample[idx] ?? sample[0];

  const calScore = Math.max(0, 50 - Math.abs(d.total_calories - DAILY_TARGETS.calories_cap) / 20);
  const protScore = Math.min(50, (d.total_protein / DAILY_TARGETS.protein_g) * 50);
  const score = Math.round(calScore + protScore);
  const tone = score >= 82 ? "74,222,128" : score >= 55 ? "96,165,250" : "251,146,60";

  return (
    <div style={{ padding: 16 }}>
      <div
        style={{
          position: "relative",
          borderRadius: 12,
          border: `1px solid rgba(${tone}, 0.35)`,
          background: `radial-gradient(circle at 50% 45%, rgba(${tone}, 0.22), #060606 72%)`,
          padding: "24px 16px",
          textAlign: "center",
          transition: "background 0.4s ease, border-color 0.4s ease",
        }}
      >
        <div style={{ fontSize: "0.68rem", letterSpacing: "0.16em", textTransform: "uppercase", color: "var(--muted)" }}>
          Adherence Score · {d.date}
        </div>
        <div style={{ fontSize: "3rem", fontWeight: 700, lineHeight: 1.05, marginTop: 6, color: `rgb(${tone})`, fontVariantNumeric: "tabular-nums" }}>
          {score}
          <span style={{ fontSize: "1rem", color: "var(--muted)", fontWeight: 400 }}> / 100</span>
        </div>
        <div style={{ fontSize: "0.78rem", color: "var(--muted)", marginTop: 6 }}>
          {d.total_calories} kcal · {d.total_protein}g protein
        </div>
      </div>

      <div style={{ display: "flex", gap: 4, justifyContent: "center", marginTop: 10 }}>
        {sample.map((x, i) => (
          <button
            key={x.date}
            type="button"
            className={`fl-btn ${i === idx ? "active" : ""}`}
            style={{ height: 26, fontSize: "0.72rem", padding: "0 8px" }}
            onClick={() => setIdx(i)}
          >
            {x.date.slice(5)}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ============================================================================
   R4 #06 — Split-View Compare Any Two Days
   ============================================================================ */
export function DemoR406CompareTwoDays({ days }: { days: DailyFoodLog[] }) {
  const sample = days.filter((d) => d.items.length > 0).slice(0, 5);
  const [aIdx, setAIdx] = useState(2); // Wed 30
  const [bIdx, setBIdx] = useState(1); // Thu 31
  const a = sample[aIdx] ?? sample[0];
  const b = sample[bIdx] ?? sample[0];

  const dk = b.total_calories - a.total_calories;
  const dp = b.total_protein - a.total_protein;

  return (
    <div style={{ padding: 14 }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 12 }}>
        <select className="fl-select" value={aIdx} onChange={(e) => setAIdx(Number(e.target.value))}>
          {sample.map((d, i) => (
            <option key={d.date} value={i}>{d.date} ({d.total_calories}k)</option>
          ))}
        </select>
        <select className="fl-select" value={bIdx} onChange={(e) => setBIdx(Number(e.target.value))}>
          {sample.map((d, i) => (
            <option key={d.date} value={i}>{d.date} ({d.total_calories}k)</option>
          ))}
        </select>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr auto 1fr", gap: 10, alignItems: "center", padding: "12px 10px", background: "#060606", borderRadius: 8, border: "1px solid var(--line)" }}>
        <div>
          <div style={{ fontSize: "1.2rem", fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>{a.total_calories}</div>
          <div style={{ fontSize: "0.78rem", color: "#4ade80" }}>{a.total_protein}g P · {a.items.length} meals</div>
        </div>
        <div style={{ textAlign: "center", fontSize: "0.72rem", fontVariantNumeric: "tabular-nums" }}>
          <div style={{ color: dk <= 0 ? "#4ade80" : "#fb923c", fontWeight: 700 }}>
            {dk > 0 ? `+${dk}` : dk} kcal
          </div>
          <div style={{ color: dp >= 0 ? "#4ade80" : "var(--muted)" }}>
            {dp > 0 ? `+${dp}` : dp}g P
          </div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: "1.2rem", fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>{b.total_calories}</div>
          <div style={{ fontSize: "0.78rem", color: "#4ade80" }}>{b.total_protein}g P · {b.items.length} meals</div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   R4 #07 — Interlocking Streak Ribbon (lights up consecutive drop beam)
   ============================================================================ */
export function DemoR407StreakRibbon({ points }: { points: WeightProgressPoint[] }) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(10);

  // Compute streak span containing hoverIdx
  const streakRange = useMemo(() => {
    if (hoverIdx === null || points[hoverIdx]?.step_kg >= 0) return null;
    let l = hoverIdx;
    let r = hoverIdx;
    while (l > 1 && points[l - 1].step_kg < 0) l--;
    while (r < points.length - 1 && points[r + 1].step_kg < 0) r++;
    return { l, r, len: r - l + 1 };
  }, [hoverIdx, points]);

  return (
    <div style={{ padding: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.78rem", marginBottom: 12 }}>
        <span style={{ color: "var(--muted)" }}>
          {hoverIdx !== null ? `${points[hoverIdx].date} · ${points[hoverIdx].step_kg.toFixed(1)} kg` : "Hover any check-in"}
        </span>
        <strong style={{ color: "#4ade80" }}>
          {streakRange ? `${streakRange.len}-check-in drop streak` : "Rebound / flat"}
        </strong>
      </div>

      <div style={{ display: "flex", gap: 3, alignItems: "center", height: 42 }}>
        {points.slice(1).map((p, idx) => {
          const realIdx = idx + 1;
          const inStreak = streakRange && realIdx >= streakRange.l && realIdx <= streakRange.r;
          const down = p.step_kg < 0;
          return (
            <div
              key={p.date}
              onPointerEnter={() => setHoverIdx(realIdx)}
              style={{
                flex: 1,
                height: inStreak ? 32 : down ? 18 : 10,
                borderRadius: 99,
                background: inStreak ? "#4ade80" : down ? "rgba(74,222,128,0.28)" : "rgba(251,146,60,0.45)",
                transition: "height 0.16s ease, background 0.16s ease",
                cursor: "pointer",
              }}
            />
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================================
   R4 #08 — Interactive "Rest of Today" Budget Allocator (2027-01-01)
   ============================================================================ */
export function DemoR408RestOfToday() {
  const alreadyKcal = 65; // Dawn tea with milk
  const alreadyP = 4;
  const remK = DAILY_TARGETS.calories_cap - alreadyKcal; // 1935
  const remP = DAILY_TARGETS.protein_g - alreadyP; // 116

  const [lunchShare, setLunchShare] = useState(45);
  const bfShare = Math.round((100 - lunchShare) * 0.52);
  const dnShare = 100 - lunchShare - bfShare;

  const slots = [
    { name: "Breakfast", pct: bfShare },
    { name: "Lunch", pct: lunchShare },
    { name: "Dinner / Snacks", pct: dnShare },
  ];

  return (
    <div style={{ padding: 16 }}>
      <div style={{ fontSize: "0.74rem", color: "var(--muted)", marginBottom: 10 }}>
        Today remaining: <strong style={{ color: "var(--ink)" }}>{remK.toLocaleString()} kcal</strong> ·{" "}
        <strong style={{ color: "#4ade80" }}>{remP}g protein</strong> (after 65 kcal tea)
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, marginBottom: 12 }}>
        {slots.map((s) => (
          <div key={s.name} style={{ padding: 10, borderRadius: 8, background: "#060606", border: "1px solid var(--line)" }}>
            <div style={{ fontSize: "0.66rem", color: "var(--muted)", textTransform: "uppercase" }}>{s.name}</div>
            <div style={{ fontSize: "1.05rem", fontWeight: 700, marginTop: 4, fontVariantNumeric: "tabular-nums" }}>
              {Math.round((remK * s.pct) / 100)}k
            </div>
            <div style={{ fontSize: "0.74rem", color: "#4ade80", fontVariantNumeric: "tabular-nums" }}>
              {Math.round((remP * s.pct) / 100)}g P
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: "0.74rem", color: "var(--muted)" }}>
        <span>Lunch weight ({lunchShare}%)</span>
        <input
          type="range"
          min={25}
          max={60}
          value={lunchShare}
          onChange={(e) => setLunchShare(Number(e.target.value))}
          style={{ flex: 1, accentColor: "#4ade80" }}
        />
      </div>
    </div>
  );
}

/* ============================================================================
   R4 #09 — Financial-Grade Step-Delta Waterfall Chart (last 12 weigh-ins)
   ============================================================================ */
export function DemoR409Waterfall({ points }: { points: WeightProgressPoint[] }) {
  const slice = points.slice(-12);
  const W = 440;
  const H = 140;
  const minD = Math.min(...slice.map((p) => p.delta_kg)) - 2;
  const maxD = Math.max(...slice.map((p) => p.delta_kg)) + 2;
  const yOf = (d: number) => 14 + ((maxD - d) / Math.max(1, maxD - minD)) * (H - 30);

  return (
    <div style={{ padding: 14 }}>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block", background: "#060606", borderRadius: 8 }}>
        {slice.map((p, i) => {
          const prevD = i === 0 ? p.delta_kg - p.step_kg : slice[i - 1].delta_kg;
          const y1 = yOf(prevD);
          const y2 = yOf(p.delta_kg);
          const top = Math.min(y1, y2);
          const barH = Math.max(3, Math.abs(y2 - y1));
          const x = 16 + i * ((W - 32) / slice.length);
          const barW = (W - 32) / slice.length - 8;
          const isDrop = p.step_kg <= 0;
          return (
            <g key={p.date}>
              {i > 0 && (
                <line
                  x1={x - 8}
                  y1={y1}
                  x2={x}
                  y2={y1}
                  stroke="rgba(255,255,255,0.2)"
                  strokeDasharray="2 2"
                />
              )}
              <rect
                x={x}
                y={top}
                width={barW}
                height={barH}
                rx="2"
                fill={isDrop ? "#4ade80" : "#fb923c"}
                opacity="0.85"
              />
              <text x={x + barW / 2} y={H - 5} textAnchor="middle" fill="#737373" fontSize="8">
                {p.date.slice(5)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/* ============================================================================
   R4 #10 — Command-Bar Natural Meal Simulator (⌘K style quick log)
   ============================================================================ */
export function DemoR410CommandMealSim() {
  const presets = [
    { label: "+ 3 boiled eggs", kcal: 210, p: 18 },
    { label: "+ 200g grilled chicken", kcal: 330, p: 62 },
    { label: "+ 1 can tuna", kcal: 150, p: 32 },
    { label: "+ latte", kcal: 135, p: 7 },
    { label: "+ Greek yogurt", kcal: 125, p: 12 },
  ];
  const [log, setLog] = useState<{ label: string; kcal: number; p: number }[]>([presets[1], presets[3]]);
  const [input, setInput] = useState("");

  const totalK = log.reduce((a, x) => a + x.kcal, 0);
  const totalP = log.reduce((a, x) => a + x.p, 0);

  function addPreset(item: { label: string; kcal: number; p: number }) {
    setLog((prev) => [...prev, item]);
  }

  return (
    <div style={{ padding: 14 }}>
      <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
        <input
          className="fl-input"
          style={{ flex: 1 }}
          placeholder="Type meal (e.g. 'chicken', 'eggs') or tap chips..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && input.trim()) {
              const match = presets.find((p) => p.label.toLowerCase().includes(input.toLowerCase())) ?? {
                label: `+ ${input.trim()}`,
                kcal: 250,
                p: 20,
              };
              addPreset(match);
              setInput("");
            }
          }}
        />
        <button type="button" className="fl-btn subtle" onClick={() => setLog([])}>
          Reset
        </button>
      </div>

      <div style={{ display: "flex", gap: 5, flexWrap: "wrap", marginBottom: 12 }}>
        {presets.map((p) => (
          <button
            key={p.label}
            type="button"
            className="fl-btn"
            style={{ height: 24, fontSize: "0.7rem", padding: "0 8px" }}
            onClick={() => addPreset(p)}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 12px", borderRadius: 8, background: "#060606", border: "1px solid var(--line)" }}>
        <span style={{ fontSize: "0.78rem", color: "var(--muted)" }}>{log.length} items simulated</span>
        <strong style={{ fontVariantNumeric: "tabular-nums" }}>
          {totalK} kcal · <span style={{ color: "#4ade80" }}>{totalP}g P</span>
        </strong>
      </div>
    </div>
  );
}
