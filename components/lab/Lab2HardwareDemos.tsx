"use client";

import { useEffect, useRef, useState } from "react";
import type { WeightProgressPoint } from "@/lib/weights";
import { DAILY_TARGETS, type DailyFoodLog } from "@/lib/daily-food-baseline";

function playClick(ctxRef: React.MutableRefObject<AudioContext | null>, freq = 820, dur = 0.022) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!ctxRef.current) ctxRef.current = new AudioCtx();
    const ctx = ctxRef.current;
    if (ctx.state === "suspended") ctx.resume();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(140, ctx.currentTime + dur);
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur + 0.005);
  } catch {
    // ignore autoplay restriction
  }
}

/* ============================================================================
   R2 #01 — Tektronix Phosphor Oscilloscope (dΔ/dt velocity beam + knobs)
   ============================================================================ */
export function DemoR201Oscilloscope({ points }: { points: WeightProgressPoint[] }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioRef = useRef<AudioContext | null>(null);
  const [gain, setGain] = useState(1.2);
  const [timeDiv, setTimeDiv] = useState(1.0);
  const [freezeIdx, setFreezeIdx] = useState(points.length - 1);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || points.length < 2) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let sweep = 0;

    function render() {
      if (!ctx || !canvas) return;
      const w = canvas.width;
      const h = canvas.height;
      // Phosphor persistence decay
      ctx.fillStyle = "rgba(4, 12, 7, 0.24)";
      ctx.fillRect(0, 0, w, h);

      // CRT graticule grid
      ctx.strokeStyle = "rgba(74, 222, 128, 0.11)";
      ctx.lineWidth = 1;
      for (let gx = 0; gx <= 8; gx++) {
        const x = (gx / 8) * w;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let gy = 0; gy <= 4; gy++) {
        const y = (gy / 4) * h;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      // Zero velocity baseline
      ctx.strokeStyle = "rgba(74, 222, 128, 0.28)";
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(0, h * 0.45);
      ctx.lineTo(w, h * 0.45);
      ctx.stroke();
      ctx.setLineDash([]);

      // Velocity waveform (step_kg scaled by gain & timeDiv)
      const count = Math.max(6, Math.round(points.length / timeDiv));
      const slice = points.slice(-count);
      ctx.save();
      ctx.strokeStyle = "#4ade80";
      ctx.lineWidth = 2.2;
      ctx.shadowBlur = 10;
      ctx.shadowColor = "#4ade80";
      ctx.beginPath();
      slice.forEach((p, i) => {
        const x = (i / Math.max(1, slice.length - 1)) * w;
        // Negative step (loss) goes DOWN below zero line; gain scales amplitude
        const y = h * 0.45 - p.step_kg * 13 * gain;
        const clamped = Math.max(14, Math.min(h - 14, y));
        if (i === 0) ctx.moveTo(x, clamped);
        else ctx.lineTo(x, clamped);
      });
      ctx.stroke();

      // Sweeping electron beam dot
      sweep = (sweep + 0.012) % 1;
      const sIdx = Math.min(slice.length - 1, Math.floor(sweep * slice.length));
      const sx = (sIdx / Math.max(1, slice.length - 1)) * w;
      const sy = Math.max(14, Math.min(h - 14, h * 0.45 - slice[sIdx].step_kg * 13 * gain));
      ctx.fillStyle = "#dcfce7";
      ctx.beginPath();
      ctx.arc(sx, sy, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Trigger readout
      const pt = points[freezeIdx] ?? points[points.length - 1];
      ctx.fillStyle = "rgba(134, 239, 172, 0.85)";
      ctx.font = "600 11px monospace";
      ctx.fillText(`CH1 VELOCITY dΔ/dt  |  ${pt.date}  |  STEP ${pt.step_kg > 0 ? "+" : ""}${pt.step_kg.toFixed(1)} KG`, 10, 18);

      raf = requestAnimationFrame(render);
    }

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [points, gain, timeDiv, freezeIdx]);

  return (
    <div style={{ padding: 14 }}>
      <canvas
        ref={canvasRef}
        width={460}
        height={180}
        className="lab-crt"
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const frac = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
          setFreezeIdx(Math.round(frac * (points.length - 1)));
          playClick(audioRef, 1100);
        }}
      />
      <div className="lab-knob-row">
        <div className="lab-knob-group">
          <span className="lab-knob-lbl">GAIN {gain.toFixed(1)}×</span>
          <input
            type="range"
            min={0.5}
            max={2.4}
            step={0.1}
            value={gain}
            onChange={(e) => {
              setGain(Number(e.target.value));
              playClick(audioRef, 680);
            }}
            style={{ width: 96, accentColor: "#4ade80" }}
          />
        </div>
        <div className="lab-knob-group">
          <span className="lab-knob-lbl">TIME/DIV {timeDiv.toFixed(1)}×</span>
          <input
            type="range"
            min={1}
            max={3}
            step={0.25}
            value={timeDiv}
            onChange={(e) => {
              setTimeDiv(Number(e.target.value));
              playClick(audioRef, 920);
            }}
            style={{ width: 96, accentColor: "#4ade80" }}
          />
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   R2 #02 — Solari Split-Flap Departure Board (character-by-character clack!)
   ============================================================================ */
const FLAP_CHARS = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-+/.";

export function DemoR202SplitFlap({ days }: { days: DailyFoodLog[] }) {
  const sample = days.filter((d) => d.items.length > 0).slice(0, 4);
  const [idx, setIdx] = useState(1);
  const [board, setBoard] = useState<string[]>([
    "THU 12-31  1762 KCAL   112G P",
    "SHISH TAWOOK + SALAD + EGGS  ",
    "STATUS: ON PLAN  -238 KCAL   ",
  ]);
  const audioRef = useRef<AudioContext | null>(null);

  function buildTarget(d: DailyFoodLog): string[] {
    const line1 = `${d.date.slice(5)}  ${String(d.total_calories).padStart(4, " ")} KCAL  ${String(d.total_protein).padStart(3, " ")}G PROTEIN`.toUpperCase().slice(0, 29).padEnd(29, " ");
    const topMeal = (d.items[0]?.title ?? "NO MEALS").replace(/[^a-zA-Z0-9 +/. -]/g, " ").toUpperCase().slice(0, 29).padEnd(29, " ");
    const st = d.status === "on_track" ? "ON PLAN" : d.status.replace("_", " ").toUpperCase();
    const delta = d.total_calories - DAILY_TARGETS.calories_cap;
    const line3 = `STATUS ${st}  ${delta <= 0 ? delta : `+${delta}`} KCAL`.toUpperCase().slice(0, 29).padEnd(29, " ");
    return [line1, topMeal, line3];
  }

  function switchDay(nextIdx: number) {
    setIdx(nextIdx);
    const target = buildTarget(sample[nextIdx]);
    let step = 0;
    const id = window.setInterval(() => {
      step++;
      playClick(audioRef, 420 + (step % 4) * 90, 0.015);
      setBoard((prev) =>
        target.map((tRow, r) =>
          tRow
            .split("")
            .map((ch, c) => {
              if (step > c * 0.45 + 3) return ch;
              const cur = prev[r]?.[c] ?? " ";
              if (cur === ch) return ch;
              const pos = (FLAP_CHARS.indexOf(cur) + 3) % FLAP_CHARS.length;
              return FLAP_CHARS[pos];
            })
            .join("")
        )
      );
      if (step > 20) {
        setBoard(target);
        window.clearInterval(id);
      }
    }, 34);
  }

  return (
    <div style={{ padding: 14 }}>
      <div className="lab-flap-board">
        {board.map((row, r) => (
          <div key={r} className="lab-flap-row">
            {row.split("").map((ch, c) => (
              <span
                key={c}
                className="lab-flap-cell"
                style={{ color: r === 2 && row.includes("ON PLAN") ? "#4ade80" : "#f5f5f5" }}
              >
                {ch === " " ? "\u00A0" : ch}
              </span>
            ))}
          </div>
        ))}
      </div>
      <div className="lab-demo-bar" style={{ padding: "10px 0 0", borderTop: 0 }}>
        <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
          {sample.map((d, i) => (
            <button
              key={d.date}
              type="button"
              className={`fl-btn ${i === idx ? "active" : ""}`}
              style={{ height: 26, fontSize: "0.72rem", padding: "0 8px" }}
              onClick={() => switchDay(i)}
            >
              Flip {d.date.slice(5)}
            </button>
          ))}
        </div>
        <span>Solari mechanical board</span>
      </div>
    </div>
  );
}

/* ============================================================================
   R2 #03 — Braun / Swiss Mechanical Chronograph Watch Dial
   ============================================================================ */
export function DemoR203Chronograph({ days }: { days: DailyFoodLog[] }) {
  const sample = days.filter((d) => d.items.length > 0).slice(0, 5);
  const [idx, setIdx] = useState(1);
  const day = sample[idx] ?? sample[0];
  const kcalPct = Math.min(1.15, (day?.total_calories ?? 0) / DAILY_TARGETS.calories_cap);
  const protPct = Math.min(1.15, (day?.total_protein ?? 0) / DAILY_TARGETS.protein_g);

  // Subdial angles (-130deg -> +130deg)
  const kcalAngle = -130 + kcalPct * 240;
  const protAngle = -130 + protPct * 240;

  return (
    <div style={{ padding: 16, display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap" }}>
      <svg viewBox="0 0 230 230" style={{ width: 195, height: 195, flexShrink: 0 }}>
        {/* Case + Crown */}
        <rect x="216" y="102" width="10" height="26" rx="3" fill="#2a2a2a" stroke="#525252" />
        <circle cx="112" cy="115" r="102" fill="#070707" stroke="#333" strokeWidth="3" />
        <circle cx="112" cy="115" r="94" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />

        {/* 60 bezel ticks */}
        {Array.from({ length: 60 }).map((_, i) => {
          const a = (i * 6 - 90) * (Math.PI / 180);
          const major = i % 5 === 0;
          const r1 = major ? 83 : 89;
          const r2 = 93;
          return (
            <line
              key={i}
              x1={112 + r1 * Math.cos(a)}
              y1={115 + r1 * Math.sin(a)}
              x2={112 + r2 * Math.cos(a)}
              y2={115 + r2 * Math.sin(a)}
              stroke={major ? "#f5f5f5" : "rgba(255,255,255,0.25)"}
              strokeWidth={major ? 1.6 : 0.8}
            />
          );
        })}

        {/* Left Subdial: Protein Torque */}
        <circle cx="76" cy="115" r="28" fill="#0d0d0d" stroke="rgba(255,255,255,0.16)" />
        <text x="76" y="104" textAnchor="middle" fill="#737373" fontSize="7">PROT</text>
        <text x="76" y="135" textAnchor="middle" fill="#4ade80" fontSize="9" fontWeight="700">
          {day?.total_protein}g
        </text>
        <g transform={`translate(76,115) rotate(${protAngle})`}>
          <line x1="0" y1="4" x2="0" y2="-21" stroke="#4ade80" strokeWidth="2" strokeLinecap="round" />
          <circle r="3" fill="#4ade80" />
        </g>

        {/* Right Subdial: Calorie Fuel */}
        <circle cx="148" cy="115" r="28" fill="#0d0d0d" stroke="rgba(255,255,255,0.16)" />
        <text x="148" y="104" textAnchor="middle" fill="#737373" fontSize="7">KCAL</text>
        <text x="148" y="135" textAnchor="middle" fill={kcalPct > 1 ? "#fb923c" : "#f5f5f5"} fontSize="9" fontWeight="700">
          {day?.total_calories}
        </text>
        <g transform={`translate(148,115) rotate(${kcalAngle})`}>
          <line x1="0" y1="4" x2="0" y2="-21" stroke={kcalPct > 1 ? "#fb923c" : "#ff5500"} strokeWidth="2" strokeLinecap="round" />
          <circle r="3" fill="#f5f5f5" />
        </g>

        {/* Top signature + Date aperture at 6 o'clock */}
        <text x="112" y="64" textAnchor="middle" fill="#a3a3a3" fontSize="8" letterSpacing="2">MDHT CHRONO</text>
        <rect x="96" y="156" width="32" height="20" rx="3" fill="#141414" stroke="#444" />
        <text x="112" y="170" textAnchor="middle" fill="#f5f5f5" fontSize="11" fontWeight="700">
          {day?.date.slice(8)}
        </text>
      </svg>

      <div style={{ flex: 1, minWidth: 160 }}>
        <div style={{ fontSize: "0.7rem", textTransform: "uppercase", letterSpacing: "0.14em", color: "var(--muted)" }}>
          Wind Crown · {day?.date}
        </div>
        <div style={{ fontSize: "1.1rem", fontWeight: 650, marginTop: 4 }}>
          {day?.total_calories} kcal · <span style={{ color: "var(--fl-good)" }}>{day?.total_protein}g P</span>
        </div>
        <div style={{ display: "flex", gap: 6, marginTop: 12 }}>
          <button
            type="button"
            className="fl-btn"
            onClick={() => setIdx((i) => (i + 1) % sample.length)}
          >
            ↺ Earlier day
          </button>
          <button
            type="button"
            className="fl-btn"
            onClick={() => setIdx((i) => (i - 1 + sample.length) % sample.length)}
          >
            Later day ↻
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   R2 #04 — Nagra Analog VU Momentum Meters (velocity + consistency needles)
   ============================================================================ */
export function DemoR204VuMeters({ points }: { points: WeightProgressPoint[] }) {
  const [idx, setIdx] = useState(points.length - 1);
  const pt = points[idx] ?? points[0];

  // Velocity needle (-45deg to +45deg; stronger loss swings right into emerald!)
  const velAngle = Math.max(-42, Math.min(42, (-pt.step_kg / 3.0) * 42));

  // Consistency SNR across last 5 check-ins (% of drops)
  const slice = points.slice(Math.max(0, idx - 4), idx + 1);
  const drops = slice.filter((p) => p.step_kg < 0).length;
  const snrPct = slice.length > 0 ? drops / slice.length : 0;
  const snrAngle = -42 + snrPct * 84;

  function renderMeter(title: string, readout: string, angle: number, accent: string) {
    return (
      <div className="lab-vu-box">
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.66rem", color: "#a3a3a3", letterSpacing: "0.12em" }}>
          <span>{title}</span>
          <strong style={{ color: accent }}>{readout}</strong>
        </div>
        <svg viewBox="0 0 180 96" style={{ width: "100%", height: "auto", display: "block" }}>
          <path d="M 22 76 A 72 72 0 0 1 158 76" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="2" />
          <path d="M 108 16 A 72 72 0 0 1 158 76" fill="none" stroke={accent} strokeWidth="3.5" opacity="0.7" />
          {[-40, -20, 0, 20, 40].map((deg) => {
            const rad = ((deg - 90) * Math.PI) / 180;
            return (
              <line
                key={deg}
                x1={90 + 62 * Math.cos(rad)}
                y1={84 + 62 * Math.sin(rad)}
                x2={90 + 70 * Math.cos(rad)}
                y2={84 + 70 * Math.sin(rad)}
                stroke="#737373"
                strokeWidth="1.2"
              />
            );
          })}
          <g
            style={{
              transformOrigin: "90px 84px",
              transform: `rotate(${angle}deg)`,
              transition: "transform 0.45s cubic-bezier(0.22, 1.35, 0.36, 1)",
            }}
          >
            <line x1="90" y1="84" x2="90" y2="20" stroke="#f5f5f5" strokeWidth="2" strokeLinecap="round" />
            <circle cx="90" cy="84" r="5" fill="#262626" stroke="#f5f5f5" strokeWidth="1.5" />
          </g>
        </svg>
      </div>
    );
  }

  return (
    <div style={{ padding: 14 }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        {renderMeter("VELOCITY", `${pt.step_kg > 0 ? "+" : ""}${pt.step_kg.toFixed(1)} kg`, velAngle, pt.step_kg <= 0 ? "#4ade80" : "#fb923c")}
        {renderMeter("STREAK SNR", `${Math.round(snrPct * 100)}%`, snrAngle, "#60a5fa")}
      </div>
      <div className="lab-demo-bar" style={{ padding: "10px 0 0", borderTop: 0 }}>
        <input
          type="range"
          min={1}
          max={points.length - 1}
          value={idx}
          onChange={(e) => setIdx(Number(e.target.value))}
          style={{ flex: 1, accentColor: "#4ade80" }}
          aria-label="VU meter date"
        />
        <span>{pt.date}</span>
      </div>
    </div>
  );
}

/* ============================================================================
   R2 #05 — Graduated Chemistry Burette & Titration Pipette
   ============================================================================ */
export function DemoR205Burette() {
  const [kcal, setKcal] = useState(540);
  const [prot, setProt] = useState(33);
  const [dripping, setDripping] = useState(false);

  const additions = [
    { label: "+ Tandoori Lunch", kcal: 460, p: 47 },
    { label: "+ Tuna & Eggs", kcal: 728, p: 78 },
    { label: "+ Popcorn Snack", kcal: 595, p: 28 },
    { label: "+ Greek Yogurt", kcal: 232, p: 18 },
  ];

  function drip(addK: number, addP: number) {
    setDripping(true);
    setKcal((k) => Math.min(2400, k + addK));
    setProt((p) => p + addP);
    setTimeout(() => setDripping(false), 380);
  }

  const fillPct = Math.min(100, (kcal / DAILY_TARGETS.calories_cap) * 100);
  // Purity = protein grams per 100 kcal (ideal cut >= 7-10)
  const purity = kcal > 0 ? (prot / kcal) * 100 : 0;
  const hue = Math.max(25, Math.min(148, 25 + purity * 12));

  return (
    <div style={{ padding: 16, display: "flex", gap: 18, alignItems: "center" }}>
      <div className="lab-burette">
        {dripping && <span className="lab-droplet" style={{ background: `hsl(${hue}, 78%, 58%)` }} />}
        <div
          className="lab-burette-fill"
          style={{
            height: `${fillPct}%`,
            background: `linear-gradient(180deg, hsla(${hue}, 78%, 56%, 0.85), hsla(${hue}, 70%, 34%, 0.55))`,
          }}
        >
          <div className="lab-meniscus" />
        </div>
        {[2000, 1500, 1000, 500].map((mark) => (
          <span key={mark} className="lab-burette-tick" style={{ bottom: `${(mark / 2000) * 100}%` }}>
            {mark}
          </span>
        ))}
      </div>

      <div style={{ flex: 1 }}>
        <div style={{ fontSize: "0.7rem", textTransform: "uppercase", letterSpacing: "0.14em", color: "var(--muted)" }}>
          Solution Purity: {purity.toFixed(1)}g P / 100 kcal
        </div>
        <div style={{ fontSize: "1.45rem", fontWeight: 700, marginTop: 4, fontVariantNumeric: "tabular-nums" }}>
          {kcal} kcal · <span style={{ color: `hsl(${hue}, 78%, 62%)` }}>{prot}g P</span>
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 12 }}>
          {additions.map((a) => (
            <button
              key={a.label}
              type="button"
              className="fl-btn"
              style={{ height: 28, fontSize: "0.74rem" }}
              onClick={() => drip(a.kcal, a.p)}
            >
              {a.label}
            </button>
          ))}
          <button
            type="button"
            className="fl-btn subtle"
            style={{ height: 28, fontSize: "0.74rem" }}
            onClick={() => { setKcal(0); setProt(0); }}
          >
            Empty
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   R2 #06 — Stratified Calorie Hourglass (falling grains -> geological meal strata)
   ============================================================================ */
export function DemoR206Hourglass() {
  const meals = [
    { name: "Breakfast", kcal: 540, color: "#60a5fa" },
    { name: "Lunch", kcal: 460, color: "#4ade80" },
    { name: "Snacks", kcal: 335, color: "#fbbf24" },
    { name: "Dinner", kcal: 420, color: "#c084fc" },
  ];
  const [loggedCount, setLoggedCount] = useState(3);
  const logged = meals.slice(0, loggedCount);
  const used = logged.reduce((a, m) => a + m.kcal, 0);
  const rem = Math.max(0, DAILY_TARGETS.calories_cap - used);
  const topPct = Math.round((rem / DAILY_TARGETS.calories_cap) * 100);

  return (
    <div style={{ padding: 16, display: "flex", alignItems: "center", gap: 20, flexWrap: "wrap" }}>
      <svg viewBox="0 0 120 190" style={{ width: 110, height: 175, flexShrink: 0 }}>
        {/* Glass outline */}
        <path
          d="M 18 10 L 102 10 L 66 92 L 66 98 L 102 180 L 18 180 L 54 98 L 54 92 Z"
          fill="#070707"
          stroke="rgba(255,255,255,0.28)"
          strokeWidth="2"
        />
        <clipPath id="hgTop">
          <path d="M 22 14 L 98 14 L 63 90 L 57 90 Z" />
        </clipPath>
        <clipPath id="hgBot">
          <path d="M 57 100 L 63 100 L 98 176 L 22 176 Z" />
        </clipPath>

        {/* Remaining top sand */}
        <rect
          x="18"
          y={90 - (topPct / 100) * 76}
          width="84"
          height={(topPct / 100) * 76}
          fill="rgba(245,245,245,0.24)"
          clipPath="url(#hgTop)"
        />

        {/* Falling stream */}
        {rem > 0 && loggedCount > 0 && (
          <line x1="60" y1="90" x2="60" y2="174" stroke="rgba(245,245,245,0.4)" strokeWidth="1.5" strokeDasharray="3 4" />
        )}

        {/* Bottom geological strata per meal */}
        {(() => {
          let y = 176;
          return logged.map((m) => {
            const h = (m.kcal / DAILY_TARGETS.calories_cap) * 76;
            y -= h;
            return (
              <rect
                key={m.name}
                x="18"
                y={y}
                width="84"
                height={h}
                fill={m.color}
                opacity="0.78"
                clipPath="url(#hgBot)"
              />
            );
          });
        })()}
      </svg>

      <div style={{ flex: 1, minWidth: 165 }}>
        <div style={{ fontSize: "0.7rem", textTransform: "uppercase", letterSpacing: "0.14em", color: "var(--muted)" }}>
          Remaining Budget: {rem} kcal
        </div>
        <div style={{ fontSize: "1.2rem", fontWeight: 700, marginTop: 4 }}>
          {used} / {DAILY_TARGETS.calories_cap} kcal poured
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 10 }}>
          {meals.map((m, i) => (
            <button
              key={m.name}
              type="button"
              className={`fl-btn ${i < loggedCount ? "active" : ""}`}
              style={{ height: 26, fontSize: "0.72rem", padding: "0 8px" }}
              onClick={() => setLoggedCount(i + 1 === loggedCount ? i : i + 1)}
            >
              <span style={{ width: 6, height: 6, borderRadius: 99, background: m.color, display: "inline-block" }} />
              {m.name}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   R2 #07 — Apothecary Balance Scale (beam tilt = deficit vs surplus)
   ============================================================================ */
export function DemoR207BalanceScale({ days }: { days: DailyFoodLog[] }) {
  const sample = days.filter((d) => d.items.length > 0).slice(0, 5);
  const [idx, setIdx] = useState(2); // Wed 2085 or Thu 1762
  const day = sample[idx] ?? sample[0];
  const diff = (day?.total_calories ?? 0) - DAILY_TARGETS.calories_cap;
  // Negative diff = left pan lighter (tilts up left -> positive rotation); surplus = tilts down left!
  const tiltDeg = Math.max(-18, Math.min(18, (-diff / 900) * 18));

  return (
    <div style={{ padding: 14 }}>
      <svg viewBox="0 0 400 155" style={{ width: "100%", height: "auto", display: "block" }}>
        {/* Stand */}
        <line x1="200" y1="30" x2="200" y2="142" stroke="#525252" strokeWidth="3" />
        <line x1="160" y1="142" x2="240" y2="142" stroke="#525252" strokeWidth="4" strokeLinecap="round" />

        {/* Pivoting beam */}
        <g
          style={{
            transformOrigin: "200px 36px",
            transform: `rotate(${tiltDeg}deg)`,
            transition: "transform 0.55s cubic-bezier(0.22, 1.4, 0.36, 1)",
          }}
        >
          <line x1="76" y1="36" x2="324" y2="36" stroke="#f5f5f5" strokeWidth="3" strokeLinecap="round" />
          {/* Left Pan (Eaten) */}
          <line x1="88" y1="36" x2="64" y2="96" stroke="rgba(255,255,255,0.3)" strokeWidth="1.2" />
          <line x1="88" y1="36" x2="112" y2="96" stroke="rgba(255,255,255,0.3)" strokeWidth="1.2" />
          <path d="M 56 96 Q 88 112 120 96 Z" fill={diff <= 0 ? "#4ade80" : "#fb923c"} opacity="0.85" />
          <text x="88" y="88" textAnchor="middle" fill="#f5f5f5" fontSize="11" fontWeight="700">
            {day?.total_calories}
          </text>

          {/* Right Pan (2,000 Target Counterweight) */}
          <line x1="312" y1="36" x2="288" y2="96" stroke="rgba(255,255,255,0.3)" strokeWidth="1.2" />
          <line x1="312" y1="36" x2="336" y2="96" stroke="rgba(255,255,255,0.3)" strokeWidth="1.2" />
          <path d="M 280 96 Q 312 112 344 96 Z" fill="#a3a3a3" opacity="0.7" />
          <text x="312" y="88" textAnchor="middle" fill="#a3a3a3" fontSize="11" fontWeight="600">
            2000
          </text>
        </g>

        <circle cx="200" cy="36" r="5" fill="#f5f5f5" />
      </svg>

      <div className="lab-demo-bar" style={{ padding: "6px 0 0", borderTop: 0 }}>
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
        <strong style={{ color: diff <= 0 ? "var(--fl-good)" : "var(--fl-orange)" }}>
          {diff <= 0 ? `${Math.abs(diff)} under` : `+${diff} over`}
        </strong>
      </div>
    </div>
  );
}

/* ============================================================================
   R2 #08 — Infrared Thermal-Signature Week Strip
   ============================================================================ */
export function DemoR208ThermalStrip({ days }: { days: DailyFoodLog[] }) {
  const recent = days.slice(0, 7).reverse();
  const [hover, setHover] = useState<DailyFoodLog | null>(recent[recent.length - 2] ?? null);

  return (
    <div style={{ padding: 16 }}>
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${recent.length}, minmax(0, 1fr))`, gap: 6 }}>
        {recent.map((d) => {
          const density = d.total_calories > 0 ? d.total_protein / (d.total_calories / 100) : 0;
          const intensity = Math.min(1, d.total_calories / 2200);
          // Lean high-protein glows emerald-cyan; high-kcal lower-protein glows infrared orange
          const bg =
            d.total_calories === 0
              ? "#09090b"
              : density >= 6.5
                ? `radial-gradient(circle at 50% 60%, rgba(74,222,128,${0.3 + intensity * 0.65}), rgba(15,23,42,0.95) 80%)`
                : `radial-gradient(circle at 50% 60%, rgba(251,146,60,${0.3 + intensity * 0.65}), rgba(30,15,45,0.95) 80%)`;
          return (
            <div
              key={d.date}
              onMouseEnter={() => setHover(d)}
              style={{
                height: 86,
                borderRadius: 8,
                background: bg,
                border: hover?.date === d.date ? "1px solid #f5f5f5" : "1px solid var(--line)",
                padding: 8,
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                cursor: "pointer",
              }}
            >
              <span style={{ fontSize: "0.66rem", color: "rgba(255,255,255,0.75)" }}>{d.date.slice(5)}</span>
              <strong style={{ fontSize: "0.78rem", fontVariantNumeric: "tabular-nums" }}>
                {d.total_calories || "—"}
              </strong>
            </div>
          );
        })}
      </div>
      <div style={{ marginTop: 10, fontSize: "0.76rem", color: "var(--muted)", display: "flex", justifyContent: "space-between" }}>
        <span>
          {hover
            ? `${hover.date}: ${hover.total_calories} kcal · ${hover.total_protein}g P (${hover.total_calories ? ((hover.total_protein / hover.total_calories) * 100).toFixed(1) : "0"}g P / 100 kcal)`
            : "Hover a day"}
        </span>
        <span>FLIR Lean vs Dense</span>
      </div>
    </div>
  );
}
