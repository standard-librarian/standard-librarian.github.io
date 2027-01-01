"use client";

import { useMemo, useState } from "react";
import type { WeightProgressPoint, WeightProgressSummary } from "@/lib/weights";
import type { DailyFoodLog } from "@/lib/daily-food-baseline";
import { PANTRY_FOODS } from "@/lib/pantry-foods";

/* ============================================================================
   R2 #16 — Braided Protein-Density River (Tufte streamgraph across 7 days)
   ============================================================================ */
export function DemoR216ProteinRiver({ days }: { days: DailyFoodLog[] }) {
  const recent = days.slice(0, 7).reverse();
  const [hoverIdx, setHoverIdx] = useState<number>(Math.max(0, recent.length - 2));

  const W = 440;
  const H = 148;
  const midY = H / 2;
  const maxK = Math.max(2200, ...recent.map((d) => d.total_calories));

  const xs = recent.map((_, i) => 22 + (i / Math.max(1, recent.length - 1)) * (W - 44));
  const halfK = recent.map((d) => Math.max(3, (d.total_calories / maxK) * 52));
  const halfP = recent.map((d) => Math.max(1.5, ((d.total_protein * 4) / maxK) * 52 * 1.45));

  function buildRibbon(radii: number[]): string {
    const top = xs.map((x, i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${(midY - radii[i]).toFixed(1)}`);
    const bot = [...xs]
      .reverse()
      .map((x, ri) => {
        const i = xs.length - 1 - ri;
        return `L${x.toFixed(1)},${(midY + radii[i]).toFixed(1)}`;
      });
    return [...top, ...bot, "Z"].join(" ");
  }

  const active = recent[hoverIdx] ?? recent[0];
  const pPct = active && active.total_calories > 0 ? Math.round(((active.total_protein * 4) / active.total_calories) * 100) : 0;

  return (
    <div style={{ padding: 14 }}>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block", background: "#060606", borderRadius: 8 }}>
        <line x1="16" y1={midY} x2={W - 16} y2={midY} stroke="rgba(255,255,255,0.08)" />
        <path d={buildRibbon(halfK)} fill="rgba(245,245,245,0.16)" stroke="rgba(245,245,245,0.35)" strokeWidth="1" />
        <path d={buildRibbon(halfP)} fill="rgba(74,222,128,0.52)" stroke="#4ade80" strokeWidth="1.2" />

        {recent.map((d, i) => (
          <g key={d.date} style={{ cursor: "pointer" }} onMouseEnter={() => setHoverIdx(i)}>
            <line
              x1={xs[i]}
              y1="14"
              x2={xs[i]}
              y2={H - 22}
              stroke={i === hoverIdx ? "rgba(255,255,255,0.35)" : "transparent"}
              strokeDasharray="2 3"
            />
            <text x={xs[i]} y={H - 8} textAnchor="middle" fill={i === hoverIdx ? "#f5f5f5" : "#737373"} fontSize="9">
              {d.date.slice(5)}
            </text>
          </g>
        ))}
      </svg>

      <div className="lab-demo-bar" style={{ padding: "8px 0 0", borderTop: 0 }}>
        <span>
          {active ? `${active.date} · ${active.total_calories} kcal · ${active.total_protein}g P (${pPct}% kcal from protein)` : ""}
        </span>
        <span>Emerald core = protein share</span>
      </div>
    </div>
  );
}

/* ============================================================================
   R2 #17 — Control-Theory Phase-Space Portrait (Δ kg vs dΔ/dt velocity)
   ============================================================================ */
export function DemoR217PhaseSpace({ points }: { points: WeightProgressPoint[] }) {
  const [cursor, setCursor] = useState(points.length - 1);

  const traj = useMemo(() => {
    return points.slice(1).map((p, i) => {
      const prev = points[i];
      const dwk = Math.max(0.5, p.wk - prev.wk);
      const vel = Math.max(-4.5, Math.min(3.0, p.step_kg / dwk)); // kg/wk
      return { date: p.date, delta: p.delta_kg, vel };
    });
  }, [points]);

  const W = 440;
  const H = 175;
  const pad = 26;
  const xOf = (d: number) => pad + ((0 - d) / 44) * (W - pad * 2); // 0 -> -44 kg left-to-right
  const yOf = (v: number) => pad + ((3.0 - v) / 7.5) * (H - pad * 2); // +3 top, -4.5 bottom

  const path = traj
    .map((t, i) => `${i === 0 ? "M" : "L"}${xOf(t.delta).toFixed(1)},${yOf(t.vel).toFixed(1)}`)
    .join(" ");
  const active = traj[Math.max(0, Math.min(traj.length - 1, cursor - 1))];

  return (
    <div style={{ padding: 14 }}>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block", background: "#060606", borderRadius: 8 }}>
        {/* Zero velocity axis (y = 0) */}
        <line x1={pad} y1={yOf(0)} x2={W - pad} y2={yOf(0)} stroke="rgba(255,255,255,0.22)" strokeDasharray="3 4" />
        <text x={W - pad} y={yOf(0) - 5} textAnchor="end" fill="#737373" fontSize="9">v = 0 (equilibrium)</text>
        <text x={pad} y="16" fill="#fb923c" fontSize="9">↑ Rebound (v &gt; 0)</text>
        <text x={pad} y={H - 8} fill="#4ade80" fontSize="9">↓ Losing (v &lt; 0) · X-axis: 0 → −44 kg drop</text>

        <path d={path} fill="none" stroke="rgba(74,222,128,0.45)" strokeWidth="1.8" />
        {traj.map((t, i) => (
          <circle
            key={t.date}
            cx={xOf(t.delta)}
            cy={yOf(t.vel)}
            r={i === cursor - 1 ? 5 : 2}
            fill={i === cursor - 1 ? "#f5f5f5" : t.vel <= 0 ? "#4ade80" : "#fb923c"}
          />
        ))}
      </svg>

      <div className="lab-demo-bar" style={{ padding: "8px 0 0", borderTop: 0 }}>
        <input
          type="range"
          min={1}
          max={points.length - 1}
          value={cursor}
          onChange={(e) => setCursor(Number(e.target.value))}
          style={{ flex: 1, accentColor: "#4ade80" }}
          aria-label="Phase space trajectory step"
        />
        {active && (
          <span style={{ fontVariantNumeric: "tabular-nums" }}>
            {active.date} · Δ {active.delta.toFixed(1)} · v {active.vel > 0 ? "+" : ""}{active.vel.toFixed(2)} kg/w
          </span>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
   R2 #18 — Pareto Efficiency Frontier Scatter (Calories vs Protein)
   ============================================================================ */
export function DemoR218ParetoFrontier({ days }: { days: DailyFoodLog[] }) {
  const dots = useMemo(() => {
    const out: { id: string; title: string; kcal: number; p: number; kind: "meal" | "pantry" }[] = [];
    for (const d of days.slice(0, 6)) {
      for (const m of d.items) {
        if (m.calories > 30) {
          out.push({ id: m.id, title: m.title, kcal: m.calories, p: m.protein_g, kind: "meal" });
        }
      }
    }
    for (const f of PANTRY_FOODS) {
      if (f.portions[0].kcal > 15) {
        out.push({ id: f.id, title: `${f.brand} ${f.name}`, kcal: f.portions[0].kcal, p: f.portions[0].p, kind: "pantry" });
      }
    }
    return out;
  }, [days]);

  const [sel, setSel] = useState(dots[0] ?? null);
  const W = 440;
  const H = 175;
  const pad = 28;
  const maxK = 800;
  const maxP = 85;
  const xOf = (k: number) => pad + (Math.min(maxK, k) / maxK) * (W - pad * 2);
  const yOf = (p: number) => H - pad - (Math.min(maxP, p) / maxP) * (H - pad * 2);

  return (
    <div style={{ padding: 14 }}>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block", background: "#060606", borderRadius: 8 }}>
        {/* Elite Cut Frontier: 10g protein per 100 kcal */}
        <polygon
          points={`${xOf(0)},${yOf(0)} ${xOf(800)},${yOf(80)} ${xOf(0)},${yOf(85)}`}
          fill="rgba(74,222,128,0.07)"
        />
        <line x1={xOf(0)} y1={yOf(0)} x2={xOf(800)} y2={yOf(80)} stroke="#4ade80" strokeDasharray="4 4" strokeWidth="1.2" />
        <text x={xOf(520)} y={yOf(66)} fill="#4ade80" fontSize="9">Elite Cut Zone (≥10g P / 100 kcal)</text>
        <text x={W - pad} y={H - 8} textAnchor="end" fill="#737373" fontSize="9">Calories (0 → 800 kcal) →</text>
        <text x={pad} y="15" fill="#737373" fontSize="9">↑ Protein (g)</text>

        {dots.map((d) => {
          const elite = d.p / (d.kcal / 100) >= 8.5;
          const active = sel?.id === d.id;
          return (
            <circle
              key={d.id}
              cx={xOf(d.kcal)}
              cy={yOf(d.p)}
              r={active ? 6 : 4}
              fill={elite ? "#4ade80" : d.kind === "pantry" ? "#60a5fa" : "#fb923c"}
              stroke={active ? "#ffffff" : "#000000"}
              strokeWidth={active ? 1.8 : 1}
              style={{ cursor: "pointer" }}
              onMouseEnter={() => setSel(d)}
            />
          );
        })}
      </svg>

      <div className="lab-demo-bar" style={{ padding: "8px 0 0", borderTop: 0 }}>
        {sel && (
          <span>
            <strong style={{ color: "var(--ink)" }}>{sel.title.slice(0, 38)}</strong> · {sel.kcal} kcal ·{" "}
            <strong style={{ color: "var(--fl-good)" }}>{sel.p}g P</strong> ({((sel.p / sel.kcal) * 100).toFixed(1)}g/100kcal)
          </span>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
   R2 #19 — Tufte Small-Multiples Meal-Slot Sparkline Matrix
   ============================================================================ */
export function DemoR219SmallMultiples() {
  const days = ["Fri 25", "Sat 26", "Sun 27", "Mon 28", "Tue 29", "Wed 30", "Thu 31"];
  const slots = [
    { name: "Morning", vals: [0, 0, 0, 288, 0, 135, 232], color: "#60a5fa" },
    { name: "Breakfast", vals: [0, 0, 0, 540, 0, 540, 545], color: "#f5f5f5" },
    { name: "Lunch", vals: [650, 0, 0, 0, 728, 460, 390], color: "#4ade80" },
    { name: "Evening / Snacks", vals: [0, 0, 0, 0, 0, 950, 595], color: "#fb923c" },
  ];
  const maxVal = 960;

  return (
    <div style={{ padding: 14, display: "flex", flexDirection: "column", gap: 10 }}>
      {slots.map((s) => {
        const pts = s.vals
          .map((v, i) => {
            const x = 6 + (i / (days.length - 1)) * 228;
            const y = 30 - (v / maxVal) * 26;
            return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
          })
          .join(" ");
        const maxSlot = Math.max(...s.vals);
        return (
          <div
            key={s.name}
            style={{
              display: "grid",
              gridTemplateColumns: "110px 1fr 64px",
              gap: 10,
              alignItems: "center",
              paddingBottom: 8,
              borderBottom: "1px solid var(--line)",
            }}
          >
            <span style={{ fontSize: "0.76rem", color: "var(--muted)" }}>{s.name}</span>
            <svg viewBox="0 0 240 34" style={{ width: "100%", height: 30, display: "block" }}>
              <line x1="6" y1="30" x2="234" y2="30" stroke="rgba(255,255,255,0.08)" />
              <path d={pts} fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" />
              {s.vals.map((v, i) => {
                if (v === 0) return null;
                const x = 6 + (i / (days.length - 1)) * 228;
                const y = 30 - (v / maxVal) * 26;
                return <circle key={i} cx={x} cy={y} r="2.6" fill={s.color} />;
              })}
            </svg>
            <span style={{ textAlign: "right", fontSize: "0.74rem", fontVariantNumeric: "tabular-nums", color: s.color }}>
              max {maxSlot}
            </span>
          </div>
        );
      })}
      <div style={{ fontSize: "0.72rem", color: "var(--muted)" }}>
        Notice: Breakfast is locked at ~540 kcal; variance concentrates in Evening / Snacks.
      </div>
    </div>
  );
}

/* ============================================================================
   R2 #20 — Live `htop` / Unicode Braille Terminal Mode
   ============================================================================ */
const SPARK_CHARS = ["▁", "▂", "▃", "▄", "▅", "▆", "▇", "█"];

export function DemoR220CliTelemetry({
  summary,
  days,
}: {
  summary: WeightProgressSummary;
  days: DailyFoodLog[];
}) {
  const [pane, setPane] = useState<"foods" | "weight">("foods");

  const weightSpark = summary.points
    .slice(-24)
    .map((p) => {
      const norm = Math.min(1, Math.max(0, Math.abs(p.delta_kg) / 42));
      return SPARK_CHARS[Math.min(7, Math.floor(norm * 8))];
    })
    .join("");

  return (
    <div style={{ padding: 14 }}>
      <div className="lab-cli">
        <div className="lab-cli-top">
          <span>mdht@cairo:~$ ./telemetry --{pane}</span>
          <div style={{ display: "flex", gap: 6 }}>
            <button
              type="button"
              className={`lab-cli-tab ${pane === "foods" ? "on" : ""}`}
              onClick={() => setPane("foods")}
            >
              [1] foods
            </button>
            <button
              type="button"
              className={`lab-cli-tab ${pane === "weight" ? "on" : ""}`}
              onClick={() => setPane("weight")}
            >
              [2] weight
            </button>
          </div>
        </div>

        {pane === "foods" ? (
          <pre className="lab-cli-pre">
{`TARGET   2000 kcal | 110-120g P | Africa/Cairo
COMPLETE [██████████████████░░] 1924 kcal (-76)  120g P (100%)
--------------------------------------------------------------
${days
  .slice(0, 5)
  .map((d) => {
    const barN = Math.min(12, Math.round((d.total_calories / 2000) * 12));
    const bar = "█".repeat(barN) + "░".repeat(12 - barN);
    return `${d.date}  [${bar}]  ${String(d.total_calories).padStart(4)} kcal  ${String(d.total_protein).padStart(3)}g P  ${d.status}`;
  })
  .join("\n")}
$ curl -s https://mdht.vercel.app/api/days?week=this | jq`}
          </pre>
        ) : (
          <pre className="lab-cli-pre">
{`MODE     PROGRESS_ONLY (zero absolutes, shift-invariant)
DROP     ${summary.total_delta_kg.toFixed(1)} kg  (peak ${summary.peak_delta_kg.toFixed(1)} kg | ${summary.total_weeks} wks)
PACE     recent ${summary.recent_rate_wk.toFixed(2)} kg/wk | net ${summary.overall_rate_wk.toFixed(2)} kg/wk | ${summary.vs_avg_ratio.toFixed(1)}x avg
CURVE    ${weightSpark}
$ curl -s https://mdht.vercel.app/api/weights | jq`}
          </pre>
        )}
      </div>
    </div>
  );
}
