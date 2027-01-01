"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { WeightProgressPoint, WeightProgressSummary } from "@/lib/weights";
import { DAILY_TARGETS, type DailyFoodLog } from "@/lib/daily-food-baseline";

function playSubtleTick(
  ctxRef: React.MutableRefObject<AudioContext | null>,
  freq = 920,
  volume = 0.045
) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!ctxRef.current) ctxRef.current = new AudioCtx();
    const ctx = ctxRef.current;
    if (ctx.state === "suspended") ctx.resume();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(180, ctx.currentTime + 0.018);
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0008, ctx.currentTime + 0.02);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.022);
  } catch {
    // ignore
  }
}

/* ============================================================================
   R3 #01 — Unified Precision Vernier Chart Scrubber (Apple Stocks × Rauno)
   ============================================================================ */
export function DemoR301UnifiedVernierChart({ points }: { points: WeightProgressPoint[] }) {
  const [idx, setIdx] = useState(points.length - 1);
  const [sound, setSound] = useState(true);
  const audioRef = useRef<AudioContext | null>(null);
  const pt = points[idx] ?? points[points.length - 1];

  const W = 460;
  const H = 138;
  const padX = 14;
  const padY = 16;
  const minD = Math.min(...points.map((p) => p.delta_kg)) - 2;

  const xOf = (i: number) => padX + (i / Math.max(1, points.length - 1)) * (W - padX * 2);
  const yOf = (d: number) => padY + ((0 - d) / Math.max(1, 0 - minD)) * (H - padY * 2);

  const linePath = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${xOf(i).toFixed(1)},${yOf(p.delta_kg).toFixed(1)}`)
    .join(" ");
  const activePath = points
    .slice(0, idx + 1)
    .map((p, i) => `${i === 0 ? "M" : "L"}${xOf(i).toFixed(1)},${yOf(p.delta_kg).toFixed(1)}`)
    .join(" ");
  const areaPath = `${activePath} L${xOf(idx).toFixed(1)},${(H - padY).toFixed(1)} L${xOf(0).toFixed(1)},${(H - padY).toFixed(1)} Z`;

  function scrubTo(next: number) {
    const clamped = Math.max(0, Math.min(points.length - 1, next));
    if (clamped !== idx) {
      setIdx(clamped);
      if (sound) {
        playSubtleTick(audioRef, points[clamped]?.is_new_low ? 1320 : 840, 0.04);
      }
    }
  }

  return (
    <div style={{ padding: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 10 }}>
        <div>
          <div style={{ fontSize: "0.7rem", color: "var(--muted)", letterSpacing: "0.12em", textTransform: "uppercase" }}>
            {pt.date} · Week {pt.wk.toFixed(1)}
          </div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginTop: 2 }}>
            <span style={{ fontSize: "1.95rem", fontWeight: 700, letterSpacing: "-0.04em", fontVariantNumeric: "tabular-nums" }}>
              {pt.delta_kg === 0 ? "0.0 kg" : `−${Math.abs(pt.delta_kg).toFixed(1)} kg`}
            </span>
            <span style={{ fontSize: "0.8rem", fontWeight: 600, color: pt.step_kg <= 0 ? "#4ade80" : "#fb923c", fontVariantNumeric: "tabular-nums" }}>
              {pt.step_kg > 0 ? `+${pt.step_kg.toFixed(1)}` : pt.step_kg.toFixed(1)} kg
            </span>
          </div>
        </div>
        <button
          type="button"
          className="fl-btn subtle"
          style={{ height: 26, fontSize: "0.72rem" }}
          onClick={() => setSound((s) => !s)}
        >
          {sound ? "Tick: On" : "Tick: Off"}
        </button>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block" }}>
        <defs>
          <linearGradient id="r3VernierGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4ade80" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#4ade80" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={linePath} fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="1.6" />
        <path d={areaPath} fill="url(#r3VernierGrad)" />
        <path d={activePath} fill="none" stroke="#f5f5f5" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        <line
          x1={xOf(idx)}
          y1={padY}
          x2={xOf(idx)}
          y2={H - padY}
          stroke="rgba(74,222,128,0.45)"
          strokeDasharray="2 3"
        />
        <circle cx={xOf(idx)} cy={yOf(pt.delta_kg)} r="7" fill="rgba(74,222,128,0.22)" />
        <circle cx={xOf(idx)} cy={yOf(pt.delta_kg)} r="3.8" fill="#4ade80" stroke="#000" strokeWidth="1.6" />
      </svg>

      {/* Fused precision ruler scrubber directly under curve */}
      <div
        className="r3-ruler"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          const r = e.currentTarget.getBoundingClientRect();
          scrubTo(Math.round(((e.clientX - r.left) / r.width) * (points.length - 1)));
        }}
        onPointerMove={(e) => {
          if (e.buttons !== 1) return;
          const r = e.currentTarget.getBoundingClientRect();
          scrubTo(Math.round(((e.clientX - r.left) / r.width) * (points.length - 1)));
        }}
      >
        {points.map((p, i) => {
          const dist = Math.abs(i - idx);
          const h = dist === 0 ? 28 : dist === 1 ? 20 : dist === 2 ? 15 : p.is_new_low ? 12 : 8;
          return (
            <span
              key={p.date}
              className="r3-ruler-tick"
              style={{
                height: h,
                background:
                  dist === 0
                    ? "#4ade80"
                    : dist <= 2
                      ? "rgba(255,255,255,0.65)"
                      : p.is_new_low
                        ? "rgba(74,222,128,0.35)"
                        : "rgba(255,255,255,0.16)",
              }}
            />
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================================
   R3 #02 — Fluid Glass Macro Orbs (Lusion × Apple Liquid Glass)
   ============================================================================ */
export function DemoR302FluidOrbs({ days }: { days: DailyFoodLog[] }) {
  const sample = days.filter((d) => d.items.length > 0).slice(0, 5);
  const [idx, setIdx] = useState(1);
  const active = sample[idx] ?? sample[0];
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const kTarget = Math.min(1.08, (active?.total_calories ?? 0) / DAILY_TARGETS.calories_cap);
  const pTarget = Math.min(1.08, (active?.total_protein ?? 0) / DAILY_TARGETS.protein_g);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let t = 0;
    let kCur = kTarget;
    let pCur = pTarget;
    let slosh = 0.6;

    function drawOrb(
      cx: number,
      cy: number,
      r: number,
      fill: number,
      hueA: string,
      hueB: string,
      mainText: string,
      subText: string
    ) {
      if (!ctx) return;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.clip();

      // Deep dark interior
      const bg = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
      bg.addColorStop(0, "#141414");
      bg.addColorStop(1, "#030303");
      ctx.fillStyle = bg;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

      // Two layered organic sine waves
      const clamped = Math.max(0.03, Math.min(0.98, fill));
      const baseY = cy + r - clamped * r * 2;
      const amp = 4.5 + slosh * 7;

      // Back wave
      ctx.beginPath();
      ctx.moveTo(cx - r, cy + r);
      for (let x = -r; x <= r; x += 4) {
        const y = baseY + Math.sin(x * 0.045 - t * 2.1 + 1.2) * (amp * 0.75);
        ctx.lineTo(cx + x, y);
      }
      ctx.lineTo(cx + r, cy + r);
      ctx.closePath();
      ctx.fillStyle = hueB;
      ctx.fill();

      // Front luminous wave
      ctx.beginPath();
      ctx.moveTo(cx - r, cy + r);
      for (let x = -r; x <= r; x += 4) {
        const y = baseY + Math.sin(x * 0.05 + t * 2.7) * amp + Math.cos(x * 0.03 - t * 1.4) * 2;
        ctx.lineTo(cx + x, y);
      }
      ctx.lineTo(cx + r, cy + r);
      ctx.closePath();
      const lg = ctx.createLinearGradient(0, baseY - 12, 0, cy + r);
      lg.addColorStop(0, hueA);
      lg.addColorStop(1, hueB);
      ctx.fillStyle = lg;
      ctx.fill();

      // Specular glass highlight arc
      ctx.beginPath();
      ctx.arc(cx - r * 0.28, cy - r * 0.34, r * 0.55, Math.PI * 1.1, Math.PI * 1.55);
      ctx.strokeStyle = "rgba(255,255,255,0.28)";
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      ctx.stroke();

      // Crisp centered readout
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.font = "700 20px system-ui, sans-serif";
      ctx.fillText(mainText, cx, cy + 4);
      ctx.fillStyle = "rgba(255,255,255,0.68)";
      ctx.font = "500 10.5px system-ui, sans-serif";
      ctx.fillText(subText, cx, cy + 20);

      ctx.restore();

      // Glass rim
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(255,255,255,0.18)";
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    function frame() {
      if (!ctx || !canvas) return;
      t += 0.036;
      const dk = kTarget - kCur;
      const dp = pTarget - pCur;
      kCur += dk * 0.08;
      pCur += dp * 0.08;
      slosh = Math.max(0.15, slosh * 0.94 + (Math.abs(dk) + Math.abs(dp)) * 1.8);

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      drawOrb(
        118,
        96,
        78,
        kCur,
        kTarget > 1 ? "rgba(251,146,60,0.78)" : "rgba(245,245,245,0.42)",
        kTarget > 1 ? "rgba(194,65,12,0.38)" : "rgba(255,255,255,0.12)",
        `${active?.total_calories ?? 0}`,
        "KCAL / 2,000"
      );
      drawOrb(
        336,
        96,
        78,
        pCur,
        "rgba(74,222,128,0.76)",
        "rgba(22,163,74,0.28)",
        `${active?.total_protein ?? 0}g`,
        "PROTEIN / 120G"
      );
      raf = requestAnimationFrame(frame);
    }

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [kTarget, pTarget, active]);

  return (
    <div style={{ padding: 14 }}>
      <canvas ref={canvasRef} width={454} height={192} style={{ width: "100%", height: "auto", display: "block" }} />
      <div className="lab-demo-bar" style={{ padding: "8px 0 0", borderTop: 0 }}>
        <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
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
        <span>Liquid surge on switch</span>
      </div>
    </div>
  );
}

/* ============================================================================
   R3 #03 — Ambient "Play Your Year" Kinetic Curve + Warm Synth Pad
   ============================================================================ */
export function DemoR303AmbientPlayback({ points }: { points: WeightProgressPoint[] }) {
  const [playing, setPlaying] = useState(false);
  const [step, setStep] = useState(points.length - 1);
  const timerRef = useRef<number | null>(null);

  function stop() {
    if (timerRef.current) window.clearInterval(timerRef.current);
    timerRef.current = null;
    setPlaying(false);
  }

  function start() {
    stop();
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    setPlaying(true);
    setStep(0);
    let i = 0;

    // Warm Cmaj9 ambient scale
    const notes = [196.0, 220.0, 246.94, 293.66, 329.63, 392.0, 440.0, 493.88, 587.33];

    timerRef.current = window.setInterval(() => {
      if (i >= points.length) {
        stop();
        return;
      }
      setStep(i);
      const p = points[i];
      const norm = Math.min(1, Math.abs(p.delta_kg) / 42);
      const freq = notes[Math.min(notes.length - 1, Math.floor(norm * notes.length))];

      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc2.type = "triangle";
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      osc2.frequency.setValueAtTime(freq * 1.5, ctx.currentTime); // warm fifth
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(p.is_new_low ? 1400 : 650, ctx.currentTime);

      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.06, ctx.currentTime + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0008, ctx.currentTime + 0.28);

      osc.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc2.start();
      osc.stop(ctx.currentTime + 0.3);
      osc2.stop(ctx.currentTime + 0.3);
      i++;
    }, 135);
  }

  useEffect(() => () => stop(), []);

  const W = 440;
  const H = 120;
  const minD = Math.min(...points.map((p) => p.delta_kg)) - 2;
  const xOf = (i: number) => 12 + (i / Math.max(1, points.length - 1)) * (W - 24);
  const yOf = (d: number) => 14 + ((0 - d) / Math.max(1, 0 - minD)) * (H - 28);
  const drawn = points
    .slice(0, step + 1)
    .map((p, i) => `${i === 0 ? "M" : "L"}${xOf(i).toFixed(1)},${yOf(p.delta_kg).toFixed(1)}`)
    .join(" ");
  const cur = points[step] ?? points[points.length - 1];

  return (
    <div style={{ padding: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
        <button
          type="button"
          className={`fl-btn ${playing ? "active" : "primary"}`}
          style={{ height: 30, fontSize: "0.78rem" }}
          onClick={playing ? stop : start}
        >
          {playing ? "■ Pause" : "▶ Play 48 Weeks"}
        </button>
        <div style={{ fontVariantNumeric: "tabular-nums", fontSize: "0.86rem" }}>
          <span style={{ color: "var(--muted)" }}>{cur.date}</span>{" "}
          <strong style={{ color: "#4ade80", marginLeft: 8 }}>{cur.delta_kg.toFixed(1)} kg</strong>
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block", background: "#050505", borderRadius: 8 }}>
        <path
          d={points.map((p, i) => `${i === 0 ? "M" : "L"}${xOf(i).toFixed(1)},${yOf(p.delta_kg).toFixed(1)}`).join(" ")}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="1.5"
        />
        <path d={drawn} fill="none" stroke="#4ade80" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={xOf(step)} cy={yOf(cur.delta_kg)} r="9" fill="rgba(74,222,128,0.24)" />
        <circle cx={xOf(step)} cy={yOf(cur.delta_kg)} r="3.8" fill="#ffffff" />
      </svg>
    </div>
  );
}

/* ============================================================================
   R3 #04 — Interactive Focus-Dimming Sankey Ribbon
   ============================================================================ */
export function DemoR304FocusSankey() {
  const meals = [
    { id: "bf", name: "Breakfast", kcal: 540, p: 33, color: "#93c5fd" },
    { id: "ln", name: "Lunch", kcal: 460, p: 47, color: "#4ade80" },
    { id: "sn", name: "Snacks & Drinks", kcal: 665, p: 22, color: "#fcd34d" },
    { id: "dn", name: "Dinner", kcal: 420, p: 26, color: "#d8b4fe" },
  ];
  const [focus, setFocus] = useState<string | null>("ln");
  const totalK = meals.reduce((a, m) => a + m.kcal, 0);
  const totalP = meals.reduce((a, m) => a + m.p, 0);

  let ly = 14;
  let ryP = 14;
  let ryO = 96;
  const activeMeal = meals.find((m) => m.id === focus) ?? null;

  return (
    <div style={{ padding: 14 }}>
      <svg viewBox="0 0 440 176" style={{ width: "100%", height: "auto", display: "block" }}>
        {meals.map((m) => {
          const hL = Math.max(14, (m.kcal / totalK) * 136);
          const hP = Math.max(6, (m.p / totalP) * 66);
          const hO = Math.max(6, ((m.kcal - m.p * 4) / (totalK - totalP * 4)) * 68);
          const y0 = ly;
          const p0 = ryP;
          const o0 = ryO;
          ly += hL + 6;
          ryP += hP + 2;
          ryO += hO + 2;

          const dimmed = focus !== null && focus !== m.id;
          return (
            <g
              key={m.id}
              style={{ cursor: "pointer", transition: "opacity 0.2s ease" }}
              opacity={dimmed ? 0.14 : 1}
              onMouseEnter={() => setFocus(m.id)}
              onClick={() => setFocus(focus === m.id ? null : m.id)}
            >
              <rect x="92" y={y0} width="7" height={hL} rx="2" fill={m.color} />
              <text x="84" y={y0 + hL / 2 + 4} textAnchor="end" fill="#e5e5e5" fontSize="10.5" fontWeight={focus === m.id ? 700 : 400}>
                {m.name}
              </text>
              <path
                d={`M99,${y0 + hP / 2} C210,${y0 + hP / 2} 225,${p0 + hP / 2} 330,${p0 + hP / 2}`}
                fill="none"
                stroke="#4ade80"
                strokeWidth={Math.max(2.5, hP * 0.72)}
                opacity="0.72"
              />
              <path
                d={`M99,${y0 + hL - hO / 2} C210,${y0 + hL - hO / 2} 225,${o0 + hO / 2} 330,${o0 + hO / 2}`}
                fill="none"
                stroke={m.color}
                strokeWidth={Math.max(2, hO * 0.52)}
                opacity="0.34"
              />
            </g>
          );
        })}

        <rect x="330" y="14" width="8" height="72" rx="3" fill="#4ade80" />
        <text x="346" y="45" fill="#4ade80" fontSize="11" fontWeight="700">Protein</text>
        <text x="346" y="60" fill="#a3a3a3" fontSize="10">{totalP}g total</text>

        <rect x="330" y="96" width="8" height="70" rx="3" fill="rgba(255,255,255,0.4)" />
        <text x="346" y="127" fill="#f5f5f5" fontSize="11" fontWeight="600">Carbs &amp; Fat</text>
        <text x="346" y="142" fill="#a3a3a3" fontSize="10">{totalK - totalP * 4} kcal</text>
      </svg>

      <div className="lab-demo-bar" style={{ padding: "8px 0 0", borderTop: 0 }}>
        {activeMeal ? (
          <span>
            <strong style={{ color: "var(--ink)" }}>{activeMeal.name}</strong> delivers{" "}
            <strong style={{ color: "#4ade80" }}>{Math.round((activeMeal.p / totalP) * 100)}% of daily protein</strong>{" "}
            ({activeMeal.p}g) for {Math.round((activeMeal.kcal / totalK) * 100)}% of calories ({activeMeal.kcal} kcal)
          </span>
        ) : (
          <span>Hover or click any meal to isolate its flow</span>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
   R3 #05 — Elevated Monochrome Receipt (Dark / Paper + Day / 7d + 2x PNG)
   ============================================================================ */
export function DemoR305ProReceipt({ days }: { days: DailyFoodLog[] }) {
  const [darkPaper, setDarkPaper] = useState(true);
  const [scope, setScope] = useState<"day" | "week">("day");
  const day = days.find((d) => d.date === "2026-12-31") ?? days[0];

  function exportPng() {
    const w = 640;
    const rows =
      scope === "day"
        ? day.items.map((it) => ({ left: it.title, right: `${it.calories}k · ${it.protein_g}g` }))
        : days.slice(0, 6).map((d) => ({ left: `${d.date} (${d.status})`, right: `${d.total_calories}k · ${d.total_protein}g` }));
    const h = 300 + rows.length * 42;
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = darkPaper ? "#0b0b0b" : "#f6f4ee";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = darkPaper ? "rgba(255,255,255,0.16)" : "rgba(0,0,0,0.2)";
    ctx.strokeRect(18, 18, w - 36, h - 36);

    ctx.fillStyle = darkPaper ? "#f5f5f5" : "#111111";
    ctx.font = "700 24px monospace";
    ctx.fillText(scope === "day" ? `MDHT.ME // ${day.date}` : "MDHT.ME // LATEST 7 DAYS", 42, 68);
    ctx.fillStyle = darkPaper ? "#737373" : "#555555";
    ctx.font = "15px monospace";
    ctx.fillText("TARGET 2,000 KCAL  ·  110–120G PROTEIN  ·  CAIRO", 42, 98);

    let y = 148;
    for (const r of rows) {
      ctx.fillStyle = darkPaper ? "#e5e5e5" : "#111111";
      ctx.font = "15px monospace";
      const lbl = r.left.length > 36 ? r.left.slice(0, 35) + "…" : r.left;
      ctx.fillText(lbl, 42, y);
      ctx.fillStyle = darkPaper ? "#4ade80" : "#15803d";
      ctx.textAlign = "right";
      ctx.fillText(r.right, w - 42, y);
      ctx.textAlign = "left";
      y += 42;
    }

    ctx.fillStyle = darkPaper ? "#ffffff" : "#000000";
    ctx.font = "700 20px monospace";
    const summaryLine =
      scope === "day"
        ? `TOTAL  ${day.total_calories} KCAL   ${day.total_protein}G PROTEIN`
        : "COMPLETE AVG  1,924 KCAL (-76)   120G PROTEIN";
    ctx.fillText(summaryLine, 42, y + 36);

    const a = document.createElement("a");
    a.download = `mdht-${scope}-${day.date}.png`;
    a.href = c.toDataURL("image/png");
    a.click();
  }

  return (
    <div style={{ padding: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
        <div className="fl-seg">
          <button type="button" className={`fl-seg-btn ${scope === "day" ? "active" : ""}`} onClick={() => setScope("day")}>
            Single Day
          </button>
          <button type="button" className={`fl-seg-btn ${scope === "week" ? "active" : ""}`} onClick={() => setScope("week")}>
            7-Day Summary
          </button>
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          <button type="button" className="fl-btn" style={{ height: 28, fontSize: "0.72rem" }} onClick={() => setDarkPaper((v) => !v)}>
            {darkPaper ? "Paper mode" : "Dark mode"}
          </button>
          <button type="button" className="fl-btn primary" style={{ height: 28, fontSize: "0.72rem" }} onClick={exportPng}>
            Export PNG
          </button>
        </div>
      </div>

      <div className={`r3-receipt ${darkPaper ? "dark" : "paper"}`}>
        <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, marginBottom: 6 }}>
          <span>{scope === "day" ? `MDHT.ME / ${day.date}` : "MDHT.ME / LATEST 7D"}</span>
          <span style={{ color: darkPaper ? "#4ade80" : "#15803d" }}>ON PLAN</span>
        </div>
        <div className="r3-receipt-sep" />
        {(scope === "day" ? day.items : days.slice(0, 5)).map((item, i) => {
          const isDay = "title" in item;
          return (
            <div key={i} className="r3-receipt-line">
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "68%" }}>
                {isDay ? item.title : `${item.date} · ${item.status}`}
              </span>
              <span style={{ fontVariantNumeric: "tabular-nums" }}>
                {isDay ? `${item.calories}k · ${item.protein_g}g` : `${item.total_calories}k · ${item.total_protein}g`}
              </span>
            </div>
          );
        })}
        <div className="r3-receipt-sep" />
        <div className="r3-receipt-line" style={{ fontWeight: 700 }}>
          <span>{scope === "day" ? "TOTAL" : "COMPLETE AVG"}</span>
          <span style={{ color: darkPaper ? "#4ade80" : "#15803d" }}>
            {scope === "day" ? `${day.total_calories} kcal · ${day.total_protein}g P` : "1,924 kcal · 120g P"}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   R3 #06 — Magnetic Spring Day Dock (Rauno / macOS Dock Magnification)
   ============================================================================ */
export function DemoR306MagneticDock({ days }: { days: DailyFoodLog[] }) {
  const week = days.slice(0, 7).reverse();
  const [hoverX, setHoverX] = useState<number | null>(null);
  const [selected, setSelected] = useState(week.length - 2);
  const active = week[selected] ?? week[0];

  return (
    <div style={{ padding: 16 }}>
      <div style={{ marginBottom: 14, minHeight: 42 }}>
        <div style={{ fontSize: "0.7rem", color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.14em" }}>
          {active?.date} · {active?.status.replace("_", " ")}
        </div>
        <div style={{ fontSize: "1.15rem", fontWeight: 700, marginTop: 2, fontVariantNumeric: "tabular-nums" }}>
          {active?.total_calories.toLocaleString()} kcal ·{" "}
          <span style={{ color: "#4ade80" }}>{active?.total_protein}g protein</span>
        </div>
      </div>

      <div
        className="r3-dock"
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setHoverX((e.clientX - r.left) / r.width);
        }}
        onPointerLeave={() => setHoverX(null)}
      >
        {week.map((d, i) => {
          const center = (i + 0.5) / week.length;
          const dist = hoverX === null ? 1 : Math.abs(hoverX - center) * week.length;
          const boost = dist < 1.8 ? Math.cos((dist / 1.8) * (Math.PI / 2)) : 0;
          const scale = 1 + boost * 0.36;
          const lift = -boost * 10;
          const pPct = Math.min(100, Math.round((d.total_protein / DAILY_TARGETS.protein_g) * 100));

          return (
            <button
              key={d.date}
              type="button"
              className={`r3-dock-item ${i === selected ? "active" : ""}`}
              style={{ transform: `translateY(${lift.toFixed(1)}px) scale(${scale.toFixed(3)})` }}
              onClick={() => setSelected(i)}
            >
              <svg viewBox="0 0 36 36" width="32" height="32">
                <circle cx="18" cy="18" r="14" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="3" />
                <circle
                  cx="18"
                  cy="18"
                  r="14"
                  fill="none"
                  stroke="#4ade80"
                  strokeWidth="3"
                  strokeDasharray={`${(pPct / 100) * 88} 88`}
                  transform="rotate(-90 18 18)"
                />
                <text x="18" y="21" textAnchor="middle" fill="#f5f5f5" fontSize="9.5" fontWeight="600">
                  {d.date.slice(8)}
                </text>
              </svg>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================================
   R3 #07 — Apple Wallet Stacked Day Passes (depth parallax + spring fan)
   ============================================================================ */
export function DemoR307WalletStack({ days }: { days: DailyFoodLog[] }) {
  const stack = days.filter((d) => d.items.length > 0).slice(0, 4);
  const [front, setFront] = useState(0);

  return (
    <div style={{ padding: 16 }}>
      <div className="r3-wallet">
        {stack.map((d, i) => {
          const order = (i - front + stack.length) % stack.length;
          const isFront = order === 0;
          return (
            <div
              key={d.date}
              className={`r3-wallet-card ${isFront ? "front" : ""}`}
              style={{
                transform: `translateY(${order * 24}px) scale(${1 - order * 0.045})`,
                zIndex: stack.length - order,
                opacity: 1 - order * 0.16,
              }}
              onClick={() => setFront(i)}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong>{d.date}</strong>
                <span style={{ color: "#4ade80", fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
                  {d.total_calories} kcal · {d.total_protein}g P
                </span>
              </div>
              {isFront && (
                <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 5 }}>
                  {d.items.slice(0, 3).map((m) => (
                    <div key={m.id} style={{ display: "flex", justifyContent: "space-between", fontSize: "0.76rem", color: "var(--muted)" }}>
                      <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "70%" }}>
                        {m.title}
                      </span>
                      <span style={{ fontVariantNumeric: "tabular-nums" }}>{m.calories}k</span>
                    </div>
                  ))}
                  {d.items.length > 3 && (
                    <span style={{ fontSize: "0.7rem", color: "var(--muted)" }}>+{d.items.length - 3} more meals</span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div style={{ fontSize: "0.72rem", color: "var(--muted)", textAlign: "center", marginTop: 6 }}>
        Tap any pass behind to bring it forward
      </div>
    </div>
  );
}

/* ============================================================================
   R3 #08 — Glass Curtain Comparison Blade (Avg Dieter vs Your Curve)
   ============================================================================ */
export function DemoR308ComparisonCurtain({ summary }: { summary: WeightProgressSummary }) {
  const [split, setSplit] = useState(56);
  const { points } = summary;

  const W = 440;
  const H = 152;
  const pad = 16;
  const minD = Math.min(...points.map((p) => p.delta_kg)) - 3;
  const xOf = (i: number) => pad + (i / Math.max(1, points.length - 1)) * (W - pad * 2);
  const yOf = (d: number) => pad + ((0 - d) / Math.max(1, 0 - minD)) * (H - pad * 2);

  const actualPath = useMemo(
    () => points.map((p, i) => `${i === 0 ? "M" : "L"}${xOf(i).toFixed(1)},${yOf(p.delta_kg).toFixed(1)}`).join(" "),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [points]
  );

  const avgPath = useMemo(() => {
    return points
      .map((p, i) => {
        const loss = -10.2 * (1 - Math.exp(-p.wk / 10.5));
        const regain = p.wk > 20 ? 0.115 * (p.wk - 20) : 0;
        const d = Math.min(0, loss + regain);
        return `${i === 0 ? "M" : "L"}${xOf(i).toFixed(1)},${yOf(d).toFixed(1)}`;
      })
      .join(" ");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [points]);

  const splitX = (split / 100) * W;

  return (
    <div style={{ padding: 14 }}>
      <div
        style={{ position: "relative", cursor: "ew-resize", userSelect: "none", touchAction: "none" }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          const r = e.currentTarget.getBoundingClientRect();
          setSplit(Math.max(8, Math.min(92, ((e.clientX - r.left) / r.width) * 100)));
        }}
        onPointerMove={(e) => {
          if (e.buttons !== 1) return;
          const r = e.currentTarget.getBoundingClientRect();
          setSplit(Math.max(8, Math.min(92, ((e.clientX - r.left) / r.width) * 100)));
        }}
      >
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block", background: "#060606", borderRadius: 8 }}>
          <defs>
            <clipPath id="r3Left">
              <rect x="0" y="0" width={splitX} height={H} />
            </clipPath>
            <clipPath id="r3Right">
              <rect x={splitX} y="0" width={W - splitX} height={H} />
            </clipPath>
          </defs>

          {/* Left side: Avg Dieter */}
          <g clipPath="url(#r3Left)">
            <path d={avgPath} fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="2.2" />
            <text x="14" y="24" fill="#a3a3a3" fontSize="10" fontWeight="600">AVG DIETER (−7.5 kg)</text>
          </g>

          {/* Right side: Actual luminous progress */}
          <g clipPath="url(#r3Right)">
            <path d={avgPath} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="1.2" strokeDasharray="3 4" />
            <path d={actualPath} fill="none" stroke="#4ade80" strokeWidth="2.6" strokeLinecap="round" />
            <text x={W - 14} y={H - 12} textAnchor="end" fill="#4ade80" fontSize="10.5" fontWeight="700">
              YOU ({summary.total_delta_kg.toFixed(1)} kg · {summary.vs_avg_ratio.toFixed(1)}×)
            </text>
          </g>

          {/* Glass divider handle */}
          <line x1={splitX} y1="0" x2={splitX} y2={H} stroke="rgba(255,255,255,0.75)" strokeWidth="1.5" />
          <circle cx={splitX} cy={H / 2} r="9" fill="#0c0c0c" stroke="#f5f5f5" strokeWidth="1.5" />
          <text x={splitX} y={H / 2 + 3.5} textAnchor="middle" fill="#f5f5f5" fontSize="9">↔</text>
        </svg>
      </div>
      <div className="lab-demo-bar" style={{ padding: "8px 0 0", borderTop: 0 }}>
        <span>Drag glass blade left/right to compare</span>
        <strong style={{ color: "#4ade80" }}>{summary.vs_avg_ratio.toFixed(1)}× gap</strong>
      </div>
    </div>
  );
}
