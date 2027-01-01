"use client";

import { useEffect, useRef, useState } from "react";
import type { WeightProgressPoint, WeightProgressSummary } from "@/lib/weights";
import { DAILY_TARGETS, type DailyFoodLog } from "@/lib/daily-food-baseline";

/* ============================================================================
   R5 #01 — Mesh-Gradient Energy Aura Canvas (organic multi-blob glow)
   ============================================================================ */
export function DemoR501EnergyAura({ days }: { days: DailyFoodLog[] }) {
  const sample = days.filter((d) => d.items.length > 0).slice(0, 4);
  const [idx, setIdx] = useState(1);
  const d = sample[idx] ?? sample[0];
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const over = d.total_calories > DAILY_TARGETS.calories_cap;
  const pRatio = Math.min(1, d.total_protein / DAILY_TARGETS.protein_g);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let t = 0;
    function frame() {
      if (!ctx || !canvas) return;
      t += 0.015;
      const w = canvas.width;
      const h = canvas.height;
      ctx.fillStyle = "#050505";
      ctx.fillRect(0, 0, w, h);

      const blobs = [
        { x: w * (0.3 + Math.sin(t) * 0.14), y: h * (0.5 + Math.cos(t * 1.2) * 0.18), r: 120, col: `rgba(74,222,128,${0.18 + pRatio * 0.3})` },
        { x: w * (0.7 + Math.cos(t * 0.9) * 0.15), y: h * (0.48 + Math.sin(t * 1.1) * 0.18), r: 115, col: over ? "rgba(251,146,60,0.34)" : "rgba(96,165,250,0.22)" },
      ];
      for (const b of blobs) {
        const g = ctx.createRadialGradient(b.x, b.y, 10, b.x, b.y, b.r);
        g.addColorStop(0, b.col);
        g.addColorStop(1, "transparent");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }

      ctx.fillStyle = "#ffffff";
      ctx.font = "700 26px system-ui, sans-serif";
      ctx.fillText(`${d.total_calories} kcal`, 22, 68);
      ctx.fillStyle = "#4ade80";
      ctx.font = "600 15px system-ui, sans-serif";
      ctx.fillText(`${d.total_protein}g protein · ${d.date}`, 22, 92);

      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [d, over, pRatio]);

  return (
    <div style={{ padding: 14 }}>
      <canvas ref={canvasRef} width={440} height={130} style={{ width: "100%", height: "auto", borderRadius: 10, display: "block", border: "1px solid var(--line)" }} />
      <div style={{ display: "flex", gap: 4, marginTop: 10 }}>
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
   R5 #02 — Magnetic Repulsion Dot Matrix (progress curve carved in dot field)
   ============================================================================ */
export function DemoR502DotMatrix({ points }: { points: WeightProgressPoint[] }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouseRef = useRef({ x: -999, y: -999 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const cols = 28;
    const rows = 10;
    const minD = Math.min(...points.map((p) => p.delta_kg)) - 1;
    let raf = 0;

    function draw() {
      if (!ctx || !canvas) return;
      const w = canvas.width;
      const h = canvas.height;
      ctx.fillStyle = "#060606";
      ctx.fillRect(0, 0, w, h);

      for (let c = 0; c < cols; c++) {
        const ptIdx = Math.min(points.length - 1, Math.round((c / (cols - 1)) * (points.length - 1)));
        const curveRow = Math.round(((0 - points[ptIdx].delta_kg) / Math.max(1, 0 - minD)) * (rows - 1));

        for (let r = 0; r < rows; r++) {
          let bx = 18 + (c / (cols - 1)) * (w - 36);
          let by = 16 + (r / (rows - 1)) * (h - 32);

          const dx = bx - mouseRef.current.x;
          const dy = by - mouseRef.current.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 62 && dist > 0.1) {
            const push = (1 - dist / 62) * 14;
            bx += (dx / dist) * push;
            by += (dy / dist) * push;
          }

          const onCurve = Math.abs(r - curveRow) <= 0.6;
          ctx.beginPath();
          ctx.arc(bx, by, onCurve ? 3.2 : 1.7, 0, Math.PI * 2);
          ctx.fillStyle = onCurve ? "#4ade80" : dist < 62 ? "rgba(255,255,255,0.55)" : "rgba(255,255,255,0.14)";
          ctx.fill();
        }
      }
      raf = requestAnimationFrame(draw);
    }
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [points]);

  return (
    <div style={{ padding: 14 }}>
      <canvas
        ref={canvasRef}
        width={440}
        height={150}
        style={{ width: "100%", height: "auto", display: "block", borderRadius: 10, cursor: "crosshair" }}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          mouseRef.current = {
            x: ((e.clientX - r.left) / r.width) * 440,
            y: ((e.clientY - r.top) / r.height) * 150,
          };
        }}
        onPointerLeave={() => {
          mouseRef.current = { x: -999, y: -999 };
        }}
      />
    </div>
  );
}

/* ============================================================================
   R5 #03 — Liquid-Glass Specular Capsule (horizontal fluid with glare)
   ============================================================================ */
export function DemoR503LiquidCapsule() {
  const [fill, setFill] = useState(88);
  const [glare, setGlare] = useState(35);

  return (
    <div style={{ padding: 18 }}>
      <div
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setGlare(Math.round(((e.clientX - r.left) / r.width) * 100));
        }}
        style={{
          position: "relative",
          height: 54,
          borderRadius: 999,
          background: "#070707",
          border: "1px solid rgba(255,255,255,0.18)",
          overflow: "hidden",
          display: "flex",
          alignItems: "center",
          padding: "0 20px",
          justifyContent: "space-between",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            width: `${fill}%`,
            background: "linear-gradient(90deg, rgba(74,222,128,0.22), rgba(74,222,128,0.62))",
            transition: "width 0.35s cubic-bezier(0.22, 1.15, 0.36, 1)",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: `radial-gradient(120px circle at ${glare}% 15%, rgba(255,255,255,0.28), transparent 65%)`,
            pointerEvents: "none",
          }}
        />
        <span style={{ position: "relative", fontWeight: 700, fontSize: "0.95rem", fontVariantNumeric: "tabular-nums" }}>
          {Math.round((fill / 100) * DAILY_TARGETS.calories_cap)} kcal
        </span>
        <span style={{ position: "relative", fontSize: "0.76rem", color: "#dcfce7" }}>{fill}% of cap</span>
      </div>

      <input
        type="range"
        min={10}
        max={100}
        value={fill}
        onChange={(e) => setFill(Number(e.target.value))}
        style={{ width: "100%", marginTop: 12, accentColor: "#4ade80" }}
      />
    </div>
  );
}

/* ============================================================================
   R5 #04 — Tactile Elastic Pull-to-Compare (Current vs Peak Low)
   ============================================================================ */
export function DemoR504ElasticPull({ summary }: { summary: WeightProgressSummary }) {
  const [pull, setPull] = useState(0);
  const startY = useRef<number | null>(null);
  const gap = Math.abs(summary.peak_delta_kg - summary.total_delta_kg);

  return (
    <div style={{ padding: 16 }}>
      <div
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          startY.current = e.clientY;
        }}
        onPointerMove={(e) => {
          if (startY.current === null) return;
          const dy = Math.max(0, Math.min(72, e.clientY - startY.current));
          setPull(dy);
        }}
        onPointerUp={() => {
          startY.current = null;
          setPull(0);
        }}
        style={{
          borderRadius: 12,
          border: "1px solid var(--line-strong)",
          background: "#080808",
          padding: 18,
          cursor: "ns-resize",
          userSelect: "none",
          touchAction: "none",
          textAlign: "center",
          transform: `translateY(${pull * 0.35}px) scaleY(${1 + pull * 0.0012})`,
          transition: startY.current === null ? "transform 0.45s cubic-bezier(0.22, 1.45, 0.36, 1)" : "none",
        }}
      >
        <div style={{ fontSize: "0.68rem", color: "var(--muted)", letterSpacing: "0.14em", textTransform: "uppercase" }}>
          {pull > 24 ? "PEAK ALL-TIME LOW" : "PULL DOWN TO REVEAL PEAK"}
        </div>
        <div style={{ fontSize: "2.2rem", fontWeight: 700, color: "#4ade80", marginTop: 4, fontVariantNumeric: "tabular-nums" }}>
          {pull > 24 ? `−${Math.abs(summary.peak_delta_kg).toFixed(1)} kg` : `−${Math.abs(summary.total_delta_kg).toFixed(1)} kg`}
        </div>
        <div style={{ fontSize: "0.76rem", color: "var(--muted)", marginTop: 4 }}>
          {pull > 24 ? `Only ${gap.toFixed(1)} kg away from reclaiming peak` : `Reached ${summary.latest_date}`}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   R5 #05 — Harmonic Ripple Milestone Pulse (concentric rings + chime)
   ============================================================================ */
export function DemoR505RipplePulse() {
  const milestones = [
    { label: "−10 kg", date: "Feb 28", freq: 329.6 },
    { label: "−20 kg", date: "Apr 11", freq: 392.0 },
    { label: "−30 kg", date: "Jun 6", freq: 493.9 },
    { label: "−40 kg", date: "Oct 10", freq: 587.3 },
  ];
  const [active, setActive] = useState(3);
  const [pulseId, setPulseId] = useState(0);

  function trigger(i: number) {
    setActive(i);
    setPulseId((n) => n + 1);
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(milestones[i].freq, ctx.currentTime);
      g.gain.setValueAtTime(0.07, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0008, ctx.currentTime + 0.55);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.56);
    } catch {
      // ignore
    }
  }

  return (
    <div style={{ padding: 16 }}>
      <div className="r5-ripple-stage">
        <span key={pulseId} className="r5-ripple-ring" />
        <div style={{ position: "relative", zIndex: 2, textAlign: "center" }}>
          <div style={{ fontSize: "1.65rem", fontWeight: 700, color: "#4ade80" }}>{milestones[active].label}</div>
          <div style={{ fontSize: "0.76rem", color: "var(--muted)" }}>Unlocked {milestones[active].date}</div>
        </div>
      </div>
      <div style={{ display: "flex", gap: 6, justifyContent: "center", marginTop: 12 }}>
        {milestones.map((m, i) => (
          <button
            key={m.label}
            type="button"
            className={`fl-btn ${i === active ? "active" : ""}`}
            style={{ height: 28, fontSize: "0.74rem" }}
            onClick={() => trigger(i)}
          >
            {m.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ============================================================================
   R5 #06 — Dynamic Sorted Protein Leaderboard (Protein / Efficiency / Kcal)
   ============================================================================ */
export function DemoR506Leaderboard({ days }: { days: DailyFoodLog[] }) {
  const [sortBy, setSortBy] = useState<"protein" | "eff" | "kcal">("eff");
  const allMeals = days
    .slice(0, 6)
    .flatMap((d) => d.items)
    .filter((m) => m.calories > 80)
    .slice(0, 6);

  const sorted = [...allMeals].sort((a, b) => {
    if (sortBy === "protein") return b.protein_g - a.protein_g;
    if (sortBy === "kcal") return a.calories - b.calories;
    return b.protein_g / b.calories - a.protein_g / a.calories;
  });

  return (
    <div style={{ padding: 14 }}>
      <div className="fl-seg" style={{ marginBottom: 12 }}>
        {(
          [
            ["eff", "Best Ratio"],
            ["protein", "Most Protein"],
            ["kcal", "Lowest Kcal"],
          ] as const
        ).map(([k, lbl]) => (
          <button
            key={k}
            type="button"
            className={`fl-seg-btn ${sortBy === k ? "active" : ""}`}
            style={{ height: 24, fontSize: "0.72rem", padding: "0 9px" }}
            onClick={() => setSortBy(k)}
          >
            {lbl}
          </button>
        ))}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {sorted.map((m) => {
          const eff = (m.protein_g / m.calories) * 100;
          return (
            <div key={m.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, padding: "7px 10px", borderRadius: 6, background: "#060606", border: "1px solid var(--line)", fontSize: "0.78rem" }}>
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{m.title}</span>
              <span style={{ whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>
                <strong style={{ color: "#4ade80" }}>{m.protein_g}g</strong>{" "}
                <span style={{ color: "var(--muted)" }}>· {m.calories}k ({eff.toFixed(1)}/100)</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================================
   R5 #07 — Vector Magnifier Lens along Progress Curve
   ============================================================================ */
export function DemoR507CurveLens({ points }: { points: WeightProgressPoint[] }) {
  const [idx, setIdx] = useState(points.length - 1);
  const W = 440;
  const H = 148;
  const minD = Math.min(...points.map((p) => p.delta_kg)) - 2;
  const xOf = (i: number) => 16 + (i / Math.max(1, points.length - 1)) * (W - 32);
  const yOf = (d: number) => 16 + ((0 - d) / Math.max(1, 0 - minD)) * (H - 32);
  const path = points.map((p, i) => `${i === 0 ? "M" : "L"}${xOf(i).toFixed(1)},${yOf(p.delta_kg).toFixed(1)}`).join(" ");
  const pt = points[idx] ?? points[points.length - 1];
  const lx = xOf(idx);
  const ly = yOf(pt.delta_kg);

  return (
    <div style={{ padding: 14 }}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        style={{ width: "100%", height: "auto", display: "block", background: "#060606", borderRadius: 10, cursor: "crosshair" }}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const frac = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
          setIdx(Math.round(frac * (points.length - 1)));
        }}
      >
        <defs>
          <clipPath id="r5LensClip">
            <circle cx={lx} cy={ly} r="36" />
          </clipPath>
        </defs>
        <path d={path} fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="1.6" />
        {/* 2.2x magnified curve inside circular lens */}
        <g clipPath="url(#r5LensClip)">
          <circle cx={lx} cy={ly} r="36" fill="#0d120f" />
          <g transform={`translate(${lx}, ${ly}) scale(2.1) translate(${-lx}, ${-ly})`}>
            <path d={path} fill="none" stroke="#4ade80" strokeWidth="1.4" />
            <circle cx={lx} cy={ly} r="2.2" fill="#ffffff" />
          </g>
        </g>
        <circle cx={lx} cy={ly} r="36" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="1.2" />
        <text x="14" y="20" fill="#a3a3a3" fontSize="10">
          {pt.date} · {pt.delta_kg.toFixed(1)} kg (step {pt.step_kg > 0 ? "+" : ""}{pt.step_kg.toFixed(1)})
        </text>
      </svg>
    </div>
  );
}

/* ============================================================================
   R5 #08 — Soft-Body Metaball Macro Fusion (SVG gooey filter)
   ============================================================================ */
export function DemoR508Metaballs() {
  const [ratio, setRatio] = useState(72); // higher protein density pulls orbs closer into fusion
  const sep = 62 - (ratio / 100) * 44;

  return (
    <div style={{ padding: 14 }}>
      <svg viewBox="0 0 360 120" style={{ width: "100%", height: "auto", display: "block", background: "#060606", borderRadius: 10 }}>
        <defs>
          <filter id="r5Goo">
            <feGaussianBlur in="SourceGraphic" stdDeviation="9" result="blur" />
            <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" result="goo" />
            <feBlend in="SourceGraphic" in2="goo" />
          </filter>
        </defs>
        <g filter="url(#r5Goo)">
          <circle cx={180 - sep} cy="60" r="32" fill="#e5e5e5" />
          <circle cx={180 + sep} cy="60" r="30" fill="#4ade80" />
        </g>
        <text x="180" y="108" textAnchor="middle" fill="#a3a3a3" fontSize="10">
          Protein-to-Calorie Alignment: {ratio}%
        </text>
      </svg>
      <input
        type="range"
        min={10}
        max={100}
        value={ratio}
        onChange={(e) => setRatio(Number(e.target.value))}
        style={{ width: "100%", marginTop: 10, accentColor: "#4ade80" }}
      />
    </div>
  );
}

/* ============================================================================
   R5 #09 — Tactile Spring Target Stepper (Rauno-style crisp micro-interaction)
   ============================================================================ */
export function DemoR509TactileStepper() {
  const [kcalCap, setKcalCap] = useState(2000);
  const [bump, setBump] = useState(false);

  function step(delta: number) {
    setKcalCap((v) => Math.max(1400, Math.min(2800, v + delta)));
    setBump(true);
    setTimeout(() => setBump(false), 120);
  }

  return (
    <div style={{ padding: 20, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
      <button type="button" className="r5-step-circle" onClick={() => step(-50)}>−</button>
      <div style={{ textAlign: "center" }}>
        <div style={{ fontSize: "0.66rem", color: "var(--muted)", letterSpacing: "0.14em", textTransform: "uppercase" }}>
          Daily Cap
        </div>
        <div
          style={{
            fontSize: "2.2rem",
            fontWeight: 700,
            fontVariantNumeric: "tabular-nums",
            transform: bump ? "scale(1.09)" : "scale(1)",
            transition: "transform 0.14s cubic-bezier(0.22, 1.5, 0.36, 1)",
          }}
        >
          {kcalCap.toLocaleString()}
        </div>
        <div style={{ fontSize: "0.74rem", color: "#4ade80" }}>kcal / day</div>
      </div>
      <button type="button" className="r5-step-circle" onClick={() => step(50)}>+</button>
    </div>
  );
}

/* ============================================================================
   R5 #10 — Momentum Drift Starfield (speed = your actual weekly rate)
   ============================================================================ */
export function DemoR510MomentumDrift({ summary }: { summary: WeightProgressSummary }) {
  const [mode, setMode] = useState<"recent" | "overall" | "avg">("recent");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const speed = mode === "recent" ? 3.8 : mode === "overall" ? 2.0 : 0.45;
  const label =
    mode === "recent"
      ? `Recent Pace: ${summary.recent_rate_wk.toFixed(2)} kg/wk`
      : mode === "overall"
        ? `Overall Pace: ${summary.overall_rate_wk.toFixed(2)} kg/wk`
        : "Avg Dieter: −0.15 kg/wk";

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const stars = Array.from({ length: 54 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      z: 0.4 + Math.random() * 1.1,
    }));

    let raf = 0;
    function tick() {
      if (!ctx || !canvas) return;
      ctx.fillStyle = "rgba(5,5,5,0.3)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      for (const s of stars) {
        s.x -= speed * s.z;
        if (s.x < 0) {
          s.x = canvas.width;
          s.y = Math.random() * canvas.height;
        }
        ctx.fillStyle = s.z > 1.1 ? "#4ade80" : "rgba(255,255,255,0.45)";
        ctx.fillRect(s.x, s.y, 2 + speed * s.z * 2.2, 1.5);
      }
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [speed]);

  return (
    <div style={{ padding: 14 }}>
      <canvas ref={canvasRef} width={440} height={110} style={{ width: "100%", height: "auto", display: "block", borderRadius: 10, border: "1px solid var(--line)" }} />
      <div className="lab-demo-bar" style={{ padding: "10px 0 0", borderTop: 0 }}>
        <div className="fl-seg">
          {(["recent", "overall", "avg"] as const).map((m) => (
            <button
              key={m}
              type="button"
              className={`fl-seg-btn ${mode === m ? "active" : ""}`}
              style={{ height: 24, fontSize: "0.7rem", padding: "0 8px" }}
              onClick={() => setMode(m)}
            >
              {m === "recent" ? "Recent" : m === "overall" ? "Overall" : "Avg Dieter"}
            </button>
          ))}
        </div>
        <span style={{ color: "#4ade80" }}>{label}</span>
      </div>
    </div>
  );
}
