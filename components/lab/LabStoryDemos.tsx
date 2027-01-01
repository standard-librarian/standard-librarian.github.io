"use client";

import { useEffect, useMemo, useState } from "react";
import type { WeightProgressPoint, WeightProgressSummary } from "@/lib/weights";
import { DAILY_TARGETS, type DailyFoodLog } from "@/lib/daily-food-baseline";

const DAY_MS = 86_400_000;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function parseISO(s: string): number {
  const [y, m, d] = s.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

function fmtMonthDay(ms: number): string {
  const d = new Date(ms);
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}

/* ============================================================================
   #12 — "What −37.2 kg Actually Equals" Real-World Object Switcher
   ============================================================================ */
export function Demo12Equivalents({ totalDeltaKg }: { totalDeltaKg: number }) {
  const lost = Math.abs(totalDeltaKg);
  const objects = [
    { id: "suitcase", icon: "🧳", label: "Checked suitcases (23 kg)", unitKg: 23 },
    { id: "water", icon: "🧴", label: "2L water bottles (2 kg)", unitKg: 2 },
    { id: "tire", icon: "🛞", label: "Car tires (10 kg)", unitKg: 10 },
    { id: "bowling", icon: "🎳", label: "Bowling balls (7 kg)", unitKg: 7 },
    { id: "pasta", icon: "📦", label: "500g pasta packs", unitKg: 0.5 },
  ];
  const [sel, setSel] = useState(0);
  const obj = objects[sel];
  const count = lost / obj.unitKg;
  const displayIcons = Math.min(24, Math.max(1, Math.round(count)));

  return (
    <div style={{ padding: 16 }}>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 14 }}>
        {objects.map((o, i) => (
          <button
            key={o.id}
            type="button"
            className={`fl-btn ${i === sel ? "active" : ""}`}
            style={{ height: 28, fontSize: "0.74rem" }}
            onClick={() => setSel(i)}
          >
            {o.icon} {o.label.split(" (")[0]}
          </button>
        ))}
      </div>

      <div style={{ display: "flex", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
        <span style={{ fontSize: "2.1rem", fontWeight: 700, color: "var(--fl-good)", fontVariantNumeric: "tabular-nums" }}>
          {count.toFixed(1)}×
        </span>
        <span style={{ fontSize: "0.9rem", color: "var(--muted)" }}>
          {obj.label} — equivalent to <strong style={{ color: "var(--ink)" }}>−{lost.toFixed(1)} kg</strong> shed
        </span>
      </div>

      <div style={{ marginTop: 12, fontSize: "1.25rem", letterSpacing: 4, lineHeight: 1.6 }}>
        {Array.from({ length: displayIcons }).map((_, i) => (
          <span key={i}>{obj.icon}</span>
        ))}
        {count > 24 && (
          <span style={{ fontSize: "0.78rem", color: "var(--muted)", letterSpacing: 0, marginLeft: 6 }}>
            +{Math.round(count - 24)} more
          </span>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
   #13 — Interactive "What-If" Pace Dial (live forecast & −50 / −60 kg dates)
   ============================================================================ */
export function Demo13WhatIfDial({ summary }: { summary: WeightProgressSummary }) {
  const [pace, setPace] = useState(0.85);
  const latestMs = parseISO(summary.latest_date);
  const curDelta = summary.total_delta_kg; // e.g. -37.2

  const wksTo50 = Math.max(0, (50 - Math.abs(curDelta)) / pace);
  const wksTo60 = Math.max(0, (60 - Math.abs(curDelta)) / pace);
  const date50 = fmtMonthDay(latestMs + wksTo50 * 7 * DAY_MS);
  const date60 = fmtMonthDay(latestMs + wksTo60 * 7 * DAY_MS);

  const pts = Array.from({ length: 27 }, (_, wk) => ({
    wk,
    delta: curDelta - pace * wk * (1 - wk * 0.004),
  }));
  const W = 420;
  const H = 120;
  const minD = Math.min(-65, pts[pts.length - 1].delta - 2);
  const maxD = curDelta + 2;
  const path = pts
    .map((p, i) => {
      const x = 14 + (p.wk / 26) * (W - 28);
      const y = 12 + ((maxD - p.delta) / Math.max(1, maxD - minD)) * (H - 24);
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <div style={{ padding: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 10 }}>
        <span style={{ fontSize: "0.78rem", color: "var(--muted)" }}>Drag weekly pace:</span>
        <strong style={{ fontSize: "1.15rem", color: "var(--fl-good)", fontVariantNumeric: "tabular-nums" }}>
          −{pace.toFixed(2)} kg / wk
        </strong>
      </div>

      <input
        type="range"
        min={0.4}
        max={1.5}
        step={0.05}
        value={pace}
        onChange={(e) => setPace(Number(e.target.value))}
        style={{ width: "100%", accentColor: "#4ade80", marginBottom: 12 }}
        aria-label="What-if weekly pace"
      />

      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block", background: "#060606", borderRadius: 8 }}>
        <path d={path} fill="none" stroke="#4ade80" strokeWidth="2.4" strokeLinecap="round" />
        <text x="16" y="24" fill="#a3a3a3" fontSize="10">Now ({curDelta.toFixed(1)} kg)</text>
        <text x={W - 16} y={H - 12} textAnchor="end" fill="#4ade80" fontSize="10">
          6 mos: {pts[pts.length - 1].delta.toFixed(1)} kg
        </text>
      </svg>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 10, fontSize: "0.78rem" }}>
        <div style={{ padding: "8px 10px", background: "var(--bg)", borderRadius: 6, border: "1px solid var(--line)" }}>
          <div style={{ color: "var(--muted)", fontSize: "0.68rem" }}>REACH −50 KG DROP</div>
          <strong style={{ color: "var(--ink)" }}>{date50}</strong>{" "}
          <span style={{ color: "var(--muted)" }}>({Math.round(wksTo50)}w)</span>
        </div>
        <div style={{ padding: "8px 10px", background: "var(--bg)", borderRadius: 6, border: "1px solid var(--line)" }}>
          <div style={{ color: "var(--muted)", fontSize: "0.68rem" }}>REACH −60 KG DROP</div>
          <strong style={{ color: "var(--ink)" }}>{date60}</strong>{" "}
          <span style={{ color: "var(--muted)" }}>({Math.round(wksTo60)}w)</span>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   #14 — 52-Week GitHub-Style Momentum Heatmap
   ============================================================================ */
export function Demo14MomentumHeatmap({ points }: { points: WeightProgressPoint[] }) {
  const [hovered, setHovered] = useState<{ wk: number; step: number | null; date?: string } | null>(null);

  const cells = useMemo(() => {
    const byWk = new Map<number, WeightProgressPoint>();
    for (const p of points) byWk.set(Math.round(p.wk), p);
    return Array.from({ length: 52 }, (_, wk) => {
      const p = byWk.get(wk);
      return { wk, step: p ? p.step_kg : null, date: p?.date, delta: p?.delta_kg };
    });
  }, [points]);

  return (
    <div style={{ padding: 16 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(13, minmax(0, 1fr))", gap: 5 }}>
        {cells.map((c) => {
          let bg = "rgba(255,255,255,0.05)";
          if (c.step !== null) {
            if (c.step <= -2.5) bg = "#22c55e";
            else if (c.step <= -1.0) bg = "#4ade80";
            else if (c.step < 0) bg = "rgba(74,222,128,0.45)";
            else if (c.step === 0) bg = "rgba(255,255,255,0.22)";
            else bg = "rgba(251,146,60,0.65)";
          }
          return (
            <div
              key={c.wk}
              onMouseEnter={() => setHovered(c)}
              style={{
                aspectRatio: "1 / 1",
                borderRadius: 4,
                background: bg,
                border: hovered?.wk === c.wk ? "1px solid #fff" : "1px solid transparent",
                cursor: "pointer",
              }}
              title={c.date ? `Wk ${c.wk} (${c.date}): ${c.step} kg` : `Wk ${c.wk}: no weigh-in`}
            />
          );
        })}
      </div>
      <div style={{ marginTop: 10, fontSize: "0.76rem", color: "var(--muted)", display: "flex", justifyContent: "space-between" }}>
        <span>
          {hovered
            ? hovered.date
              ? `Wk ${hovered.wk} (${hovered.date}) · Step ${hovered.step! > 0 ? "+" : ""}${hovered.step?.toFixed(1)} kg`
              : `Wk ${hovered.wk} · No weigh-in logged`
            : "Hover any week tile · Bright green = big drop · Amber = rebound"}
        </span>
        <span>52 wks</span>
      </div>
    </div>
  );
}

/* ============================================================================
   #15 — Chapter / Era Story Markers
   ============================================================================ */
export function Demo15EraChapters({ points }: { points: WeightProgressPoint[] }) {
  const chapters = [
    { id: "launch", title: "Launch Sprint", range: "Jan – Mar", startWk: 0, endWk: 10, summary: "Rapid −19.0 kg drop in first 10 weeks with zero missed check-ins." },
    { id: "ramadan", title: "Spring Momentum", range: "Apr – Jun", startWk: 10, endWk: 22, summary: "Crossed −20 kg and −30 kg milestones, hitting −34.7 kg by June." },
    { id: "peak", title: "Peak Low", range: "Jul – Oct", startWk: 22, endWk: 38, summary: "Locked in consistency and touched the year's deepest drop at −41.3 kg." },
    { id: "comeback", title: "Dec Comeback", range: "Nov – Dec", startWk: 38, endWk: 50, summary: "Bounced back from a brief rebound with −6.8 kg shed across two weeks." },
  ];
  const [active, setActive] = useState(0);
  const ch = chapters[active];
  const sub = points.filter((p) => p.wk >= ch.startWk && p.wk <= ch.endWk);

  const W = 400;
  const H = 90;
  const minD = Math.min(...points.map((p) => p.delta_kg)) - 2;
  const path = points
    .map((p, i) => {
      const x = 10 + (p.wk / 48) * (W - 20);
      const y = 10 + ((0 - p.delta_kg) / Math.max(1, 0 - minD)) * (H - 20);
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  const hiPath = sub
    .map((p, i) => {
      const x = 10 + (p.wk / 48) * (W - 20);
      const y = 10 + ((0 - p.delta_kg) / Math.max(1, 0 - minD)) * (H - 20);
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <div style={{ padding: 16 }}>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>
        {chapters.map((c, i) => (
          <button
            key={c.id}
            type="button"
            className={`fl-btn ${i === active ? "active" : ""}`}
            style={{ height: 28, fontSize: "0.74rem" }}
            onClick={() => setActive(i)}
          >
            {c.title}
          </button>
        ))}
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", background: "#060606", borderRadius: 8 }}>
        <path d={path} fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="2" />
        {hiPath && <path d={hiPath} fill="none" stroke="#4ade80" strokeWidth="3.2" strokeLinecap="round" />}
      </svg>

      <div style={{ marginTop: 10 }}>
        <div style={{ fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: "0.14em", color: "var(--fl-good)" }}>
          {ch.range} · {ch.title}
        </div>
        <p style={{ margin: "4px 0 0", fontSize: "0.84rem", color: "var(--muted)" }}>{ch.summary}</p>
      </div>
    </div>
  );
}

/* ============================================================================
   #16 — Mechanical Rolling Odometer Numbers
   ============================================================================ */
export function Demo16Odometer() {
  const presets = [
    { label: "Total drop", val: -37.2, unit: "kg", decimals: 1 },
    { label: "Peak low", val: -41.3, unit: "kg", decimals: 1 },
    { label: "Wed Dec 30", val: 2085, unit: "kcal", decimals: 0 },
    { label: "Thu Dec 31", val: 1762, unit: "kcal", decimals: 0 },
  ];
  const [idx, setIdx] = useState(0);
  const [display, setDisplay] = useState(presets[0].val);
  const target = presets[idx];

  useEffect(() => {
    let raf = 0;
    let cur = display;
    function step() {
      cur += (target.val - cur) * 0.16;
      if (Math.abs(target.val - cur) < 0.05) {
        setDisplay(target.val);
        return;
      }
      setDisplay(cur);
      raf = requestAnimationFrame(step);
    }
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx]);

  const formatted =
    target.decimals > 0
      ? `${display < 0 ? "−" : ""}${Math.abs(display).toFixed(target.decimals)}`
      : Math.round(display).toLocaleString();

  return (
    <div style={{ padding: 16 }}>
      <div
        style={{
          fontSize: "2.6rem",
          fontWeight: 700,
          letterSpacing: "-0.04em",
          fontVariantNumeric: "tabular-nums",
          color: target.val < 0 ? "var(--fl-good)" : "var(--ink)",
          marginBottom: 14,
        }}
      >
        {formatted}{" "}
        <span style={{ fontSize: "1rem", color: "var(--muted)", fontWeight: 500 }}>{target.unit}</span>
      </div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {presets.map((p, i) => (
          <button
            key={p.label}
            type="button"
            className={`fl-btn ${i === idx ? "active" : ""}`}
            style={{ height: 28, fontSize: "0.74rem" }}
            onClick={() => setIdx(i)}
          >
            {p.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ============================================================================
   #17 — Thermal Food Receipt + Real PNG Download
   ============================================================================ */
export function Demo17ThermalReceipt({ days }: { days: DailyFoodLog[] }) {
  const complete = days.filter((d) => d.items.length > 0).slice(0, 4);
  const [idx, setIdx] = useState(1);
  const day = complete[idx] ?? complete[0];

  function downloadReceiptPng() {
    if (!day) return;
    const width = 520;
    const lineH = 26;
    const height = 250 + day.items.length * 44;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#f4f1ea";
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = "#111111";
    ctx.font = "700 22px monospace";
    ctx.fillText("MDHT.ME // FOOD RECEIPT", 28, 48);
    ctx.font = "14px monospace";
    ctx.fillText(`DATE: ${day.date}   STATUS: ${day.status.toUpperCase()}`, 28, 76);
    ctx.fillText("------------------------------------------------", 28, 102);

    let y = 132;
    for (const it of day.items) {
      const title = it.title.length > 34 ? it.title.slice(0, 33) + "…" : it.title;
      ctx.font = "600 14px monospace";
      ctx.fillText(title, 28, y);
      ctx.font = "13px monospace";
      ctx.fillText(`${it.calories} kcal  |  ${it.protein_g}g P`, 28, y + 18);
      y += 44;
    }

    ctx.fillText("------------------------------------------------", 28, y);
    y += lineH;
    ctx.font = "700 18px monospace";
    ctx.fillText(`TOTAL: ${day.total_calories} KCAL   ${day.total_protein}G PROTEIN`, 28, y);
    y += 30;
    ctx.font = "13px monospace";
    ctx.fillText("THANK YOU FOR STAYING ON PLAN // MDHT.ME/FOODS", 28, y);

    const link = document.createElement("a");
    link.download = `mdht-receipt-${day.date}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  }

  return (
    <div style={{ padding: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
        <div style={{ display: "flex", gap: 4 }}>
          {complete.map((d, i) => (
            <button
              key={d.date}
              type="button"
              className={`fl-btn ${i === idx ? "active" : ""}`}
              style={{ height: 26, fontSize: "0.72rem", padding: "0 8px" }}
              onClick={() => setIdx(i)}
            >
              {d.date.slice(5)}
            </button>
          ))}
        </div>
        <button type="button" className="fl-btn primary" style={{ height: 28, fontSize: "0.74rem" }} onClick={downloadReceiptPng}>
          Download PNG
        </button>
      </div>

      {day && (
        <div className="lab-receipt">
          <div style={{ textAlign: "center", fontWeight: 700, letterSpacing: "0.08em" }}>
            MDHT.ME · NUTRITION RECEIPT
          </div>
          <div style={{ textAlign: "center", fontSize: "0.72rem", opacity: 0.7, marginBottom: 8 }}>
            {day.date} · TARGET {DAILY_TARGETS.calories_cap} KCAL / {DAILY_TARGETS.protein_g}G P
          </div>
          <div className="lab-receipt-hr" />
          {day.items.slice(0, 5).map((it) => (
            <div key={it.id} className="lab-receipt-row">
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "66%" }}>
                {it.title}
              </span>
              <span>
                {it.calories}k · {it.protein_g}g
              </span>
            </div>
          ))}
          {day.items.length > 5 && (
            <div style={{ fontSize: "0.7rem", opacity: 0.65 }}>+{day.items.length - 5} more items</div>
          )}
          <div className="lab-receipt-hr" />
          <div className="lab-receipt-row" style={{ fontWeight: 700, fontSize: "0.84rem" }}>
            <span>TOTAL</span>
            <span>
              {day.total_calories} KCAL · {day.total_protein}G P
            </span>
          </div>
          <div className="lab-barcode" aria-hidden="true" />
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   #18 — 24-Hour Circadian Meal Clock (fasting arc vs eating window)
   ============================================================================ */
export function Demo18CircadianClock() {
  const meals = [
    { hour: 11.2, label: "Latte", kcal: 135, p: 7 },
    { hour: 12.6, label: "Toast & Eggs", kcal: 540, p: 33 },
    { hour: 14.0, label: "Tangerines", kcal: 90, p: 1 },
    { hour: 16.5, label: "Tandoori Lunch", kcal: 460, p: 47 },
    { hour: 18.2, label: "Yogurt Drink", kcal: 195, p: 9 },
    { hour: 20.0, label: "Greek Yogurt Dinner", kcal: 420, p: 26 },
  ];
  const [sel, setSel] = useState(3);
  const cx = 110;
  const cy = 110;
  const r = 82;

  const polar = (hr: number, rad = r) => {
    const a = ((hr / 24) * 360 - 90) * (Math.PI / 180);
    return { x: cx + rad * Math.cos(a), y: cy + rad * Math.sin(a) };
  };

  // Eating window arc 12:30 -> 20:00
  const s = polar(12.5);
  const e = polar(20.0);
  const arc = `M ${s.x.toFixed(1)} ${s.y.toFixed(1)} A ${r} ${r} 0 0 1 ${e.x.toFixed(1)} ${e.y.toFixed(1)}`;
  const active = meals[sel];

  return (
    <div style={{ padding: 16, display: "flex", alignItems: "center", gap: 20, flexWrap: "wrap" }}>
      <svg viewBox="0 0 220 220" style={{ width: 185, height: 185, flexShrink: 0 }}>
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="10" />
        <path d={arc} fill="none" stroke="rgba(74,222,128,0.42)" strokeWidth="10" strokeLinecap="round" />
        {[0, 6, 12, 18].map((h) => {
          const p = polar(h, r - 18);
          return (
            <text key={h} x={p.x} y={p.y + 3} textAnchor="middle" fill="#737373" fontSize="9">
              {String(h).padStart(2, "0")}h
            </text>
          );
        })}
        {meals.map((m, i) => {
          const p = polar(m.hour);
          return (
            <circle
              key={m.label}
              cx={p.x}
              cy={p.y}
              r={i === sel ? 7 : 4.5}
              fill={i === sel ? "#4ade80" : "#f5f5f5"}
              stroke="#000"
              strokeWidth="1.5"
              style={{ cursor: "pointer" }}
              onClick={() => setSel(i)}
            />
          );
        })}
        <text x={cx} y={cy - 4} textAnchor="middle" fill="#f5f5f5" fontSize="14" fontWeight="700">
          {`${Math.floor(active.hour)}:${String(Math.round((active.hour % 1) * 60)).padStart(2, "0")}`}
        </text>
        <text x={cx} y={cy + 14} textAnchor="middle" fill="#4ade80" fontSize="10">
          {active.kcal} kcal
        </text>
      </svg>

      <div style={{ flex: 1, minWidth: 160 }}>
        <div style={{ fontSize: "0.7rem", textTransform: "uppercase", letterSpacing: "0.14em", color: "var(--fl-good)" }}>
          Target Window · 12:30 – 20:00
        </div>
        <div style={{ fontSize: "1.1rem", fontWeight: 650, marginTop: 6 }}>{active.label}</div>
        <div style={{ fontSize: "0.82rem", color: "var(--muted)", marginTop: 3 }}>
          {active.kcal} kcal · {active.p}g protein
        </div>
        <div style={{ fontSize: "0.74rem", color: "var(--muted)", marginTop: 10 }}>
          Click any dot on the 24h dial to inspect meal timing vs fasting window.
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   #19 — Sankey Flow Ribbon (Meals -> Protein & Energy Share)
   ============================================================================ */
export function Demo19SankeyFlow() {
  const sources = [
    { name: "Breakfast", kcal: 540, p: 33, color: "#60a5fa" },
    { name: "Lunch", kcal: 460, p: 47, color: "#4ade80" },
    { name: "Snacks & Drinks", kcal: 665, p: 22, color: "#fbbf24" },
    { name: "Dinner", kcal: 420, p: 26, color: "#c084fc" },
  ];
  const totalKcal = sources.reduce((a, s) => a + s.kcal, 0);
  const totalP = sources.reduce((a, s) => a + s.p, 0);

  const W = 440;
  const H = 180;
  let yLeft = 14;
  let yRightP = 14;
  let yRightOther = 96;

  return (
    <div style={{ padding: 14 }}>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block" }}>
        {sources.map((s) => {
          const hLeft = Math.max(12, (s.kcal / totalKcal) * 140);
          const pKcal = s.p * 4;
          const hToP = Math.max(6, (pKcal / (totalP * 4)) * 68);
          const hToOther = Math.max(6, ((s.kcal - pKcal) / (totalKcal - totalP * 4)) * 72);

          const ly = yLeft;
          const ryP = yRightP;
          const ryO = yRightOther;
          yLeft += hLeft + 6;
          yRightP += hToP + 2;
          yRightOther += hToOther + 2;

          return (
            <g key={s.name}>
              <rect x="88" y={ly} width="8" height={hLeft} rx="2" fill={s.color} />
              <text x="80" y={ly + hLeft / 2 + 4} textAnchor="end" fill="#d4d4d4" fontSize="10">
                {s.name}
              </text>
              <path
                d={`M96,${ly + hToP / 2} C210,${ly + hToP / 2} 220,${ryP + hToP / 2} 330,${ryP + hToP / 2}`}
                fill="none"
                stroke="#4ade80"
                strokeWidth={Math.max(2, hToP * 0.7)}
                opacity="0.45"
              />
              <path
                d={`M96,${ly + hLeft - hToOther / 2} C210,${ly + hLeft - hToOther / 2} 220,${ryO + hToOther / 2} 330,${ryO + hToOther / 2}`}
                fill="none"
                stroke={s.color}
                strokeWidth={Math.max(2, hToOther * 0.5)}
                opacity="0.24"
              />
            </g>
          );
        })}

        <rect x="330" y="14" width="10" height="72" rx="3" fill="#4ade80" />
        <text x="348" y="46" fill="#4ade80" fontSize="11" fontWeight="700">Protein</text>
        <text x="348" y="61" fill="#a3a3a3" fontSize="10">{totalP}g (25%)</text>

        <rect x="330" y="96" width="10" height="72" rx="3" fill="#f5f5f5" opacity="0.45" />
        <text x="348" y="128" fill="#f5f5f5" fontSize="11" fontWeight="600">Carbs &amp; Fat</text>
        <text x="348" y="143" fill="#a3a3a3" fontSize="10">{totalKcal - totalP * 4} kcal</text>
      </svg>
    </div>
  );
}

/* ============================================================================
   #20 — Live 1200x630 OpenGraph Social Share Card Preview
   ============================================================================ */
export function Demo20OgShareCard({
  summary,
  days,
}: {
  summary: WeightProgressSummary;
  days: DailyFoodLog[];
}) {
  const [card, setCard] = useState<"weight" | "foods">("weight");
  const recent = days.slice(0, 7).reverse();

  return (
    <div style={{ padding: 16 }}>
      <div style={{ display: "flex", gap: 6, marginBottom: 12 }}>
        <button
          type="button"
          className={`fl-btn ${card === "weight" ? "active" : ""}`}
          style={{ height: 28, fontSize: "0.74rem" }}
          onClick={() => setCard("weight")}
        >
          mdht.me/weight OG
        </button>
        <button
          type="button"
          className={`fl-btn ${card === "foods" ? "active" : ""}`}
          style={{ height: 28, fontSize: "0.74rem" }}
          onClick={() => setCard("foods")}
        >
          mdht.me/foods/latest OG
        </button>
      </div>

      <div className="lab-og-card">
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.72rem", color: "#737373", letterSpacing: "0.14em", textTransform: "uppercase" }}>
          <span>MDHT.ME / {card === "weight" ? "WEIGHT" : "FOODS / LATEST"}</span>
          <span>AUTO-GENERATED 1200×630</span>
        </div>

        {card === "weight" ? (
          <div style={{ marginTop: 18 }}>
            <div style={{ fontSize: "2.6rem", fontWeight: 700, color: "#4ade80", letterSpacing: "-0.04em", lineHeight: 1 }}>
              −{Math.abs(summary.total_delta_kg).toFixed(1)} kg
            </div>
            <div style={{ fontSize: "0.86rem", color: "#a3a3a3", marginTop: 8 }}>
              {summary.total_weeks} weeks · {summary.count} check-ins · peak −{Math.abs(summary.peak_delta_kg).toFixed(1)} kg · 5.0× avg dieter
            </div>
          </div>
        ) : (
          <div style={{ marginTop: 14 }}>
            <div style={{ fontSize: "1.65rem", fontWeight: 700, letterSpacing: "-0.03em" }}>
              1,924 kcal avg · <span style={{ color: "#4ade80" }}>120g protein</span>
            </div>
            <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 52, marginTop: 14 }}>
              {recent.map((d) => (
                <div
                  key={d.date}
                  style={{
                    flex: 1,
                    height: `${Math.max(12, Math.min(100, Math.round((d.total_calories / 2200) * 100)))}%`,
                    background: d.status === "on_track" ? "#4ade80" : "rgba(255,255,255,0.28)",
                    borderRadius: 3,
                  }}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
