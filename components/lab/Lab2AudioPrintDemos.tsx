"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from "react";
import type { WeightProgressPoint, WeightProgressSummary } from "@/lib/weights";
import { DAILY_TARGETS, type DailyFoodLog } from "@/lib/daily-food-baseline";

/* ============================================================================
   R2 #09 — TR-808 / Pocket Operator Meal Step Sequencer
   ============================================================================ */
export function DemoR209StepSequencer() {
  const days = ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"];
  const tracks = [
    { name: "PROT", freq: 523.25, color: "#4ade80" },
    { name: "MEAL", freq: 329.63, color: "#60a5fa" },
    { name: "SNK", freq: 783.99, color: "#fbbf24" },
    { name: "CUT", freq: 130.81, color: "#f5f5f5" },
  ];

  // Seeded from Medhat's real week (Sat 26 .. Fri 01)
  const [grid, setGrid] = useState<boolean[][]>([
    [false, false, true, true, true, true, false], // High protein hit
    [false, false, true, true, true, true, true],  // Meal logged
    [false, false, true, false, true, true, false], // Snacks
    [false, false, false, false, true, true, false], // Complete cut day bass pulse
  ]);
  const [playing, setPlaying] = useState(false);
  const [step, setStep] = useState(-1);
  const gridRef = useRef(grid);
  gridRef.current = grid;

  useEffect(() => {
    if (!playing) return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    let cur = 0;

    const id = window.setInterval(() => {
      setStep(cur);
      tracks.forEach((tr, r) => {
        if (!gridRef.current[r][cur]) return;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = r === 3 ? "sine" : r === 2 ? "square" : "triangle";
        osc.frequency.setValueAtTime(tr.freq, ctx.currentTime);
        if (r === 3) osc.frequency.exponentialRampToValueAtTime(55, ctx.currentTime + 0.16);
        g.gain.setValueAtTime(r === 2 ? 0.035 : 0.075, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.17);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.18);
      });
      cur = (cur + 1) % 7;
    }, 240);

    return () => {
      window.clearInterval(id);
      ctx.close().catch(() => {});
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing]);

  return (
    <div style={{ padding: 14 }}>
      <div style={{ display: "grid", gridTemplateColumns: "46px repeat(7, 1fr)", gap: 5, alignItems: "center" }}>
        <div />
        {days.map((d, c) => (
          <div
            key={d}
            style={{
              textAlign: "center",
              fontSize: "0.66rem",
              color: step === c ? "#f5f5f5" : "var(--muted)",
              fontWeight: step === c ? 700 : 500,
            }}
          >
            {d}
          </div>
        ))}

        {tracks.map((tr, r) => (
          <div key={tr.name} style={{ display: "contents" }}>
            <span style={{ fontSize: "0.64rem", color: "var(--muted)", letterSpacing: "0.1em" }}>
              {tr.name}
            </span>
            {days.map((d, c) => {
              const on = grid[r][c];
              const lit = step === c;
              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  onClick={() =>
                    setGrid((prev) =>
                      prev.map((row, ri) =>
                        ri === r ? row.map((v, ci) => (ci === c ? !v : v)) : row
                      )
                    )
                  }
                  style={{
                    height: 26,
                    borderRadius: 5,
                    border: lit ? "1px solid #fff" : "1px solid var(--line-strong)",
                    background: on ? tr.color : "#090909",
                    opacity: on ? (lit ? 1 : 0.78) : 0.45,
                    cursor: "pointer",
                  }}
                  aria-label={`${tr.name} ${d}`}
                />
              );
            })}
          </div>
        ))}
      </div>

      <div className="lab-demo-bar" style={{ padding: "10px 0 0", borderTop: 0 }}>
        <button
          type="button"
          className={`fl-btn ${playing ? "active" : "primary"}`}
          style={{ height: 28, fontSize: "0.74rem" }}
          onClick={() => {
            setPlaying((p) => !p);
            if (playing) setStep(-1);
          }}
        >
          {playing ? "■ Stop Beat" : "▶ Play Week Rhythm"}
        </button>
        <span>Tap pads to remix your week</span>
      </div>
    </div>
  );
}

/* ============================================================================
   R2 #10 — Spinning 33 RPM Vinyl Year Disc (tightening spiral groove)
   ============================================================================ */
export function DemoR210VinylDisc({ points }: { points: WeightProgressPoint[] }) {
  const [idx, setIdx] = useState(points.length - 1);
  const [spinning, setSpinning] = useState(true);
  const pt = points[idx] ?? points[0];

  // Spiral groove path from outer edge (r=86) inward as progress increases (r=34)
  const groovePath = points
    .map((p, i) => {
      const t = i / Math.max(1, points.length - 1);
      const turns = 4.2;
      const angle = t * Math.PI * 2 * turns;
      const r = 86 - (Math.abs(p.delta_kg) / 45) * 48;
      const x = 100 + r * Math.cos(angle);
      const y = 100 + r * Math.sin(angle);
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  const armAngle = -14 + (idx / Math.max(1, points.length - 1)) * 28;

  return (
    <div style={{ padding: 14, display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap" }}>
      <svg viewBox="0 0 230 200" style={{ width: 205, height: 178, flexShrink: 0 }}>
        {/* Spinning platter */}
        <g className={spinning ? "lab-vinyl-spin" : ""} style={{ transformOrigin: "100px 100px" }}>
          <circle cx="100" cy="100" r="94" fill="#090909" stroke="#2a2a2a" strokeWidth="2" />
          <circle cx="100" cy="100" r="88" fill="none" stroke="rgba(255,255,255,0.06)" />
          <circle cx="100" cy="100" r="68" fill="none" stroke="rgba(255,255,255,0.06)" />
          <circle cx="100" cy="100" r="48" fill="none" stroke="rgba(255,255,255,0.06)" />
          <path d={groovePath} fill="none" stroke="#4ade80" strokeWidth="1.4" opacity="0.82" />
          {/* Center record label */}
          <circle cx="100" cy="100" r="24" fill="#141414" stroke="#4ade80" strokeWidth="1.2" />
          <text x="100" y="98" textAnchor="middle" fill="#f5f5f5" fontSize="7" fontWeight="700">MDHT</text>
          <text x="100" y="108" textAnchor="middle" fill="#4ade80" fontSize="6.5">33 RPM</text>
          <circle cx="100" cy="100" r="3" fill="#000" />
        </g>

        {/* Tonearm */}
        <g
          style={{
            transformOrigin: "208px 34px",
            transform: `rotate(${armAngle}deg)`,
            transition: "transform 0.35s ease",
          }}
        >
          <circle cx="208" cy="34" r="10" fill="#1f1f1f" stroke="#525252" />
          <line x1="208" y1="34" x2="152" y2="128" stroke="#d4d4d4" strokeWidth="2.5" strokeLinecap="round" />
          <rect x="145" y="124" width="10" height="14" rx="2" fill="#ff5500" transform="rotate(30 150 131)" />
        </g>
      </svg>

      <div style={{ flex: 1, minWidth: 160 }}>
        <div style={{ fontSize: "0.7rem", textTransform: "uppercase", letterSpacing: "0.14em", color: "var(--muted)" }}>
          Track {idx + 1} / {points.length} · {pt.date}
        </div>
        <div style={{ fontSize: "1.45rem", fontWeight: 700, color: "var(--fl-good)", marginTop: 4, fontVariantNumeric: "tabular-nums" }}>
          {pt.delta_kg.toFixed(1)} kg
        </div>
        <input
          type="range"
          min={0}
          max={points.length - 1}
          value={idx}
          onChange={(e) => setIdx(Number(e.target.value))}
          style={{ width: "100%", accentColor: "#4ade80", marginTop: 10 }}
          aria-label="Move vinyl tonearm"
        />
        <button
          type="button"
          className="fl-btn subtle"
          style={{ marginTop: 6 }}
          onClick={() => setSpinning((s) => !s)}
        >
          {spinning ? "Pause platter" : "Spin 33 RPM"}
        </button>
      </div>
    </div>
  );
}

/* ============================================================================
   R2 #11 — Braun / Walkman Cassette Tape Deck Archive
   ============================================================================ */
export function DemoR211CassetteDeck({ points }: { points: WeightProgressPoint[] }) {
  const [idx, setIdx] = useState(points.length - 1);
  const [mode, setMode] = useState<"idle" | "rew" | "ff">("idle");
  const pt = points[idx] ?? points[0];

  function scrub(dir: -1 | 1) {
    setMode(dir < 0 ? "rew" : "ff");
    setIdx((prev) => Math.max(0, Math.min(points.length - 1, prev + dir * 4)));
    setTimeout(() => setMode("idle"), 360);
  }

  const pct = idx / Math.max(1, points.length - 1);

  return (
    <div style={{ padding: 14 }}>
      <div className="lab-cassette">
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.66rem", letterSpacing: "0.14em", color: "#a3a3a3" }}>
          <span>SIDE A · VOICE VERIFIED LOG</span>
          <span>WK {String(Math.round(pt.wk)).padStart(2, "0")} / 48</span>
        </div>

        <div className="lab-cassette-win">
          <div
            className={`lab-spool ${mode !== "idle" ? "fast" : ""}`}
            style={{ width: 32 + (1 - pct) * 14, height: 32 + (1 - pct) * 14 }}
          />
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: "1.15rem", fontWeight: 700, color: "#4ade80", fontVariantNumeric: "tabular-nums" }}>
              {pt.delta_kg.toFixed(1)} kg
            </div>
            <div style={{ fontSize: "0.7rem", color: "#a3a3a3" }}>{pt.date}</div>
          </div>
          <div
            className={`lab-spool ${mode !== "idle" ? "fast" : ""}`}
            style={{ width: 32 + pct * 14, height: 32 + pct * 14 }}
          />
        </div>

        <div style={{ display: "flex", justifyContent: "center", gap: 8, marginTop: 10 }}>
          <button type="button" className="fl-btn" style={{ height: 28 }} onClick={() => scrub(-1)}>
            ◀◀ REW
          </button>
          <button
            type="button"
            className="fl-btn"
            style={{ height: 28 }}
            onClick={() => setIdx(points.length - 1)}
          >
            ● LATEST
          </button>
          <button type="button" className="fl-btn" style={{ height: 28 }} onClick={() => scrub(1)}>
            FF ▶▶
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   R2 #12 — Tear-Off Perforated Shinkansen Nutrition Boarding Pass
   ============================================================================ */
export function DemoR212BoardingPass() {
  const [torn, setTorn] = useState(false);

  async function tearStub() {
    setTorn((t) => !t);
    try {
      await navigator.clipboard.writeText("https://mdht.me/foods/latest");
    } catch {
      // ignore
    }
  }

  return (
    <div style={{ padding: 14 }}>
      <div className="lab-pass-wrap">
        <div className="lab-pass-main">
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.66rem", letterSpacing: "0.14em", opacity: 0.6 }}>
            <span>MDHT AIR · 7D LOG</span>
            <span>CLASS: ON CUT</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "10px 0 8px", fontSize: "1.25rem", fontWeight: 700 }}>
            <span>DEC 26</span>
            <span style={{ opacity: 0.4 }}>→</span>
            <span>JAN 01</span>
          </div>
          <div style={{ display: "flex", gap: 16, fontSize: "0.74rem", fontVariantNumeric: "tabular-nums" }}>
            <div>
              <div style={{ opacity: 0.55, fontSize: "0.62rem" }}>AVG KCAL</div>
              <strong>1,924</strong>
            </div>
            <div>
              <div style={{ opacity: 0.55, fontSize: "0.62rem" }}>PROTEIN</div>
              <strong style={{ color: "#15803d" }}>120G</strong>
            </div>
            <div>
              <div style={{ opacity: 0.55, fontSize: "0.62rem" }}>DELTA</div>
              <strong>−76</strong>
            </div>
          </div>
        </div>

        <button
          type="button"
          className={`lab-pass-stub ${torn ? "torn" : ""}`}
          onClick={tearStub}
          title="Click to tear off & copy share link"
        >
          <span style={{ fontSize: "0.62rem", letterSpacing: "0.12em", opacity: 0.65 }}>
            {torn ? "COPIED ✓" : "TEAR STUB"}
          </span>
          <strong style={{ fontSize: "0.78rem", marginTop: 4 }}>mdht.me/7d</strong>
        </button>
      </div>
    </div>
  );
}

/* ============================================================================
   R2 #13 — Weekly "Nutrition Facts" Label + Real PNG Export
   ============================================================================ */
export function DemoR213NutritionFacts({ days }: { days: DailyFoodLog[] }) {
  const complete = days.filter((d) => d.status === "on_track").slice(0, 2);
  const avgK = complete.length
    ? Math.round(complete.reduce((a, d) => a + d.total_calories, 0) / complete.length)
    : 1924;
  const avgP = complete.length
    ? Math.round(complete.reduce((a, d) => a + d.total_protein, 0) / complete.length)
    : 120;

  function downloadLabel() {
    const c = document.createElement("canvas");
    c.width = 480;
    c.height = 560;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 480, 560);
    ctx.strokeStyle = "#000000";
    ctx.lineWidth = 6;
    ctx.strokeRect(14, 14, 452, 532);
    ctx.fillStyle = "#000000";
    ctx.font = "900 42px Helvetica, Arial, sans-serif";
    ctx.fillText("Nutrition Facts", 30, 66);
    ctx.fillRect(30, 80, 420, 12);
    ctx.font = "600 18px Helvetica, Arial, sans-serif";
    ctx.fillText("7 days per container (Dec 26 – Jan 1)", 30, 114);
    ctx.fillRect(30, 128, 420, 4);
    ctx.font = "800 22px Helvetica, Arial, sans-serif";
    ctx.fillText("Avg Calories", 30, 162);
    ctx.font = "900 46px Helvetica, Arial, sans-serif";
    ctx.fillText(String(avgK), 330, 168);
    ctx.fillRect(30, 184, 420, 8);
    ctx.font = "700 20px Helvetica, Arial, sans-serif";
    ctx.fillText(`Protein ${avgP}g`, 30, 224);
    ctx.fillText(`${Math.round((avgP / DAILY_TARGETS.protein_g) * 100)}% Target`, 320, 224);
    ctx.fillRect(30, 240, 420, 2);
    ctx.font = "15px Helvetica, Arial, sans-serif";
    ctx.fillText("INGREDIENTS: Tandoori chicken, shish tawook,", 30, 280);
    ctx.fillText("tuna, boiled eggs, cottage cheese, whole-wheat", 30, 304);
    ctx.fillText("toast, Greek yogurt, WonderFit, rice cakes,", 30, 328);
    ctx.fillText("tangerines, mint tea with stevia.", 30, 352);
    ctx.fillRect(30, 490, 420, 4);
    ctx.font = "700 15px monospace";
    ctx.fillText("MDHT.ME/FOODS/LATEST", 30, 522);

    const a = document.createElement("a");
    a.download = "mdht-weekly-nutrition-facts.png";
    a.href = c.toDataURL("image/png");
    a.click();
  }

  return (
    <div style={{ padding: 14 }}>
      <div className="lab-fda">
        <div style={{ fontSize: "1.45rem", fontWeight: 900, lineHeight: 1, letterSpacing: "-0.02em" }}>
          Nutrition Facts
        </div>
        <div style={{ fontSize: "0.72rem", borderBottom: "6px solid #000", paddingBottom: 4, marginTop: 2 }}>
          7 days per log · Serving size 1 complete day
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", borderBottom: "4px solid #000", padding: "6px 0" }}>
          <strong style={{ fontSize: "0.95rem" }}>Avg Calories</strong>
          <strong style={{ fontSize: "1.65rem", lineHeight: 1 }}>{avgK.toLocaleString()}</strong>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #000", padding: "5px 0", fontSize: "0.8rem" }}>
          <span><strong>Protein</strong> {avgP}g</span>
          <strong>{Math.round((avgP / DAILY_TARGETS.protein_g) * 100)}%</strong>
        </div>
        <div style={{ fontSize: "0.68rem", lineHeight: 1.4, marginTop: 6 }}>
          <strong>INGREDIENTS:</strong> Tandoori chicken, shish tawook, drained tuna, boiled eggs, cottage cheese, whole-wheat toast, Greek yogurt, WonderFit, rice cakes, tangerines, mint tea.
        </div>
      </div>
      <div className="lab-demo-bar" style={{ padding: "10px 0 0", borderTop: 0 }}>
        <span>Iconic weekly label</span>
        <button type="button" className="fl-btn primary" style={{ height: 28, fontSize: "0.74rem" }} onClick={downloadLabel}>
          Download PNG
        </button>
      </div>
    </div>
  );
}

/* ============================================================================
   R2 #14 — IBM 80-Column Progress Punch Card
   ============================================================================ */
export function DemoR214PunchCard({ summary }: { summary: WeightProgressSummary }) {
  const pts = summary.points;
  const minD = Math.min(-42, summary.peak_delta_kg);

  return (
    <div style={{ padding: 14 }}>
      <div className="lab-punchcard">
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.64rem", fontFamily: "monospace", letterSpacing: "0.1em", color: "#525252", marginBottom: 8 }}>
          <span>IBM 5081 · MDHT WEIGHT PROGRESS</span>
          <span>Δ {summary.total_delta_kg.toFixed(1)} KG · NO ABSOLUTES</span>
        </div>

        <svg viewBox="0 0 420 120" style={{ width: "100%", height: "auto", display: "block" }}>
          {/* Row guide numbers */}
          {[0, 10, 20, 30, 40].map((v, i) => (
            <text key={v} x="4" y={16 + i * 24} fill="rgba(0,0,0,0.35)" fontSize="8" fontFamily="monospace">
              -{v}
            </text>
          ))}

          {/* Punched holes letting #000 shine through */}
          {pts.map((p, i) => {
            const x = 28 + (i / Math.max(1, pts.length - 1)) * 380;
            const norm = Math.abs(p.delta_kg) / Math.abs(minD);
            const y = 10 + norm * 96;
            return (
              <rect
                key={p.date}
                x={x - 3}
                y={y - 5}
                width="6"
                height="10"
                rx="1"
                fill="#000000"
              />
            );
          })}
        </svg>

        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.62rem", fontFamily: "monospace", color: "#15803d", fontWeight: 700, marginTop: 6 }}>
          <span>VERIFIED: {summary.count} CHECK-INS · {summary.total_weeks} WKS</span>
          <span>PEAK {summary.peak_delta_kg.toFixed(1)} KG</span>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   R2 #15 — 35mm Darkroom Contact Sheet + Optical Magnifier Loupe
   ============================================================================ */
export function DemoR215ContactSheet() {
  const frames = [
    { code: "01A", img: "/days/images/grilled-chicken-salad.jpg", title: "Shish Tawook + Salad", meta: "390 kcal · 39g P", elite: true },
    { code: "02A", img: "/days/images/home-grilled-lunch.jpg", title: "Tandoori Chicken", meta: "460 kcal · 47g P", elite: true },
    { code: "03A", img: "/days/images/eggs-cottage-sandwich.jpg", title: "Eggs & Cottage Toast", meta: "540 kcal · 33g P", elite: false },
    { code: "04A", img: "/days/images/clean-cut-plate.jpg", title: "Tuna + Liver + Eggs", meta: "728 kcal · 78g P", elite: true },
    { code: "05A", img: "/days/images/latte.jpg", title: "No-Sugar Latte", meta: "135 kcal · 7g P", elite: false },
    { code: "06A", img: "/foods/images/wonderfit-greek-blueberry.jpg", title: "WonderFit Berry", meta: "90 kcal · 6g P", elite: false },
  ];
  const [loupe, setLoupe] = useState<{ x: number; y: number; active: boolean; frameIdx: number }>({
    x: 0,
    y: 0,
    active: false,
    frameIdx: 0,
  });

  return (
    <div style={{ padding: 14 }}>
      <div
        className="lab-contact-sheet"
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setLoupe((prev) => ({ ...prev, x: e.clientX - r.left, y: e.clientY - r.top, active: true }));
        }}
        onPointerLeave={() => setLoupe((prev) => ({ ...prev, active: false }))}
      >
        <div className="lab-sprockets">
          {Array.from({ length: 14 }).map((_, i) => <span key={i} />)}
        </div>
        <div className="lab-frames-grid">
          {frames.map((f, i) => (
            <div
              key={f.code}
              className="lab-frame"
              onMouseEnter={() => setLoupe((prev) => ({ ...prev, frameIdx: i }))}
            >
              <img src={f.img} alt={f.title} loading="lazy" />
              <span className="lab-frame-code">{f.code}</span>
              {f.elite && <span className="lab-wax-circle" title="Elite protein pick" />}
            </div>
          ))}
        </div>
        <div className="lab-sprockets">
          {Array.from({ length: 14 }).map((_, i) => <span key={i} />)}
        </div>

        {loupe.active && (
          <div
            className="lab-loupe"
            style={{ left: Math.max(54, Math.min(360, loupe.x)), top: Math.max(44, Math.min(160, loupe.y)) }}
          >
            <div style={{ fontSize: "0.62rem", color: "#4ade80", fontWeight: 700 }}>{frames[loupe.frameIdx].code}</div>
            <div style={{ fontSize: "0.7rem", fontWeight: 600 }}>{frames[loupe.frameIdx].title}</div>
            <div style={{ fontSize: "0.64rem", color: "#d4d4d4" }}>{frames[loupe.frameIdx].meta}</div>
          </div>
        )}
      </div>
    </div>
  );
}
