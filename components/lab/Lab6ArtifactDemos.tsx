"use client";

import { useMemo, useState } from "react";
import type { WeightProgressPoint, WeightProgressSummary } from "@/lib/weights";
import { DAILY_TARGETS, type DailyFoodLog } from "@/lib/daily-food-baseline";
import { copyTextReliably } from "@/lib/clipboard";

/* ============================================================================
   R6 #01 — Story-Mode Weekly Carousel (4 clean editorial story slides + PNG)
   ============================================================================ */
export function DemoR601StoryCarousel({ summary }: { summary: WeightProgressSummary }) {
  const slides = [
    { tag: "01 / 04 · THE WEEK", big: "1,924 kcal", accent: "#f5f5f5", sub: "Complete-days avg · −76 under 2,000 target" },
    { tag: "02 / 04 · PROTEIN HIT", big: "120g / day", accent: "#4ade80", sub: "100% of ideal goal · Wed hit 128g" },
    { tag: "03 / 04 · TOP MEAL", big: "78g protein", accent: "#4ade80", sub: "Tue Lunch: Tuna + 3 Boiled Eggs + Liver + Salad (728 kcal)" },
    { tag: "04 / 04 · MOMENTUM", big: `−${Math.abs(summary.total_delta_kg).toFixed(1)} kg`, accent: "#4ade80", sub: `${summary.total_weeks} weeks · ${summary.vs_avg_ratio.toFixed(1)}× avg dieter` },
  ];
  const [idx, setIdx] = useState(0);
  const s = slides[idx];

  return (
    <div style={{ padding: 14 }}>
      <div
        onClick={() => setIdx((i) => (i + 1) % slides.length)}
        style={{
          borderRadius: 12,
          border: "1px solid var(--line-strong)",
          background: "linear-gradient(160deg, #101411, #050505 65%)",
          padding: 18,
          minHeight: 162,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          cursor: "pointer",
        }}
      >
        <div style={{ display: "flex", gap: 4 }}>
          {slides.map((_, i) => (
            <span
              key={i}
              style={{
                flex: 1,
                height: 2.5,
                borderRadius: 99,
                background: i <= idx ? "#4ade80" : "rgba(255,255,255,0.16)",
              }}
            />
          ))}
        </div>

        <div style={{ margin: "16px 0" }}>
          <div style={{ fontSize: "0.66rem", letterSpacing: "0.14em", color: "var(--muted)" }}>{s.tag}</div>
          <div style={{ fontSize: "2rem", fontWeight: 700, color: s.accent, letterSpacing: "-0.03em", marginTop: 4 }}>
            {s.big}
          </div>
          <div style={{ fontSize: "0.8rem", color: "#a3a3a3", marginTop: 4 }}>{s.sub}</div>
        </div>

        <div style={{ fontSize: "0.68rem", color: "var(--muted)", display: "flex", justifyContent: "space-between" }}>
          <span>mdht.me/foods/latest</span>
          <span>Tap card for next slide →</span>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   R6 #02 — Precision Protein-per-100-kcal Tier Matrix
   ============================================================================ */
export function DemoR602RatioTierMatrix({ days }: { days: DailyFoodLog[] }) {
  const meals = days
    .slice(0, 6)
    .flatMap((d) => d.items)
    .filter((m) => m.calories >= 120)
    .map((m) => ({ ...m, ratio: (m.protein_g / m.calories) * 100 }))
    .sort((a, b) => b.ratio - a.ratio)
    .slice(0, 6);

  return (
    <div style={{ padding: 14, display: "flex", flexDirection: "column", gap: 6 }}>
      {meals.map((m) => {
        const tier = m.ratio >= 9.5 ? { t: "S-Tier", cls: "green" } : m.ratio >= 6.0 ? { t: "A-Tier", cls: "blue" } : { t: "Treat", cls: "orange" };
        return (
          <div key={m.id} style={{ display: "grid", gridTemplateColumns: "56px minmax(0,1fr) 74px", gap: 10, alignItems: "center", padding: "6px 0", borderBottom: "1px solid var(--line)", fontSize: "0.78rem" }}>
            <span className={`fl-tag ${tier.cls}`}>{tier.t}</span>
            <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{m.title}</span>
            <strong style={{ textAlign: "right", color: tier.cls === "green" ? "#4ade80" : "var(--ink)", fontVariantNumeric: "tabular-nums" }}>
              {m.ratio.toFixed(1)} / 100
            </strong>
          </div>
        );
      })}
    </div>
  );
}

/* ============================================================================
   R6 #03 — Countdown to Peak Reclaim (−41.3 kg relative only)
   ============================================================================ */
export function DemoR603PeakReclaim({ summary }: { summary: WeightProgressSummary }) {
  const cur = Math.abs(summary.total_delta_kg); // 37.2
  const peak = Math.abs(summary.peak_delta_kg); // 41.3
  const remaining = Math.max(0, peak - cur); // 4.1
  const pct = Math.min(100, (cur / peak) * 100);
  const pace = Math.max(0.5, Math.abs(summary.recent_rate_wk));
  const weeksAway = remaining / pace;

  return (
    <div style={{ padding: 18 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <span style={{ fontSize: "0.7rem", textTransform: "uppercase", letterSpacing: "0.14em", color: "var(--muted)" }}>
          Back to All-Time Peak (−{peak.toFixed(1)} kg)
        </span>
        <strong style={{ color: "#4ade80", fontSize: "0.86rem" }}>{pct.toFixed(1)}%</strong>
      </div>

      <div style={{ fontSize: "2.1rem", fontWeight: 700, letterSpacing: "-0.04em", marginTop: 6, fontVariantNumeric: "tabular-nums" }}>
        {remaining.toFixed(1)} kg{" "}
        <span style={{ fontSize: "0.95rem", fontWeight: 400, color: "var(--muted)" }}>
          to reclaim · ~{weeksAway.toFixed(1)} wks at recent pace
        </span>
      </div>

      <div className="fl-track" style={{ height: 6, marginTop: 14 }}>
        <div className="fl-fill good" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

/* ============================================================================
   R6 #04 — Architectural Meal-Density Treemap
   ============================================================================ */
export function DemoR604MealTreemap({ days }: { days: DailyFoodLog[] }) {
  const day = days.find((d) => d.date === "2026-12-31") ?? days[0];
  const [sel, setSel] = useState(day.items[2] ?? day.items[0]);

  return (
    <div style={{ padding: 14 }}>
      <div style={{ display: "grid", gridTemplateColumns: "1.35fr 1fr", gridTemplateRows: "74px 74px", gap: 6 }}>
        {day.items.slice(0, 4).map((m) => {
          const eff = m.calories > 0 ? (m.protein_g / m.calories) * 100 : 0;
          const active = sel?.id === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setSel(m)}
              style={{
                borderRadius: 8,
                border: active
                  ? "1px solid #ffffff"
                  : eff >= 8
                    ? "1px solid rgba(74,222,128,0.45)"
                    : "1px solid var(--line-strong)",
                background: eff >= 8 ? "rgba(74,222,128,0.09)" : "#080808",
                padding: 10,
                textAlign: "left",
                color: "var(--ink)",
                fontFamily: "inherit",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                cursor: "pointer",
              }}
            >
              <span style={{ fontSize: "0.68rem", color: "var(--muted)", textTransform: "uppercase" }}>{m.time}</span>
              <div>
                <strong style={{ fontSize: "1rem", fontVariantNumeric: "tabular-nums" }}>{m.calories}k</strong>{" "}
                <span style={{ color: "#4ade80", fontSize: "0.76rem", fontWeight: 600 }}>{m.protein_g}g</span>
              </div>
            </button>
          );
        })}
      </div>
      {sel && (
        <div style={{ marginTop: 10, fontSize: "0.78rem", color: "var(--muted)" }}>
          <strong style={{ color: "var(--ink)" }}>{sel.time}:</strong> {sel.title}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   R6 #05 — Swiss Typographic Progress Poster + High-Res PNG Export
   ============================================================================ */
export function DemoR605SwissPoster({ summary }: { summary: WeightProgressSummary }) {
  function downloadPoster() {
    const c = document.createElement("canvas");
    c.width = 720;
    c.height = 900;
    const ctx = c.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, 720, 900);
    ctx.fillStyle = "#f5f5f5";
    ctx.font = "700 18px system-ui, sans-serif";
    ctx.fillText("MDHT.ME / WEIGHT PROGRESS", 54, 72);
    ctx.fillStyle = "#4ade80";
    ctx.font = "700 148px system-ui, sans-serif";
    ctx.fillText(`−${Math.abs(summary.total_delta_kg).toFixed(1)}`, 48, 240);
    ctx.fillStyle = "#737373";
    ctx.font = "600 32px system-ui, sans-serif";
    ctx.fillText("KILOGRAMS SHED FROM DAY 0", 54, 296);

    // Draw minimal vector curve
    const pts = summary.points;
    const minD = Math.min(...pts.map((p) => p.delta_kg)) - 2;
    ctx.strokeStyle = "#4ade80";
    ctx.lineWidth = 4;
    ctx.beginPath();
    pts.forEach((p, i) => {
      const x = 54 + (i / Math.max(1, pts.length - 1)) * 612;
      const y = 370 + ((0 - p.delta_kg) / Math.max(1, 0 - minD)) * 280;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    ctx.fillStyle = "#f5f5f5";
    ctx.font = "600 22px monospace";
    ctx.fillText(`${summary.total_weeks} WEEKS   ·   ${summary.count} CHECK-INS   ·   ${summary.vs_avg_ratio.toFixed(1)}X AVG DIETER`, 54, 760);
    ctx.fillStyle = "#737373";
    ctx.font = "18px monospace";
    ctx.fillText(`PEAK LOW −${Math.abs(summary.peak_delta_kg).toFixed(1)} KG  //  PROGRESS ONLY`, 54, 804);

    const a = document.createElement("a");
    a.download = "mdht-swiss-progress-poster.png";
    a.href = c.toDataURL("image/png");
    a.click();
  }

  return (
    <div style={{ padding: 14, display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
      <div
        style={{
          width: 142,
          aspectRatio: "4 / 5",
          background: "#000",
          border: "1px solid var(--line-strong)",
          borderRadius: 6,
          padding: 12,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          flexShrink: 0,
        }}
      >
        <div style={{ fontSize: "0.52rem", color: "#737373", letterSpacing: "0.14em" }}>MDHT.ME</div>
        <div>
          <div style={{ fontSize: "2.1rem", fontWeight: 700, color: "#4ade80", lineHeight: 0.95, letterSpacing: "-0.05em" }}>
            −{Math.abs(summary.total_delta_kg).toFixed(1)}
          </div>
          <div style={{ fontSize: "0.58rem", color: "#a3a3a3", marginTop: 4 }}>KG SHED</div>
        </div>
        <div style={{ fontSize: "0.54rem", color: "#737373", fontFamily: "monospace" }}>
          {summary.total_weeks}W · {summary.vs_avg_ratio.toFixed(1)}×
        </div>
      </div>

      <div style={{ flex: 1, minWidth: 160 }}>
        <div style={{ fontSize: "0.94rem", fontWeight: 650 }}>Gallery-Grade Swiss Poster</div>
        <p style={{ fontSize: "0.78rem", color: "var(--muted)", margin: "6px 0 12px" }}>
          Clean 4:5 dark poster with your relative vector curve — zero absolute weights.
        </p>
        <button type="button" className="fl-btn primary" style={{ height: 30, fontSize: "0.76rem" }} onClick={downloadPoster}>
          Download 720×900 PNG
        </button>
      </div>
    </div>
  );
}

/* ============================================================================
   R6 #06 — Quiet 14-Day Log Adherence Calendar Strip
   ============================================================================ */
export function DemoR606AdherenceCalendar({ days }: { days: DailyFoodLog[] }) {
  const byDate = useMemo(() => new Map(days.map((d) => [d.date, d])), [days]);
  const dates = [
    "2026-12-19", "2026-12-20", "2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24", "2026-12-25",
    "2026-12-26", "2026-12-27", "2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01",
  ];
  const [sel, setSel] = useState("2026-12-31");
  const active = byDate.get(sel) ?? null;

  return (
    <div style={{ padding: 14 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 6 }}>
        {dates.map((iso) => {
          const log = byDate.get(iso);
          const color =
            log?.status === "on_track"
              ? "#4ade80"
              : log?.status === "partial"
                ? "#fb923c"
                : log?.status === "in_progress"
                  ? "#60a5fa"
                  : "rgba(255,255,255,0.12)";
          return (
            <button
              key={iso}
              type="button"
              onClick={() => setSel(iso)}
              style={{
                padding: "8px 4px",
                borderRadius: 8,
                border: sel === iso ? "1px solid #f5f5f5" : "1px solid var(--line)",
                background: sel === iso ? "var(--surface-2)" : "#070707",
                color: "var(--ink)",
                fontFamily: "inherit",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 5,
                cursor: "pointer",
              }}
            >
              <span style={{ fontSize: "0.72rem", fontVariantNumeric: "tabular-nums" }}>{iso.slice(8)}</span>
              <span style={{ width: 6, height: 6, borderRadius: 99, background: color }} />
            </button>
          );
        })}
      </div>
      <div style={{ marginTop: 10, fontSize: "0.78rem", color: "var(--muted)" }}>
        <strong style={{ color: "var(--ink)" }}>{sel}:</strong>{" "}
        {active ? `${active.total_calories} kcal · ${active.total_protein}g P (${active.status})` : "No log"}
      </div>
    </div>
  );
}

/* ============================================================================
   R6 #07 — Moving-Average Noise Stripper (3-wk / 6-wk / 12-wk)
   ============================================================================ */
export function DemoR607MovingAverage({ points }: { points: WeightProgressPoint[] }) {
  const [win, setWin] = useState<3 | 6 | 12>(6);

  const smooth = useMemo(() => {
    return points.map((p, i) => {
      const start = Math.max(0, i - win + 1);
      const slice = points.slice(start, i + 1);
      const avg = slice.reduce((a, x) => a + x.delta_kg, 0) / slice.length;
      return { date: p.date, avg };
    });
  }, [points, win]);

  const W = 440;
  const H = 132;
  const minD = Math.min(...points.map((p) => p.delta_kg)) - 2;
  const xOf = (i: number) => 12 + (i / Math.max(1, points.length - 1)) * (W - 24);
  const yOf = (d: number) => 14 + ((0 - d) / Math.max(1, 0 - minD)) * (H - 28);

  const rawPath = points.map((p, i) => `${i === 0 ? "M" : "L"}${xOf(i).toFixed(1)},${yOf(p.delta_kg).toFixed(1)}`).join(" ");
  const smoothPath = smooth.map((p, i) => `${i === 0 ? "M" : "L"}${xOf(i).toFixed(1)},${yOf(p.avg).toFixed(1)}`).join(" ");

  return (
    <div style={{ padding: 14 }}>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block", background: "#060606", borderRadius: 8 }}>
        <path d={rawPath} fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1.4" />
        <path d={smoothPath} fill="none" stroke="#4ade80" strokeWidth="2.6" strokeLinecap="round" />
      </svg>
      <div className="lab-demo-bar" style={{ padding: "10px 0 0", borderTop: 0 }}>
        <div className="fl-seg">
          {([3, 6, 12] as const).map((w) => (
            <button
              key={w}
              type="button"
              className={`fl-seg-btn ${win === w ? "active" : ""}`}
              style={{ height: 24, fontSize: "0.7rem", padding: "0 9px" }}
              onClick={() => setWin(w)}
            >
              {w}-pt avg
            </button>
          ))}
        </div>
        <span>Strips weekly water noise</span>
      </div>
    </div>
  );
}

/* ============================================================================
   R6 #08 — One-Tap WhatsApp Mobile Summary Builder
   ============================================================================ */
export function DemoR608WhatsAppBuilder() {
  const [copied, setCopied] = useState(false);
  const msg = `*Weekly Nutrition (Dec 26 – Jan 1)*
• Complete avg: *1,924 kcal* (−76 vs 2,000 cap)
• Protein avg: *120g* (100% ideal)
• Wed Dec 30: 2,085 kcal · 128g P
• Thu Dec 31: 1,762 kcal · 112g P
• Full log: https://mdht.me/foods/latest`;

  return (
    <div style={{ padding: 14 }}>
      <pre
        style={{
          margin: 0,
          padding: 12,
          borderRadius: 8,
          background: "#07130c",
          border: "1px solid rgba(74,222,128,0.25)",
          fontSize: "0.74rem",
          lineHeight: 1.5,
          color: "#dcfce7",
          whiteSpace: "pre-wrap",
          fontFamily: "inherit",
        }}
      >
        {msg}
      </pre>
      <div className="lab-demo-bar" style={{ padding: "10px 0 0", borderTop: 0 }}>
        <span>Ready to drop in WhatsApp</span>
        <button
          type="button"
          className="fl-btn primary"
          style={{ height: 28, fontSize: "0.74rem" }}
          onClick={async () => {
            await copyTextReliably(msg);
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
          }}
        >
          {copied ? "Copied ✓" : "Copy WhatsApp note"}
        </button>
      </div>
    </div>
  );
}

/* ============================================================================
   R6 #09 — Dual Food × Weight Correlation Strip
   ============================================================================ */
export function DemoR609CorrelationStrip() {
  const weeks = [
    { label: "Dec 13–19", avgKcal: 1858, avgP: 147, weightStep: -5.0 },
    { label: "Dec 20–26", avgKcal: 1750, avgP: 125, weightStep: -1.8 },
    { label: "Dec 27–Jan 1", avgKcal: 1924, avgP: 120, weightStep: null },
  ];

  return (
    <div style={{ padding: 14, display: "flex", flexDirection: "column", gap: 8 }}>
      {weeks.map((w) => (
        <div
          key={w.label}
          style={{
            display: "grid",
            gridTemplateColumns: "98px 1fr 74px",
            gap: 10,
            alignItems: "center",
            padding: "10px 12px",
            borderRadius: 8,
            background: "#060606",
            border: "1px solid var(--line)",
            fontSize: "0.78rem",
          }}
        >
          <strong>{w.label}</strong>
          <span style={{ color: "var(--muted)", fontVariantNumeric: "tabular-nums" }}>
            {w.avgKcal} kcal · <span style={{ color: "#4ade80" }}>{w.avgP}g P</span>
          </span>
          <strong style={{ textAlign: "right", color: w.weightStep ? "#4ade80" : "var(--muted)", fontVariantNumeric: "tabular-nums" }}>
            {w.weightStep !== null ? `${w.weightStep.toFixed(1)} kg` : "Pending"}
          </strong>
        </div>
      ))}
    </div>
  );
}

/* ============================================================================
   R6 #10 — Pure Swiss Index Card Daily Summary
   ============================================================================ */
export function DemoR610SwissIndexCard({ days }: { days: DailyFoodLog[] }) {
  const day = days.find((d) => d.date === "2026-12-31") ?? days[0];

  return (
    <div style={{ padding: 14 }}>
      <div style={{ border: "1px solid var(--line-strong)", borderRadius: 8, padding: 16, background: "#050505" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", paddingBottom: 10, borderBottom: "1px solid var(--line)" }}>
          <strong style={{ fontSize: "0.95rem", letterSpacing: "-0.01em" }}>{day.date}</strong>
          <span style={{ fontSize: "0.72rem", fontFamily: "monospace", color: "#4ade80" }}>
            [1,440–2,085 kcal]
          </span>
        </div>

        {day.items.map((m, i) => (
          <div
            key={m.id}
            style={{
              display: "grid",
              gridTemplateColumns: "24px minmax(0, 1fr) auto",
              gap: 10,
              padding: "8px 0",
              borderBottom: "1px solid var(--line)",
              fontSize: "0.8rem",
              alignItems: "baseline",
            }}
          >
            <span style={{ fontFamily: "monospace", fontSize: "0.68rem", color: "var(--muted)" }}>
              {String(i + 1).padStart(2, "0")}
            </span>
            <span>{m.title}</span>
            <span style={{ fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
              {m.calories} · <strong style={{ color: "#4ade80" }}>{m.protein_g}g</strong>
            </span>
          </div>
        ))}

        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 10, fontSize: "0.82rem" }}>
          <span style={{ color: "var(--muted)" }}>Net Total</span>
          <strong style={{ fontVariantNumeric: "tabular-nums" }}>
            {day.total_calories} kcal · <span style={{ color: "#4ade80" }}>{day.total_protein}g P</span>
          </strong>
        </div>
      </div>
    </div>
  );
}
