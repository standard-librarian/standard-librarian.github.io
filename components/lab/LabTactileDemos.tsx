"use client";

import { useEffect, useRef, useState } from "react";
import type { WeightProgressPoint } from "@/lib/weights";
import { DAILY_TARGETS, type DailyFoodLog } from "@/lib/daily-food-baseline";
import { PANTRY_FOODS } from "@/lib/pantry-foods";

function playMechanicalTick(audioCtxRef: React.MutableRefObject<AudioContext | null>, freq = 900) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
    const ctx = audioCtxRef.current;
    if (ctx.state === "suspended") ctx.resume();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(160, ctx.currentTime + 0.025);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.028);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.03);
  } catch {
    // ignore audio block
  }
}

/* ============================================================================
   #6 — Physics-Driven Tossable Food Cards (drag & drop into plate zone)
   ============================================================================ */
export function Demo06TossableCards() {
  const [plateIds, setPlateIds] = useState<string[]>([]);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragPos, setDragPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const zoneRef = useRef<HTMLDivElement>(null);
  const startRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const sample = PANTRY_FOODS.slice(0, 5);
  const totals = plateIds.reduce(
    (acc, id) => {
      const f = sample.find((x) => x.id === id);
      if (!f) return acc;
      return { kcal: acc.kcal + f.portions[0].kcal, p: acc.p + f.portions[0].p };
    },
    { kcal: 0, p: 0 }
  );

  return (
    <div style={{ padding: 14 }}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
        {sample.map((f) => {
          const isDrag = draggingId === f.id;
          return (
            <div
              key={f.id}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                startRef.current = { x: e.clientX, y: e.clientY };
                setDraggingId(f.id);
                setDragPos({ x: 0, y: 0 });
              }}
              onPointerMove={(e) => {
                if (draggingId !== f.id) return;
                setDragPos({ x: e.clientX - startRef.current.x, y: e.clientY - startRef.current.y });
              }}
              onPointerUp={(e) => {
                if (draggingId !== f.id) return;
                const rect = zoneRef.current?.getBoundingClientRect();
                if (
                  rect &&
                  e.clientX >= rect.left &&
                  e.clientX <= rect.right &&
                  e.clientY >= rect.top &&
                  e.clientY <= rect.bottom
                ) {
                  setPlateIds((prev) => [...prev, f.id]);
                }
                setDraggingId(null);
                setDragPos({ x: 0, y: 0 });
              }}
              style={{
                padding: "8px 12px",
                borderRadius: 8,
                border: "1px solid var(--line-strong)",
                background: "var(--surface-2)",
                fontSize: "0.78rem",
                cursor: isDrag ? "grabbing" : "grab",
                userSelect: "none",
                touchAction: "none",
                transform: isDrag
                  ? `translate(${dragPos.x}px, ${dragPos.y}px) rotate(${Math.max(-12, Math.min(12, dragPos.x * 0.08))}deg) scale(1.06)`
                  : "none",
                transition: isDrag ? "none" : "transform 0.35s cubic-bezier(0.22, 1.4, 0.36, 1)",
                zIndex: isDrag ? 30 : 1,
                position: "relative",
              }}
            >
              <strong>{f.brand}</strong>{" "}
              <span style={{ color: "var(--muted)" }}>{f.portions[0].kcal} kcal</span>
            </div>
          );
        })}
      </div>

      <div
        ref={zoneRef}
        style={{
          padding: 18,
          borderRadius: 10,
          border: `1.5px dashed ${draggingId ? "var(--fl-good)" : "var(--line-strong)"}`,
          background: draggingId ? "rgba(74,222,128,0.06)" : "var(--bg)",
          textAlign: "center",
          transition: "border-color 0.15s, background 0.15s",
        }}
      >
        <div style={{ fontSize: "0.82rem", color: "var(--muted)" }}>
          {draggingId ? "Drop onto Today's Plate!" : "Drag & drop any food tile into this plate zone"}
        </div>
        <div style={{ marginTop: 8, fontSize: "1.1rem", fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
          {totals.kcal} kcal · <span style={{ color: "var(--fl-good)" }}>{totals.p.toFixed(1)}g P</span>{" "}
          <span style={{ fontSize: "0.76rem", color: "var(--muted)", fontWeight: 400 }}>
            ({plateIds.length} item{plateIds.length === 1 ? "" : "s"})
          </span>
        </div>
        {plateIds.length > 0 && (
          <button
            type="button"
            className="fl-btn subtle"
            style={{ marginTop: 8 }}
            onClick={() => setPlateIds([])}
          >
            Empty plate
          </button>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
   #7 — Teenage Engineering Mechanical Vernier Scrubber (with Web Audio ticks)
   ============================================================================ */
export function Demo07VernierScrubber({ points }: { points: WeightProgressPoint[] }) {
  const [idx, setIdx] = useState(points.length - 1);
  const [soundOn, setSoundOn] = useState(true);
  const audioRef = useRef<AudioContext | null>(null);
  const pt = points[idx] ?? points[0];

  function selectIndex(next: number) {
    const clamped = Math.max(0, Math.min(points.length - 1, next));
    if (clamped !== idx) {
      setIdx(clamped);
      if (soundOn) {
        const pitch = points[clamped]?.is_new_low ? 1280 : 760;
        playMechanicalTick(audioRef, pitch);
      }
    }
  }

  return (
    <div style={{ padding: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 14 }}>
        <div>
          <div style={{ fontSize: "0.7rem", textTransform: "uppercase", letterSpacing: "0.14em", color: "var(--muted)" }}>
            {pt?.date} · WK {pt?.wk.toFixed(1)}
          </div>
          <div style={{ fontSize: "1.9rem", fontWeight: 700, fontVariantNumeric: "tabular-nums", color: "var(--fl-good)" }}>
            {pt ? `${pt.delta_kg > 0 ? "+" : "−"}${Math.abs(pt.delta_kg).toFixed(1)} kg` : "0.0 kg"}
          </div>
        </div>
        <button
          type="button"
          className={`fl-btn ${soundOn ? "active" : ""}`}
          style={{ height: 28, fontSize: "0.74rem" }}
          onClick={() => setSoundOn((v) => !v)}
        >
          {soundOn ? "Ticks: ON" : "Ticks: Muted"}
        </button>
      </div>

      {/* Precision ruler tick track */}
      <div
        className="lab-vernier"
        onPointerMove={(e) => {
          if (e.buttons !== 1) return;
          const r = e.currentTarget.getBoundingClientRect();
          const frac = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
          selectIndex(Math.round(frac * (points.length - 1)));
        }}
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const frac = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
          selectIndex(Math.round(frac * (points.length - 1)));
        }}
      >
        {points.map((p, i) => {
          const active = i === idx;
          const major = i % 5 === 0 || p.is_new_low;
          return (
            <div key={p.date} className="lab-vernier-tick-wrap">
              <div
                className="lab-vernier-tick"
                style={{
                  height: active ? 42 : major ? 26 : 14,
                  background: active ? "#ff5500" : p.is_new_low ? "#4ade80" : "rgba(255,255,255,0.28)",
                  width: active ? 3 : 1.5,
                }}
              />
            </div>
          );
        })}
      </div>
      <div style={{ marginTop: 8, fontSize: "0.74rem", color: "var(--muted)", display: "flex", justifyContent: "space-between" }}>
        <span>Drag across ruler ticks (OP-1 style)</span>
        <span>Step {pt ? `${pt.step_kg > 0 ? "+" : "−"}${Math.abs(pt.step_kg).toFixed(1)} kg` : ""}</span>
      </div>
    </div>
  );
}

/* ============================================================================
   #8 — Liquid-Glass Calorie & Protein Tank (real Canvas slosh wave physics)
   ============================================================================ */
export function Demo08LiquidTank({ days }: { days: DailyFoodLog[] }) {
  const sample = days.slice(0, 5);
  const [dayIdx, setDayIdx] = useState(1);
  const active = sample[dayIdx] ?? sample[0];
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const tiltRef = useRef(0);

  const kcalRatio = Math.min(1.12, (active?.total_calories ?? 0) / DAILY_TARGETS.calories_cap);
  const protRatio = Math.min(1.12, (active?.total_protein ?? 0) / DAILY_TARGETS.protein_g);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let t = 0;
    let curK = kcalRatio;
    let curP = protRatio;

    function drawTank(x: number, w: number, h: number, fill: number, color: string, label: string, valText: string) {
      if (!ctx) return;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x, 12, w, h, 14);
      ctx.clip();

      ctx.fillStyle = "#080808";
      ctx.fillRect(x, 12, w, h);

      const levelY = 12 + h * (1 - Math.min(1, fill));
      ctx.beginPath();
      ctx.moveTo(x, 12 + h);
      for (let px = 0; px <= w; px += 6) {
        const wave = Math.sin(px * 0.045 + t * 2.4) * 5 + Math.cos(px * 0.025 - t * 1.6) * 3;
        const slope = ((px / w) - 0.5) * tiltRef.current * 18;
        ctx.lineTo(x + px, levelY + wave + slope);
      }
      ctx.lineTo(x + w, 12 + h);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, levelY, 0, 12 + h);
      grad.addColorStop(0, color);
      grad.addColorStop(1, "rgba(0,0,0,0.65)");
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.fillStyle = "#f5f5f5";
      ctx.font = "600 18px sans-serif";
      ctx.fillText(valText, x + 14, 42);
      ctx.fillStyle = "rgba(255,255,255,0.6)";
      ctx.font = "500 11px sans-serif";
      ctx.fillText(label, x + 14, 58);

      ctx.restore();
      ctx.strokeStyle = "rgba(255,255,255,0.16)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(x, 12, w, h, 14);
      ctx.stroke();
    }

    function frame() {
      if (!ctx || !canvas) return;
      t += 0.04;
      curK += (kcalRatio - curK) * 0.08;
      curP += (protRatio - curP) * 0.08;
      tiltRef.current *= 0.94;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const half = (canvas.width - 24) / 2;
      drawTank(
        6,
        half,
        166,
        curK,
        kcalRatio > 1 ? "rgba(251,146,60,0.72)" : "rgba(245,245,245,0.34)",
        "CALORIES / 2,000",
        `${active?.total_calories ?? 0} kcal`
      );
      drawTank(
        half + 18,
        half,
        166,
        curP,
        "rgba(74,222,128,0.62)",
        "PROTEIN / 120g",
        `${active?.total_protein ?? 0}g`
      );
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [kcalRatio, protRatio, active]);

  return (
    <div style={{ padding: 14 }}>
      <canvas
        ref={canvasRef}
        width={460}
        height={190}
        style={{ width: "100%", height: "auto", display: "block", cursor: "ew-resize" }}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          tiltRef.current = ((e.clientX - r.left) / r.width - 0.5) * 2;
        }}
      />
      <div className="lab-demo-bar" style={{ padding: "8px 0 0", borderTop: 0 }}>
        <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
          {sample.map((d, i) => (
            <button
              key={d.date}
              type="button"
              className={`fl-btn ${i === dayIdx ? "active" : ""}`}
              style={{ height: 26, fontSize: "0.72rem", padding: "0 8px" }}
              onClick={() => setDayIdx(i)}
            >
              {d.date.slice(5)}
            </button>
          ))}
        </div>
        <span>Move cursor to slosh fluid</span>
      </div>
    </div>
  );
}

/* ============================================================================
   #9 — Web Audio "Play Your Year" Sonification Synthesizer
   ============================================================================ */
export function Demo09Sonification({ points }: { points: WeightProgressPoint[] }) {
  const [playing, setPlaying] = useState(false);
  const [playIdx, setPlayIdx] = useState<number>(-1);
  const timerRef = useRef<number | null>(null);

  function stop() {
    if (timerRef.current) window.clearInterval(timerRef.current);
    timerRef.current = null;
    setPlaying(false);
  }

  function start() {
    stop();
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    setPlaying(true);
    let i = 0;

    timerRef.current = window.setInterval(() => {
      if (i >= points.length) {
        stop();
        return;
      }
      const p = points[i];
      setPlayIdx(i);
      // Higher, brighter pentatonic note as drop deepens (relative Δ only)
      const scale = [261.6, 293.7, 329.6, 392.0, 440.0, 523.3, 587.3, 659.3, 784.0];
      const norm = Math.min(1, Math.max(0, Math.abs(p.delta_kg) / 42));
      const freq = scale[Math.min(scale.length - 1, Math.floor(norm * scale.length))];

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = p.is_new_low ? "sine" : "triangle";
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.09, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.17);

      // Chime harmonic bell on 10kg milestone crossings
      const prev = i > 0 ? points[i - 1].delta_kg : 0;
      if (Math.floor(Math.abs(p.delta_kg) / 10) > Math.floor(Math.abs(prev) / 10)) {
        const bell = ctx.createOscillator();
        const bg = ctx.createGain();
        bell.type = "sine";
        bell.frequency.setValueAtTime(freq * 2, ctx.currentTime);
        bg.gain.setValueAtTime(0.11, ctx.currentTime);
        bg.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
        bell.connect(bg);
        bg.connect(ctx.destination);
        bell.start();
        bell.stop(ctx.currentTime + 0.46);
      }

      i++;
    }, 150);
  }

  useEffect(() => () => stop(), []);

  const cur = playIdx >= 0 ? points[playIdx] : points[points.length - 1];

  return (
    <div style={{ padding: 16 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 14 }}>
        <button
          type="button"
          className={`fl-btn ${playing ? "active" : "primary"}`}
          onClick={playing ? stop : start}
        >
          {playing ? "■ Stop" : "▶ Play 48 weeks (5s)"}
        </button>
        <div style={{ fontVariantNumeric: "tabular-nums", fontSize: "0.86rem" }}>
          {cur ? `${cur.date} · ${cur.delta_kg.toFixed(1)} kg` : ""}
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "flex-end", gap: 3, height: 64 }}>
        {points.map((p, i) => {
          const h = Math.max(8, Math.round((Math.abs(p.delta_kg) / 42) * 100));
          const active = i === playIdx;
          return (
            <div
              key={p.date}
              style={{
                flex: 1,
                height: `${h}%`,
                borderRadius: 2,
                background: active ? "#f5f5f5" : i < playIdx ? "#4ade80" : "rgba(255,255,255,0.14)",
                transition: "background 0.1s",
              }}
            />
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================================
   #10 — Morphing Dynamic Island (smooth spring pill across modes)
   ============================================================================ */
export function Demo10DynamicIsland() {
  const [mode, setMode] = useState<"idle" | "day" | "plate" | "copied">("idle");

  return (
    <div style={{ padding: 16, display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
      <div
        className="lab-island"
        style={{
          width: mode === "idle" ? 210 : mode === "copied" ? 185 : 340,
          borderRadius: mode === "day" || mode === "plate" ? 18 : 999,
          padding: mode === "idle" || mode === "copied" ? "10px 18px" : "14px 18px",
        }}
      >
        {mode === "idle" && (
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.8rem" }}>
            <span style={{ color: "var(--fl-good)" }}>● 1,924 kcal avg</span>
            <span style={{ color: "var(--muted)" }}>120g P</span>
          </div>
        )}
        {mode === "day" && (
          <div style={{ fontSize: "0.8rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 600 }}>
              <span>Thu Dec 31 · Complete</span>
              <span style={{ color: "var(--fl-good)" }}>1,762 kcal · 112g P</span>
            </div>
            <div style={{ color: "var(--muted)", marginTop: 4, fontSize: "0.74rem" }}>
              −238 under target · 4 meals logged
            </div>
          </div>
        )}
        {mode === "plate" && (
          <div style={{ fontSize: "0.8rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 600 }}>
              <span>Plate · 2 items</span>
              <span style={{ color: "var(--fl-good)" }}>215 kcal · 14.2g P</span>
            </div>
            <div style={{ color: "var(--muted)", marginTop: 4, fontSize: "0.74rem" }}>
              130 mg Na · 480 mg K (K:Na 3.7:1)
            </div>
          </div>
        )}
        {mode === "copied" && (
          <div style={{ textAlign: "center", fontSize: "0.8rem", fontWeight: 600, color: "var(--fl-good)" }}>
            ✓ Copied mdht.me/foods/latest
          </div>
        )}
      </div>

      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {(
          [
            ["idle", "Summary"],
            ["day", "Day Focus"],
            ["plate", "Plate"],
            ["copied", "Copied ✓"],
          ] as const
        ).map(([m, label]) => (
          <button
            key={m}
            type="button"
            className={`fl-btn ${mode === m ? "active" : ""}`}
            style={{ height: 28, fontSize: "0.74rem" }}
            onClick={() => setMode(m)}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ============================================================================
   #11 — Cursor-Reactive Spotlight & Specular Card Borders
   ============================================================================ */
export function Demo11SpotlightCards() {
  const [pos, setPos] = useState<{ x: number; y: number; active: boolean }>({ x: 0, y: 0, active: false });

  const tiles = [
    { label: "Total Drop", val: "−37.2 kg", sub: "Since Jan 24, 2026" },
    { label: "7d Protein", val: "120g", sub: "100% ideal hit" },
    { label: "vs Avg Dieter", val: "5.0×", sub: "−37.2 vs −7.5 kg" },
  ];

  return (
    <div
      style={{
        padding: 16,
        display: "grid",
        gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
        gap: 10,
      }}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        setPos({ x: e.clientX - r.left, y: e.clientY - r.top, active: true });
      }}
      onPointerLeave={() => setPos((p) => ({ ...p, active: false }))}
    >
      {tiles.map((t, idx) => (
        <div
          key={t.label}
          style={{
            position: "relative",
            borderRadius: 10,
            padding: 1,
            background: pos.active
              ? `radial-gradient(220px circle at ${pos.x - idx * 140}px ${pos.y}px, rgba(74,222,128,0.65), rgba(255,255,255,0.08) 65%)`
              : "rgba(255,255,255,0.08)",
            transition: "background 0.1s",
          }}
        >
          <div
            style={{
              background: pos.active
                ? `radial-gradient(180px circle at ${pos.x - idx * 140}px ${pos.y}px, rgba(255,255,255,0.06), #080808 70%)`
                : "#080808",
              borderRadius: 9,
              padding: "16px 14px",
            }}
          >
            <div style={{ fontSize: "0.68rem", textTransform: "uppercase", letterSpacing: "0.14em", color: "var(--muted)" }}>
              {t.label}
            </div>
            <div style={{ fontSize: "1.4rem", fontWeight: 700, marginTop: 4, fontVariantNumeric: "tabular-nums" }}>
              {t.val}
            </div>
            <div style={{ fontSize: "0.72rem", color: "var(--muted)", marginTop: 2 }}>{t.sub}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
