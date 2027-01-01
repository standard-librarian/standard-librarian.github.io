"use client";

import { useEffect, useRef, useState } from "react";
import type { WeightProgressPoint, WeightProgressSummary } from "@/lib/weights";
import { DAILY_TARGETS, type DailyFoodLog } from "@/lib/daily-food-baseline";

/* ============================================================================
   R3 #09 — Fluid Calorie Horizon (ambient aurora bar + clickable meal nodes)
   ============================================================================ */
export function DemoR309CalorieHorizon({ days }: { days: DailyFoodLog[] }) {
  const day = days.find((d) => d.date === "2026-12-30") ?? days[0];
  const [activeIdx, setActiveIdx] = useState(4);

  let running = 0;
  const nodes = day.items.map((m) => {
    running += m.calories;
    return { ...m, cumPct: Math.min(100, (running / DAILY_TARGETS.calories_cap) * 100) };
  });

  const totalPct = Math.min(100, Math.round((day.total_calories / DAILY_TARGETS.calories_cap) * 100));
  const over = day.total_calories > DAILY_TARGETS.calories_cap;
  const sel = nodes[activeIdx] ?? nodes[0];

  return (
    <div style={{ padding: 18 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 18 }}>
        <div>
          <span style={{ fontSize: "1.45rem", fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
            {day.total_calories.toLocaleString()}
          </span>
          <span style={{ fontSize: "0.82rem", color: "var(--muted)", marginLeft: 6 }}>
            / {DAILY_TARGETS.calories_cap.toLocaleString()} kcal
          </span>
        </div>
        <span style={{ fontSize: "0.76rem", color: over ? "#fb923c" : "#4ade80", fontWeight: 600 }}>
          {over ? `+${day.total_calories - DAILY_TARGETS.calories_cap} over` : `${DAILY_TARGETS.calories_cap - day.total_calories} left`}
        </span>
      </div>

      {/* Razor-thin luminous horizon with radial aurora beneath */}
      <div className="r3-horizon-wrap">
        <div
          className="r3-horizon-aurora"
          style={{
            width: `${totalPct}%`,
            background: over
              ? "radial-gradient(ellipse at 90% 0%, rgba(251,146,60,0.42), rgba(74,222,128,0.16) 55%, transparent 80%)"
              : "radial-gradient(ellipse at 85% 0%, rgba(74,222,128,0.38), rgba(255,255,255,0.08) 60%, transparent 85%)",
          }}
        />
        <div className="r3-horizon-line">
          <div
            className="r3-horizon-fill"
            style={{
              width: `${totalPct}%`,
              background: over
                ? "linear-gradient(90deg, #4ade80, #f5f5f5 70%, #fb923c)"
                : "linear-gradient(90deg, rgba(255,255,255,0.5), #4ade80)",
            }}
          />
          {nodes.map((n, i) => (
            <button
              key={n.id}
              type="button"
              className={`r3-horizon-node ${i === activeIdx ? "active" : ""}`}
              style={{ left: `${n.cumPct}%` }}
              onClick={() => setActiveIdx(i)}
              aria-label={n.title}
            />
          ))}
        </div>
      </div>

      {sel && (
        <div style={{ marginTop: 18, display: "flex", justifyContent: "space-between", gap: 10, fontSize: "0.8rem" }}>
          <span style={{ color: "var(--ink)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            <span style={{ color: "var(--muted)", marginRight: 6 }}>{sel.time}</span>
            {sel.title}
          </span>
          <strong style={{ color: "#4ade80", whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>
            +{sel.calories}k · {sel.protein_g}g
          </strong>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   R3 #10 — Spring Macro Rings + Live Meal Toggle ("What if I skip X?")
   ============================================================================ */
export function DemoR310ToggleRings({ days }: { days: DailyFoodLog[] }) {
  const day = days.find((d) => d.date === "2026-12-31") ?? days[0];
  const [disabled, setDisabled] = useState<string[]>([]);

  const activeItems = day.items.filter((m) => !disabled.includes(m.id));
  const kcal = activeItems.reduce((a, m) => a + m.calories, 0);
  const prot = activeItems.reduce((a, m) => a + m.protein_g, 0);

  const rOuter = 62;
  const rInner = 46;
  const cOuter = 2 * Math.PI * rOuter;
  const cInner = 2 * Math.PI * rInner;
  const kPct = Math.min(1, kcal / DAILY_TARGETS.calories_cap);
  const pPct = Math.min(1, prot / DAILY_TARGETS.protein_g);

  return (
    <div style={{ padding: 16, display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap" }}>
      <svg viewBox="0 0 160 160" style={{ width: 146, height: 146, flexShrink: 0 }}>
        <circle cx="80" cy="80" r={rOuter} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="9" />
        <circle cx="80" cy="80" r={rInner} fill="none" stroke="rgba(74,222,128,0.12)" strokeWidth="9" />

        <circle
          cx="80"
          cy="80"
          r={rOuter}
          fill="none"
          stroke={kcal > DAILY_TARGETS.calories_cap ? "#fb923c" : "#f5f5f5"}
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={cOuter}
          strokeDashoffset={cOuter * (1 - kPct)}
          transform="rotate(-90 80 80)"
          style={{ transition: "stroke-dashoffset 0.45s cubic-bezier(0.22, 1.15, 0.36, 1)" }}
        />
        <circle
          cx="80"
          cy="80"
          r={rInner}
          fill="none"
          stroke="#4ade80"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={cInner}
          strokeDashoffset={cInner * (1 - pPct)}
          transform="rotate(-90 80 80)"
          style={{ transition: "stroke-dashoffset 0.45s cubic-bezier(0.22, 1.15, 0.36, 1)" }}
        />

        <text x="80" y="77" textAnchor="middle" fill="#f5f5f5" fontSize="17" fontWeight="700">
          {kcal}
        </text>
        <text x="80" y="93" textAnchor="middle" fill="#4ade80" fontSize="11" fontWeight="600">
          {prot}g P
        </text>
      </svg>

      <div style={{ flex: 1, minWidth: 170 }}>
        <div style={{ fontSize: "0.7rem", textTransform: "uppercase", letterSpacing: "0.14em", color: "var(--muted)", marginBottom: 8 }}>
          Toggle meals on/off (Thu Dec 31)
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {day.items.map((m) => {
            const off = disabled.includes(m.id);
            return (
              <button
                key={m.id}
                type="button"
                className="r3-toggle-row"
                style={{ opacity: off ? 0.38 : 1 }}
                onClick={() =>
                  setDisabled((prev) =>
                    prev.includes(m.id) ? prev.filter((x) => x !== m.id) : [...prev, m.id]
                  )
                }
              >
                <span style={{ textDecoration: off ? "line-through" : "none" }}>
                  {m.time || "Meal"}
                </span>
                <span style={{ fontVariantNumeric: "tabular-nums", color: off ? "var(--muted)" : "#4ade80" }}>
                  {m.calories}k · {m.protein_g}g
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   R3 #11 — Kinetic Variable Typography Progress Hero
   ============================================================================ */
export function DemoR311KineticType({ summary }: { summary: WeightProgressSummary }) {
  const [ratio, setRatio] = useState(0.5);
  const tracking = (-0.06 + ratio * 0.04).toFixed(3);
  const shift = (ratio - 0.5) * 26;

  return (
    <div
      className="r3-kinetic-hero"
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        setRatio(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)));
      }}
    >
      <div
        className="r3-kinetic-bg"
        style={{ transform: `translateX(${(-shift * 1.4).toFixed(1)}px)` }}
      >
        <span>−10</span>
        <span>−20</span>
        <span>−30</span>
        <span style={{ color: "rgba(74,222,128,0.22)" }}>−40</span>
      </div>
      <div
        className="r3-kinetic-fg"
        style={{
          letterSpacing: `${tracking}em`,
          transform: `translateX(${(shift * 0.4).toFixed(1)}px)`,
        }}
      >
        −{Math.abs(summary.total_delta_kg).toFixed(1)}
        <span style={{ fontSize: "1.4rem", color: "#4ade80", marginLeft: 8, letterSpacing: "0" }}>kg</span>
      </div>
      <div style={{ fontSize: "0.74rem", color: "var(--muted)", marginTop: 8 }}>
        Glide across · {summary.total_weeks} weeks · peak −{Math.abs(summary.peak_delta_kg).toFixed(1)} kg
      </div>
    </div>
  );
}

/* ============================================================================
   R3 #12 — Velocity Blade Array (35 precision blades with neighbor ripple)
   ============================================================================ */
export function DemoR312VelocityBlades({ points }: { points: WeightProgressPoint[] }) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(points.length - 1);
  const active = hoverIdx !== null ? points[hoverIdx] : points[points.length - 1];
  const maxMag = Math.max(4, ...points.map((p) => Math.abs(p.step_kg)));

  return (
    <div style={{ padding: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 12 }}>
        <span style={{ fontSize: "0.76rem", color: "var(--muted)" }}>
          {active.date} · Wk {active.wk.toFixed(1)}
        </span>
        <strong
          style={{
            fontSize: "1rem",
            color: active.step_kg <= 0 ? "#4ade80" : "#fb923c",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {active.step_kg > 0 ? `+${active.step_kg.toFixed(1)}` : active.step_kg.toFixed(1)} kg step
        </strong>
      </div>

      <div className="r3-blades" onPointerLeave={() => setHoverIdx(points.length - 1)}>
        <div className="r3-blades-zero" />
        {points.map((p, i) => {
          const isLoss = p.step_kg <= 0;
          const dist = hoverIdx === null ? 9 : Math.abs(i - hoverIdx);
          const boost = dist === 0 ? 1.28 : dist === 1 ? 1.12 : 1;
          const pct = Math.min(48, Math.max(5, (Math.abs(p.step_kg) / maxMag) * 46) * boost);
          return (
            <div
              key={p.date}
              className="r3-blade-col"
              onPointerEnter={() => setHoverIdx(i)}
            >
              <div
                className="r3-blade"
                style={{
                  height: `${pct}%`,
                  top: isLoss ? "50%" : undefined,
                  bottom: isLoss ? undefined : "50%",
                  background:
                    dist === 0
                      ? "#ffffff"
                      : isLoss
                        ? "rgba(74,222,128,0.78)"
                        : "rgba(251,146,60,0.78)",
                }}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================================
   R3 #13 — Interactive Cut Swap Simulator (morph daily total live)
   ============================================================================ */
export function DemoR313SwapSimulator() {
  const baseKcal = 1167; // Morning + Breakfast + Lunch on Thu Dec 31
  const baseProt = 83;
  const swaps = [
    { id: "actual", label: "Actual: Popcorn + Bar + Tea", kcal: 595, p: 28 },
    { id: "yogurt", label: "Swap A: Greek Yogurt + Berries + Bar", kcal: 360, p: 36 },
    { id: "lean", label: "Swap B: Cottage Cheese + Tea + Rice Cake", kcal: 245, p: 30 },
  ];
  const [sel, setSel] = useState(0);
  const chosen = swaps[sel];
  const totalK = baseKcal + chosen.kcal;
  const totalP = baseProt + chosen.p;
  const saved = swaps[0].kcal - chosen.kcal;

  return (
    <div style={{ padding: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 10 }}>
        <div>
          <span style={{ fontSize: "1.55rem", fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
            {totalK.toLocaleString()} kcal
          </span>
          <span style={{ color: "#4ade80", fontWeight: 600, marginLeft: 10, fontVariantNumeric: "tabular-nums" }}>
            {totalP}g P
          </span>
        </div>
        {saved > 0 && (
          <span className="fl-tag green">−{saved} kcal saved</span>
        )}
      </div>

      <div className="fl-track" style={{ height: 6, marginBottom: 14 }}>
        <div
          className="fl-fill good"
          style={{
            width: `${Math.min(100, (totalK / DAILY_TARGETS.calories_cap) * 100)}%`,
            transition: "width 0.35s cubic-bezier(0.22, 1.15, 0.36, 1)",
          }}
        />
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {swaps.map((s, i) => (
          <button
            key={s.id}
            type="button"
            className={`r3-swap-btn ${i === sel ? "active" : ""}`}
            onClick={() => setSel(i)}
          >
            <span>{s.label}</span>
            <span style={{ fontVariantNumeric: "tabular-nums", color: i === sel ? "#4ade80" : "var(--muted)" }}>
              {s.kcal}k · {s.p}g
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ============================================================================
   R3 #14 — Unified Architectural Health Snapshot Card + 2x PNG Export
   ============================================================================ */
export function DemoR314UnifiedSnapshot({ summary }: { summary: WeightProgressSummary }) {
  const pts = summary.points;
  const minD = Math.min(...pts.map((p) => p.delta_kg)) - 2;
  const spark = pts
    .map((p, i) => {
      const x = 6 + (i / Math.max(1, pts.length - 1)) * 188;
      const y = 6 + ((0 - p.delta_kg) / Math.max(1, 0 - minD)) * 44;
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  function downloadSnapshot() {
    const c = document.createElement("canvas");
    c.width = 960;
    c.height = 500;
    const ctx = c.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#050505";
    ctx.fillRect(0, 0, 960, 500);
    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, 912, 452);

    ctx.fillStyle = "#737373";
    ctx.font = "600 18px system-ui, sans-serif";
    ctx.fillText("MDHT.ME  ·  WEEKLY HEALTH SNAPSHOT", 56, 76);

    ctx.fillStyle = "#4ade80";
    ctx.font = "700 84px system-ui, sans-serif";
    ctx.fillText(`−${Math.abs(summary.total_delta_kg).toFixed(1)} kg`, 56, 184);

    ctx.fillStyle = "#a3a3a3";
    ctx.font = "500 22px system-ui, sans-serif";
    ctx.fillText(`${summary.total_weeks} weeks · ${summary.count} check-ins · 5.0× avg dieter`, 56, 224);

    ctx.fillStyle = "#ffffff";
    ctx.font = "700 40px system-ui, sans-serif";
    ctx.fillText("1,924 kcal", 56, 366);
    ctx.fillStyle = "#4ade80";
    ctx.fillText("120g protein", 340, 366);
    ctx.fillStyle = "#f5f5f5";
    ctx.fillText("−76 kcal", 660, 366);

    ctx.fillStyle = "#737373";
    ctx.font = "500 18px system-ui, sans-serif";
    ctx.fillText("COMPLETE DAYS AVG", 56, 400);
    ctx.fillText("TARGET 110–120G", 340, 400);
    ctx.fillText("VS 2,000 CAP", 660, 400);

    const a = document.createElement("a");
    a.download = "mdht-health-snapshot.png";
    a.href = c.toDataURL("image/png");
    a.click();
  }

  return (
    <div style={{ padding: 14 }}>
      <div className="r3-bento">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
          <div>
            <div style={{ fontSize: "0.66rem", color: "var(--muted)", letterSpacing: "0.14em", textTransform: "uppercase" }}>
              Relative Progress
            </div>
            <div style={{ fontSize: "1.9rem", fontWeight: 700, color: "#4ade80", letterSpacing: "-0.04em", lineHeight: 1.05, marginTop: 4 }}>
              −{Math.abs(summary.total_delta_kg).toFixed(1)} kg
            </div>
          </div>
          <svg viewBox="0 0 200 56" style={{ width: 155, height: 44 }}>
            <path d={spark} fill="none" stroke="#4ade80" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
        </div>

        <div className="r3-bento-row">
          <div>
            <small>7d Avg</small>
            <strong>1,924 kcal</strong>
          </div>
          <div>
            <small>Protein</small>
            <strong style={{ color: "#4ade80" }}>120g</strong>
          </div>
          <div>
            <small>Pace</small>
            <strong>{summary.recent_rate_wk.toFixed(2)} /w</strong>
          </div>
        </div>
      </div>

      <div className="lab-demo-bar" style={{ padding: "10px 0 0", borderTop: 0 }}>
        <span>Unified shareable card</span>
        <button type="button" className="fl-btn primary" style={{ height: 28, fontSize: "0.74rem" }} onClick={downloadSnapshot}>
          Download PNG
        </button>
      </div>
    </div>
  );
}

/* ============================================================================
   R3 #15 — Living Particle Stream (exact protein density particle field)
   ============================================================================ */
export function DemoR315ParticleStream({ days }: { days: DailyFoodLog[] }) {
  const sample = days.filter((d) => d.items.length > 0).slice(0, 4);
  const [idx, setIdx] = useState(1);
  const active = sample[idx] ?? sample[0];
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const protShare =
    active && active.total_calories > 0
      ? Math.min(0.65, (active.total_protein * 4) / active.total_calories)
      : 0.25;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const count = 64;
    const particles = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * canvas.width,
      y: 16 + Math.random() * (canvas.height - 32),
      vx: 0.7 + Math.random() * 1.4,
      r: 1.4 + Math.random() * 1.8,
      isProtein: i < Math.round(count * protShare),
    }));

    let raf = 0;
    function tick() {
      if (!ctx || !canvas) return;
      ctx.fillStyle = "rgba(6, 6, 6, 0.28)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      for (const p of particles) {
        p.x += p.vx;
        if (p.x > canvas.width + 6) p.x = -6;
        ctx.beginPath();
        ctx.arc(p.x, p.y + Math.sin(p.x * 0.03) * 3, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.isProtein ? "#4ade80" : "rgba(255,255,255,0.28)";
        ctx.fill();
      }
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [protShare]);

  return (
    <div style={{ padding: 14 }}>
      <canvas
        ref={canvasRef}
        width={440}
        height={110}
        style={{ width: "100%", height: "auto", display: "block", borderRadius: 999, border: "1px solid var(--line-strong)" }}
      />
      <div className="lab-demo-bar" style={{ padding: "10px 0 0", borderTop: 0 }}>
        <div style={{ display: "flex", gap: 4 }}>
          {sample.map((d, i) => (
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
        <span style={{ color: "#4ade80" }}>{Math.round(protShare * 100)}% emerald protein field</span>
      </div>
    </div>
  );
}

/* ============================================================================
   R3 #16 — Zero-Chrome Focus Reader (Paco Coursey / pure typography)
   ============================================================================ */
export function DemoR316FocusReader({ days }: { days: DailyFoodLog[] }) {
  const sample = days.filter((d) => d.items.length > 0).slice(0, 5);
  const [idx, setIdx] = useState(1);
  const day = sample[idx] ?? sample[0];

  return (
    <div style={{ padding: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 16 }}>
        <div style={{ fontSize: "1.1rem", fontWeight: 650, letterSpacing: "-0.02em" }}>
          {day.date}
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center", fontSize: "0.78rem" }}>
          <button
            type="button"
            className="fl-btn subtle"
            style={{ height: 24, fontSize: "0.74rem" }}
            onClick={() => setIdx((i) => (i + 1) % sample.length)}
          >
            ← Prev
          </button>
          <button
            type="button"
            className="fl-btn subtle"
            style={{ height: 24, fontSize: "0.74rem" }}
            onClick={() => setIdx((i) => (i - 1 + sample.length) % sample.length)}
          >
            Next →
          </button>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column" }}>
        {day.items.slice(0, 5).map((m) => (
          <div
            key={m.id}
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 14,
              padding: "9px 0",
              borderBottom: "1px solid var(--line)",
              fontSize: "0.84rem",
            }}
          >
            <span style={{ color: "var(--ink)" }}>{m.title}</span>
            <span style={{ color: "var(--muted)", whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>
              {m.calories} · <span style={{ color: "#4ade80" }}>{m.protein_g}g</span>
            </span>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 12, fontSize: "0.8rem", color: "var(--muted)" }}>
        <span>Total</span>
        <strong style={{ color: "var(--ink)", fontVariantNumeric: "tabular-nums" }}>
          {day.total_calories} kcal · <span style={{ color: "#4ade80" }}>{day.total_protein}g protein</span>
        </strong>
      </div>
    </div>
  );
}
