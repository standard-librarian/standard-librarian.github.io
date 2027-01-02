// Pure Mathematical Generative Islamic Sacred-Geometry Art Engine (60fps High-DPI Canvas)
// ZERO AI-generated raster images — 100% live interactive vector/shader-grade mathematical craft.

export function mountArt(canvas, kind = "astrolabe", opts = {}) {
  const ctx = canvas.getContext("2d");
  const palette = opts.palette || {
    bg: "#070709",
    gold: "#ebc168",
    goldDim: "rgba(235, 193, 104, 0.28)",
    accent: "#38c9a8",
    crimson: "#d95344",
    ink: "#f5efe3"
  };

  let curKind = kind;
  let W = 400, H = 540, dpr = Math.min(window.devicePixelRatio || 1, 2);
  let mx = 0.5, my = 0.5, smx = 0.5, smy = 0.5, pulse = 0;
  let raf = 0, alive = true;

  function resize() {
    const r = canvas.parentElement ? canvas.parentElement.getBoundingClientRect() : canvas.getBoundingClientRect();
    W = Math.max(220, r.width);
    H = Math.max(220, r.height);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  const ro = new ResizeObserver(resize);
  if (canvas.parentElement) ro.observe(canvas.parentElement);
  resize();

  const onMove = (e) => {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    mx = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    my = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
  };
  window.addEventListener("pointermove", onMove, { passive: true });

  // Helper: subtle architectural corner registration + atmospheric gold radial bloom
  function drawBackdrop(t, accentHex) {
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, W, H);
    const gx = W * (0.45 + (smx - 0.5) * 0.25);
    const gy = H * (0.42 + (smy - 0.5) * 0.22);
    const g = ctx.createRadialGradient(gx, gy, 8, gx, gy, Math.max(W, H) * 0.72);
    g.addColorStop(0, accentHex || "rgba(235, 193, 104, 0.16)");
    g.addColorStop(0.5, "rgba(235, 193, 104, 0.04)");
    g.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Subtle 1px golden drafting perimeter hairlines
    ctx.strokeStyle = "rgba(235, 193, 104, 0.14)";
    ctx.lineWidth = 1;
    ctx.strokeRect(14, 14, W - 28, H - 28);
  }

  // 1. AL-ASTURLAB (OSS) — Stereographic Brass Astrolabe with Rotating Rete, Almucantars & Alidade
  function drawAstrolabe(t) {
    drawBackdrop(t, "rgba(56, 178, 224, 0.18)");
    const cx = W * 0.5, cy = H * 0.52, R = Math.min(W, H) * 0.37;

    // Kursi throne & suspension shackle at top
    ctx.strokeStyle = palette.gold;
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(cx, cy - R - 26, 11, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 32, cy - R + 2);
    ctx.quadraticCurveTo(cx - 14, cy - R - 18, cx, cy - R - 16);
    ctx.quadraticCurveTo(cx + 14, cy - R - 18, cx + 32, cy - R + 2);
    ctx.stroke();

    // Outer Mater bezel + 72 crisp degree ticks
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.strokeStyle = palette.gold; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, R * 0.88, 0, Math.PI * 2); ctx.strokeStyle = palette.goldDim; ctx.lineWidth = 1; ctx.stroke();
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      const inner = i % 6 === 0 ? R * 0.88 : R * 0.93;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
      ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
      ctx.strokeStyle = i % 6 === 0 ? palette.gold : "rgba(235,193,104,0.35)";
      ctx.lineWidth = i % 6 === 0 ? 1.2 : 0.7;
      ctx.stroke();
    }

    // Clipped Tympan stereographic almucantar altitude arcs (Cairo 30°N)
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, R * 0.87, 0, Math.PI * 2); ctx.clip();
    ctx.strokeStyle = "rgba(72, 202, 228, 0.34)";
    ctx.lineWidth = 0.9;
    for (let k = 1; k <= 5; k++) {
      ctx.beginPath();
      ctx.arc(cx, cy - R * (0.34 + k * 0.04), R * (0.22 + k * 0.14), 0, Math.PI * 2);
      ctx.stroke();
    }
    // Meridian & East-West horizon axes
    ctx.strokeStyle = "rgba(235, 193, 104, 0.25)";
    ctx.beginPath(); ctx.moveTo(cx, cy - R); ctx.lineTo(cx, cy + R); ctx.moveTo(cx - R, cy); ctx.lineTo(cx + R, cy); ctx.stroke();
    ctx.restore();

    // Rotating Eccentric Rete (Zodiac Ring + 8 Flame Star Pointers)
    const reteAng = t * 0.28 + (smx - 0.5) * 1.4 + pulse * 1.2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(reteAng);
    ctx.strokeStyle = palette.gold;
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, -R * 0.18, R * 0.56, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.arc(0, -R * 0.18, R * 0.50, 0, Math.PI * 2); ctx.stroke();

    // 8 Curved Flame Star Pointers (Shazaya)
    for (let s = 0; s < 8; s++) {
      const sa = (s / 8) * Math.PI * 2;
      const sx = Math.cos(sa) * R * 0.56;
      const sy = -R * 0.18 + Math.sin(sa) * R * 0.56;
      const tx = Math.cos(sa + 0.14) * R * 0.78;
      const ty = Math.sin(sa + 0.14) * R * 0.78;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo((sx + tx) * 0.5 + 8, (sy + ty) * 0.5 - 8, tx, ty);
      ctx.strokeStyle = s % 2 === 0 ? "#f7d98c" : "#4cd3e0";
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.beginPath(); ctx.arc(tx, ty, 2.6, 0, Math.PI * 2);
      ctx.fillStyle = s % 2 === 0 ? "#f7d98c" : "#4cd3e0"; ctx.fill();
    }
    ctx.restore();

    // Sweeping Alidade sight-rule tracking pointer Y
    const aliAng = -0.6 + (smy - 0.5) * 1.8 + Math.sin(t * 0.5) * 0.12;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(aliAng);
    ctx.strokeStyle = "#4cd3e0";
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-R * 0.94, 0); ctx.lineTo(R * 0.94, 0); ctx.stroke();
    ctx.fillStyle = "#4cd3e0";
    ctx.beginPath(); ctx.moveTo(R * 0.98, 0); ctx.lineTo(R * 0.86, -4); ctx.lineTo(R * 0.86, 4); ctx.closePath(); ctx.fill();
    ctx.restore();

    // Center Qutb brass pin
    ctx.beginPath(); ctx.arc(cx, cy, 7, 0, Math.PI * 2); ctx.fillStyle = palette.bg; ctx.fill();
    ctx.strokeStyle = palette.gold; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, 2.6, 0, Math.PI * 2); ctx.fillStyle = palette.gold; ctx.fill();
  }

  // 2. AL-MAIDAH (Foods) — 12-Fold Generative Shamsa Macro Mandala (Calories / Protein / Carbs / Fat)
  function drawMaidah(t) {
    drawBackdrop(t, "rgba(235, 168, 72, 0.22)");
    const cx = W * 0.5, cy = H * 0.5, R = Math.min(W, H) * 0.38;

    // 4 Concentric Macro Rings (1620 kcal · 154g P · Carbs · Fat)
    const rings = [
      { r: R * 1.0, frac: 0.92, col: palette.gold, w: 2.2, spd: 0.18 },
      { r: R * 0.82, frac: 0.86, col: "#38c9a8", w: 2.6, spd: -0.24 },
      { r: R * 0.64, frac: 0.62, col: "#e07b42", w: 1.8, spd: 0.32 },
      { r: R * 0.46, frac: 0.44, col: "#f7d98c", w: 1.4, spd: -0.4 }
    ];
    rings.forEach(rg => {
      ctx.beginPath(); ctx.arc(cx, cy, rg.r, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(235,193,104,0.14)"; ctx.lineWidth = 1; ctx.stroke();
      const start = t * rg.spd + (smx - 0.5) * 0.8;
      ctx.beginPath(); ctx.arc(cx, cy, rg.r, start, start + Math.PI * 2 * rg.frac);
      ctx.strokeStyle = rg.col; ctx.lineWidth = rg.w; ctx.stroke();
    });

    // 12-Fold Illuminated Shamsa Star Rosette breathing in center
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(t * 0.14 + (smx - 0.5) * 0.5);
    const breath = 1 + Math.sin(t * 1.6) * 0.03 + pulse * 0.08;
    ctx.scale(breath, breath);
    for (let layer = 0; layer < 2; layer++) {
      const pts = 12;
      const rOut = R * (layer === 0 ? 0.78 : 0.56);
      const rIn = rOut * 0.48;
      ctx.beginPath();
      for (let i = 0; i <= pts * 2; i++) {
        const a = (i / (pts * 2)) * Math.PI * 2 + layer * (Math.PI / pts);
        const rad = i % 2 === 0 ? rOut : rIn;
        const x = Math.cos(a) * rad, y = Math.sin(a) * rad;
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = layer === 0 ? "rgba(235,193,104,0.08)" : "rgba(56,201,168,0.10)";
      ctx.fill();
      ctx.strokeStyle = layer === 0 ? palette.gold : "#38c9a8";
      ctx.lineWidth = 1.2; ctx.stroke();
    }
    // 12 radial proportion chords
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * R * 0.96, Math.sin(a) * R * 0.96);
      ctx.strokeStyle = "rgba(235,193,104,0.18)"; ctx.lineWidth = 0.7; ctx.stroke();
    }
    ctx.restore();

    // Inner glowing nucleus
    ctx.beginPath(); ctx.arc(cx, cy, 10, 0, Math.PI * 2);
    ctx.fillStyle = palette.gold; ctx.fill();
  }

  // 3. AL-WARRAQ (Posts) — Ibn Muqla Proportional Canon (Alif = 7 Nuqat) + Harmonic Reed Wave
  function drawWarraq(t) {
    drawBackdrop(t, "rgba(217, 83, 68, 0.18)");
    const cx = W * 0.5, cy = H * 0.5, R = Math.min(W, H) * 0.35;

    // Proportional Alif Circle (Diameter = 7 Nuqat)
    ctx.strokeStyle = palette.gold;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);

    // Intersecting geometric construction circles (Ibn Muqla golden geometry)
    ctx.strokeStyle = "rgba(235, 193, 104, 0.2)";
    ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.arc(cx - R * 0.5, cy, R * 0.5, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + R * 0.5, cy, R * 0.5, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - R * 1.15, cy); ctx.lineTo(cx + R * 1.15, cy); ctx.stroke();

    // Vertical Golden Alif Stroke
    const alifX = cx - R * 0.12;
    ctx.strokeStyle = palette.ink;
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(alifX, cy - R); ctx.lineTo(alifX, cy + R); ctx.stroke();
    // Calligraphic beveled nib terminals
    ctx.fillStyle = palette.gold;
    ctx.fillRect(alifX - 6, cy - R - 2, 12, 3);
    ctx.fillRect(alifX - 6, cy + R - 1, 12, 3);

    // Exactly 7 Stacked Glowing Rhombic Nuqta Diamonds breathing subtly along X
    const dSize = (R * 2) / 7;
    for (let i = 0; i < 7; i++) {
      const ny = (cy - R) + dSize * (i + 0.5);
      const waveX = Math.sin(t * 2.1 + i * 0.55) * 4 + (smx - 0.5) * 14;
      const nx = alifX + dSize * 0.85 + waveX;
      const hr = dSize * 0.45;
      ctx.beginPath();
      ctx.moveTo(nx, ny - hr); ctx.lineTo(nx + hr, ny); ctx.lineTo(nx, ny + hr); ctx.lineTo(nx - hr, ny);
      ctx.closePath();
      ctx.fillStyle = i === 3 ? palette.gold : "rgba(217, 83, 68, 0.88)";
      ctx.fill();
      ctx.strokeStyle = palette.gold; ctx.lineWidth = 1; ctx.stroke();
    }

    // Flowing reed-pen calligraphic sine ribbons behind the canon
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      for (let x = -R * 1.1; x <= R * 1.1; x += 6) {
        const y = Math.sin(x * 0.025 + t * (1.2 + k * 0.3) + k * 1.4) * (24 + (smy - 0.5) * 28);
        x === -R * 1.1 ? ctx.moveTo(cx + x, cy + y) : ctx.lineTo(cx + x, cy + y);
      }
      ctx.strokeStyle = k === 0 ? "rgba(235,193,104,0.45)" : "rgba(217,83,68,0.22)";
      ctx.lineWidth = k === 0 ? 1.5 : 1;
      ctx.stroke();
    }
  }

  // 4. AL-MIZAN (Weight) — Suspended Physics Brass Balance + Shift-Invariant 48-Week Trajectory Arc
  function drawMizan(t) {
    drawBackdrop(t, "rgba(56, 201, 168, 0.20)");
    const cx = W * 0.5, cy = H * 0.48, R = Math.min(W, H) * 0.36;

    // Background 48-Week Descent Harmonic Curve (−37.2 kg trajectory silhouette!)
    ctx.beginPath();
    for (let i = 0; i <= 48; i++) {
      const px = cx - R * 1.05 + (i / 48) * R * 2.1;
      const drop = Math.pow(i / 48, 0.82) * R * 0.92 + Math.sin(i * 0.55 + t) * 4;
      const py = cy - R * 0.45 + drop;
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.strokeStyle = "rgba(56, 201, 168, 0.55)";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Central brass pillar & finial
    ctx.strokeStyle = palette.gold;
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(cx, cy - R * 0.95); ctx.lineTo(cx, cy + R * 0.85); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - R * 0.42, cy + R * 0.85); ctx.lineTo(cx + R * 0.42, cy + R * 0.85); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy - R * 0.95, 6, 0, Math.PI * 2); ctx.fillStyle = palette.gold; ctx.fill();

    // Damped oscillating brass balance beam (tilted gracefully showing progress delta!)
    const tilt = -0.14 + Math.sin(t * 1.2) * 0.045 + (smx - 0.5) * 0.24;
    const beamY = cy - R * 0.58;
    const arm = R * 0.82;
    const lx = cx - Math.cos(tilt) * arm, ly = beamY - Math.sin(tilt) * arm;
    const rx = cx + Math.cos(tilt) * arm, ry = beamY + Math.sin(tilt) * arm;

    ctx.strokeStyle = palette.gold; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(rx, ry); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, beamY, 7, 0, Math.PI * 2); ctx.fillStyle = palette.bg; ctx.fill(); ctx.stroke();

    // Two suspended brass pans with delicate chains
    [[lx, ly, "#38c9a8"], [rx, ry, palette.gold]].forEach(([px, py, col]) => {
      const drop = R * 0.68;
      ctx.strokeStyle = "rgba(235, 193, 104, 0.58)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - 24, py + drop); ctx.moveTo(px, py); ctx.lineTo(px + 24, py + drop); ctx.stroke();
      ctx.beginPath(); ctx.arc(px, py + drop, 26, 0, Math.PI);
      ctx.fillStyle = col === "#38c9a8" ? "rgba(56,201,168,0.22)" : "rgba(235,193,104,0.18)";
      ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 1.8; ctx.stroke();
    });
  }

  // 5. AL-MAJLIS (Hire) — Perspective Mamluk Pointed Arch Cathedral + Pulsing Brass Lantern
  function drawMajlis(t) {
    drawBackdrop(t, "rgba(235, 193, 104, 0.20)");
    const cx = W * 0.5, baseY = H * 0.84;

    // 7 Nested Pointed Mamluk Arches receding into 3D parallax depth!
    for (let i = 0; i < 7; i++) {
      const depth = i / 6;
      const sc = 1 - depth * 0.58;
      const aw = Math.min(W * 0.72, 280) * sc;
      const ah = Math.min(H * 0.68, 360) * sc;
      const ox = (smx - 0.5) * 42 * depth;
      const oy = (smy - 0.5) * 26 * depth;
      const x = cx + ox, y = baseY - depth * 44 + oy;

      ctx.beginPath();
      ctx.moveTo(x - aw / 2, y);
      ctx.lineTo(x - aw / 2, y - ah * 0.54);
      ctx.quadraticCurveTo(x - aw / 2, y - ah * 0.92, x, y - ah);
      ctx.quadraticCurveTo(x + aw / 2, y - ah * 0.92, x + aw / 2, y - ah * 0.54);
      ctx.lineTo(x + aw / 2, y);
      ctx.strokeStyle = i === 0 ? palette.gold : `rgba(235, 193, 104, ${(0.62 - depth * 0.44).toFixed(2)})`;
      ctx.lineWidth = i === 0 ? 2.2 : 1.2;
      ctx.stroke();
    }

    // Hanging Geometric Brass Mosque Lantern glowing at focal center
    const lx = cx + (smx - 0.5) * 18 + Math.sin(t * 1.1) * 4;
    const ly = H * 0.42 + (smy - 0.5) * 10;
    const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 92 + Math.sin(t * 2.4) * 10);
    glow.addColorStop(0, "rgba(255, 224, 138, 0.72)");
    glow.addColorStop(0.45, "rgba(235, 193, 104, 0.16)");
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(lx, ly, 104, 0, Math.PI * 2); ctx.fill();

    ctx.strokeStyle = palette.gold; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(cx, 14); ctx.lineTo(lx, ly - 18); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(lx, ly - 18); ctx.lineTo(lx + 13, ly); ctx.lineTo(lx, ly + 22); ctx.lineTo(lx - 13, ly); ctx.closePath();
    ctx.fillStyle = "#ffe59e"; ctx.fill(); ctx.stroke();
  }

  // 6. AL-KHIZANAH (About) — 4-Pillar Identity Constellation (Technical · Math · Islamic Scholarship · Personal)
  function drawKhizanah(t) {
    drawBackdrop(t, "rgba(130, 110, 230, 0.18)");
    const cx = W * 0.5, cy = H * 0.5, R = Math.min(W, H) * 0.34;

    // 4 Orbiting Pillars of Medhat's Real Identity Graph
    const pillars = [
      { lbl: "GO & AI", ang: 0, col: "#56a8ff" },
      { lbl: "MATH & LOGIC", ang: Math.PI / 2, col: "#38c9a8" },
      { lbl: "KALĀM & MANṬIQ", ang: Math.PI, col: palette.gold },
      { lbl: "BOOKS & WEIGHT", ang: Math.PI * 1.5, col: "#e07b42" }
    ];

    // Sacred octagonal orbital guide
    ctx.strokeStyle = "rgba(235,193,104,0.22)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, R * 0.52, 0, Math.PI * 2); ctx.stroke();

    const rot = t * 0.22 + (smx - 0.5) * 0.9;
    const coords = pillars.map((p, i) => {
      const a = p.ang + rot;
      return { x: cx + Math.cos(a) * R, y: cy + Math.sin(a) * R, col: p.col, lbl: p.lbl };
    });

    // Interconnected graph edges
    ctx.strokeStyle = "rgba(235,193,104,0.34)"; ctx.lineWidth = 1;
    coords.forEach((a, i) => {
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(a.x, a.y); ctx.stroke();
      const b = coords[(i + 1) % coords.length];
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    });

    // Nodes + micro sub-satellites
    coords.forEach((n, i) => {
      for (let s = 0; s < 3; s++) {
        const sa = rot * -2 + s * 2.1 + i;
        const sx = n.x + Math.cos(sa) * 26, sy = n.y + Math.sin(sa) * 26;
        ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(sx, sy);
        ctx.strokeStyle = "rgba(255,255,255,0.22)"; ctx.lineWidth = 0.8; ctx.stroke();
        ctx.beginPath(); ctx.arc(sx, sy, 2.5, 0, Math.PI * 2); ctx.fillStyle = n.col; ctx.fill();
      }
      ctx.beginPath(); ctx.arc(n.x, n.y, 7.5, 0, Math.PI * 2);
      ctx.fillStyle = palette.bg; ctx.fill(); ctx.strokeStyle = n.col; ctx.lineWidth = 2; ctx.stroke();
    });

    // Central Root Node ("MDHT")
    ctx.beginPath(); ctx.arc(cx, cy, 12, 0, Math.PI * 2);
    ctx.fillStyle = palette.gold; ctx.fill();
  }

  function frame(now) {
    if (!alive) return;
    const t = now * 0.001;
    smx += (mx - smx) * 0.08;
    smy += (my - smy) * 0.08;
    pulse *= 0.92;

    if (curKind === "astrolabe") drawAstrolabe(t);
    else if (curKind === "maidah") drawMaidah(t);
    else if (curKind === "warraq") drawWarraq(t);
    else if (curKind === "mizan") drawMizan(t);
    else if (curKind === "majlis") drawMajlis(t);
    else drawKhizanah(t);

    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);

  return {
    setKind(next) { curKind = next; pulse = 1; },
    setPalette(next) { Object.assign(palette, next); pulse = 0.6; },
    destroy() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); window.removeEventListener("pointermove", onMove); }
  };
}
