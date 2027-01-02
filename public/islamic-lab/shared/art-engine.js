// Museum-Grade 60fps Pure Mathematical Islamic Sacred-Geometry & Horological Art Engine
// ZERO AI-generated raster images — Supports native transparent chapter grounds (light OR dark).

export function mountArt(canvas, kind = "astrolabe", opts = {}) {
  const ctx = canvas.getContext("2d");
  const { palette: nestedPalette, ...directOpts } = opts || {};
  const palette = {
    bg: "#070709",
    transparent: false,
    lightMode: false,
    gold: "#ebc168",
    goldSoft: "rgba(235, 193, 104, 0.34)",
    goldFaint: "rgba(235, 193, 104, 0.14)",
    accent: "#38c9a8",
    crimson: "#d95344",
    ink: "#f5efe3",
    ...directOpts,
    ...(nestedPalette || {})
  };

  let curKind = kind;
  let W = 400, H = 400, dpr = Math.min(window.devicePixelRatio || 1, 2);
  let mx = 0.5, my = 0.5, smx = 0.5, smy = 0.5, pulse = 0;
  let raf = 0, alive = true;

  function resize() {
    const r = canvas.parentElement ? canvas.parentElement.getBoundingClientRect() : canvas.getBoundingClientRect();
    W = Math.max(200, r.width);
    H = Math.max(200, r.height);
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

  function prepStage(glowRgba) {
    ctx.clearRect(0, 0, W, H);
    if (!palette.transparent) {
      ctx.fillStyle = palette.bg;
      ctx.fillRect(0, 0, W, H);
    }
    const gx = W * (0.48 + (smx - 0.5) * 0.22);
    const gy = H * (0.46 + (smy - 0.5) * 0.20);
    const g = ctx.createRadialGradient(gx, gy, 6, gx, gy, Math.min(W, H) * 0.56);
    g.addColorStop(0, glowRgba);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  // 1. AL-ASTURLAB (OSS) — Museum Horological Stereographic Brass Astrolabe (Almucantars, Azimuths, Rete, Vernier Ticks, Specular Sheen)
  function drawAstrolabe(t) {
    prepStage(palette.lightMode ? "rgba(166,40,28,0.08)" : "rgba(72,202,228,0.18)");
    const cx = W * 0.5, cy = H * 0.53, R = Math.min(W, H) * 0.39;

    // Engraved Kursi throne + shackle ring
    ctx.strokeStyle = palette.gold; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(cx, cy - R - 20, 9.5, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 28, cy - R + 2);
    ctx.bezierCurveTo(cx - 16, cy - R - 16, cx - 6, cy - R - 12, cx, cy - R - 11);
    ctx.bezierCurveTo(cx + 6, cy - R - 12, cx + 16, cy - R - 16, cx + 28, cy - R + 2);
    ctx.stroke();

    // Outer Mater Bezel + 144 Vernier Sub-Ticks + 12 Cardinal Degree Markers
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.strokeStyle = palette.gold; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, R * 0.87, 0, Math.PI * 2); ctx.strokeStyle = palette.goldSoft; ctx.lineWidth = 1; ctx.stroke();
    for (let i = 0; i < 144; i++) {
      const a = (i / 144) * Math.PI * 2;
      const major = i % 12 === 0, mid = i % 4 === 0;
      const rIn = major ? R * 0.87 : mid ? R * 0.915 : R * 0.945;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn);
      ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
      ctx.strokeStyle = major ? palette.gold : palette.goldSoft;
      ctx.lineWidth = major ? 1.3 : 0.65;
      ctx.stroke();
    }

    // Tympanum Stereographic Projection (Almucantars + Azimuth Fan + Unequal Planetary Hours)
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, R * 0.865, 0, Math.PI * 2); ctx.clip();
    // Subtle brushed-brass specular sweep
    const sheenAng = t * 0.35;
    const sg = ctx.createLinearGradient(cx - R * Math.cos(sheenAng), cy - R * Math.sin(sheenAng), cx + R * Math.cos(sheenAng), cy + R * Math.sin(sheenAng));
    sg.addColorStop(0, "rgba(235,193,104,0)");
    sg.addColorStop(0.5, "rgba(235,193,104,0.09)");
    sg.addColorStop(1, "rgba(235,193,104,0)");
    ctx.fillStyle = sg; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);

    ctx.strokeStyle = "rgba(72, 202, 228, 0.32)"; ctx.lineWidth = 0.85;
    for (let k = 1; k <= 6; k++) {
      ctx.beginPath(); ctx.arc(cx, cy - R * (0.28 + k * 0.045), R * (0.16 + k * 0.125), 0, Math.PI * 2); ctx.stroke();
    }
    // Azimuth radiating curves from Cairo zenith
    ctx.strokeStyle = palette.goldFaint; ctx.lineWidth = 0.7;
    for (let m = -3; m <= 3; m++) {
      ctx.beginPath(); ctx.arc(cx + m * R * 0.34, cy - R * 0.44, R * 0.72, 0, Math.PI * 2); ctx.stroke();
    }
    // Tropics of Cancer & Capricorn + Equator
    [0.34, 0.56, 0.76].forEach(f => {
      ctx.beginPath(); ctx.arc(cx, cy, R * f, 0, Math.PI * 2);
      ctx.strokeStyle = palette.goldSoft; ctx.lineWidth = 0.75; ctx.stroke();
    });
    ctx.restore();

    // Rotating Eccentric Ecliptic Rete + 12 Curved Flame Star Pointers (Shazaya)
    const reteAng = t * 0.25 + (smx - 0.5) * 1.4 + pulse * 1.2;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(reteAng);
    ctx.strokeStyle = palette.gold; ctx.lineWidth = 2.3;
    ctx.beginPath(); ctx.arc(0, -R * 0.18, R * 0.55, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 0.85;
    ctx.beginPath(); ctx.arc(0, -R * 0.18, R * 0.48, 0, Math.PI * 2); ctx.stroke();

    for (let s = 0; s < 12; s++) {
      const sa = (s / 12) * Math.PI * 2;
      const sx = Math.cos(sa) * R * 0.55, sy = -R * 0.18 + Math.sin(sa) * R * 0.55;
      const tx = Math.cos(sa + 0.12) * R * (s % 2 === 0 ? 0.79 : 0.67);
      const ty = Math.sin(sa + 0.12) * R * (s % 2 === 0 ? 0.79 : 0.67);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo((sx + tx) * 0.5 + 7, (sy + ty) * 0.5 - 7, tx, ty);
      ctx.strokeStyle = s % 2 === 0 ? palette.gold : palette.accent;
      ctx.lineWidth = 1.4; ctx.stroke();
      const glowR = 2.4 + Math.sin(t * 3 + s) * 0.8;
      ctx.beginPath(); ctx.arc(tx, ty, glowR, 0, Math.PI * 2);
      ctx.fillStyle = s % 2 === 0 ? palette.gold : palette.accent; ctx.fill();
    }
    ctx.restore();

    // Sweeping Alidade Sighting Rule
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.55 + (smy - 0.5) * 1.6 + Math.sin(t * 0.45) * 0.1);
    ctx.strokeStyle = palette.accent; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-R * 0.94, 0); ctx.lineTo(R * 0.94, 0); ctx.stroke();
    ctx.fillStyle = palette.accent;
    ctx.beginPath(); ctx.moveTo(R * 0.98, 0); ctx.lineTo(R * 0.86, -3.5); ctx.lineTo(R * 0.86, 3.5); ctx.closePath(); ctx.fill();
    ctx.restore();

    ctx.beginPath(); ctx.arc(cx, cy, 6.5, 0, Math.PI * 2); ctx.fillStyle = palette.bg; ctx.fill();
    ctx.strokeStyle = palette.gold; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, 2.2, 0, Math.PI * 2); ctx.fillStyle = palette.gold; ctx.fill();
  }

  // 2. AL-MAIDAH (Foods) — Illuminated Ottoman/Mamluk 24-Petal Scalloped Shamsa Macro Sunburst
  function drawMaidah(t) {
    prepStage("rgba(235, 178, 78, 0.22)");
    const cx = W * 0.5, cy = H * 0.5, R = Math.min(W, H) * 0.41;

    // Calibrated Macro Perimeter Ticks (72 subdivisions)
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      const maj = i % 6 === 0;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * R * (maj ? 0.92 : 0.96), cy + Math.sin(a) * R * (maj ? 0.92 : 0.96));
      ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
      ctx.strokeStyle = maj ? palette.gold : palette.goldSoft;
      ctx.lineWidth = maj ? 1.2 : 0.6; ctx.stroke();
    }

    // Outer 24-Petal Illuminated Scalloped Shamsa Fleuron Corona
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * 0.08 + (smx - 0.5) * 0.4);
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      ctx.save(); ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(0, -R * 0.66);
      ctx.quadraticCurveTo(R * 0.085, -R * 0.78, 0, -R * 0.89);
      ctx.quadraticCurveTo(-R * 0.085, -R * 0.78, 0, -R * 0.66);
      ctx.fillStyle = i % 2 === 0 ? "rgba(235,193,104,0.12)" : "rgba(56,201,168,0.09)";
      ctx.fill();
      ctx.strokeStyle = i % 2 === 0 ? palette.gold : palette.accent;
      ctx.lineWidth = 0.95; ctx.stroke();
      // Tiny outer gold finial dot per fleuron
      ctx.beginPath(); ctx.arc(0, -R * 0.925, 1.4, 0, Math.PI * 2);
      ctx.fillStyle = palette.gold; ctx.fill();
      ctx.restore();
    }

    // 3 Concentric Calibrated Macro Arcs (Kcal · Protein · Balance)
    [
      { r: R * 0.70, frac: 0.92, col: palette.gold, w: 2.2, s: 0.14 },
      { r: R * 0.58, frac: 0.86, col: palette.accent, w: 2.6, s: -0.2 },
      { r: R * 0.44, frac: 0.65, col: "#e68548", w: 1.6, s: 0.25 }
    ].forEach(rg => {
      const st = t * rg.s;
      ctx.beginPath(); ctx.arc(0, 0, rg.r, st, st + Math.PI * 2 * rg.frac);
      ctx.strokeStyle = rg.col; ctx.lineWidth = rg.w; ctx.stroke();
    });

    // Inner 12-Fold Interlaced Geometric Star Polygon
    ctx.rotate(-t * 0.15);
    const breath = 1 + Math.sin(t * 1.5) * 0.025 + pulse * 0.06;
    ctx.scale(breath, breath);
    for (let layer = 0; layer < 2; layer++) {
      ctx.beginPath();
      const ro = R * (layer === 0 ? 0.52 : 0.34), ri = ro * 0.46;
      for (let i = 0; i <= 24; i++) {
        const a = (i / 24) * Math.PI * 2 + layer * (Math.PI / 12);
        const rad = i % 2 === 0 ? ro : ri;
        i === 0 ? ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad) : ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fillStyle = layer === 0 ? "rgba(235,193,104,0.14)" : "rgba(56,201,168,0.16)";
      ctx.fill();
      ctx.strokeStyle = layer === 0 ? palette.gold : palette.accent;
      ctx.lineWidth = 1.25; ctx.stroke();
    }
    ctx.restore();

    // Inner Luminous Nucleus
    ctx.beginPath(); ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fillStyle = palette.gold; ctx.fill();
  }

  // 3. AL-WARRAQ (Posts) — True Qalam-Nib Ibn Muqla Proportional Canon (Works on Both Pitch-Black & Warm Limestone!)
  function drawWarraq(t) {
    prepStage(palette.lightMode ? "rgba(166, 40, 28, 0.07)" : "rgba(217, 83, 68, 0.18)");
    const cx = W * 0.5, cy = H * 0.5, R = Math.min(W, H) * 0.37;
    const strokeMain = palette.lightMode ? "#16120e" : palette.ink;
    const strokeLine = palette.lightMode ? "rgba(22, 18, 14, 0.24)" : "rgba(235, 193, 104, 0.26)";
    const accentGold = palette.lightMode ? "#a6281c" : palette.gold;

    // Master Alif Circle + Compass Construction Tangents + Micro Ruler Ticks
    ctx.strokeStyle = accentGold; ctx.lineWidth = 1.3; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = strokeLine; ctx.lineWidth = 0.85;
    ctx.beginPath(); ctx.arc(cx - R * 0.48, cy, R * 0.52, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + R * 0.48, cy, R * 0.52, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - R * 1.18, cy); ctx.lineTo(cx + R * 1.18, cy); ctx.stroke();
    // Top & bottom tangent baseline rules
    ctx.beginPath();
    ctx.moveTo(cx - R * 0.85, cy - R); ctx.lineTo(cx + R * 0.85, cy - R);
    ctx.moveTo(cx - R * 0.85, cy + R); ctx.lineTo(cx + R * 0.85, cy + R);
    ctx.stroke();

    // True 35°-Beveled Reed Qalam-Nib Alif Profile (Tapered Tarwis Head & Graceful Foot — NO blunt white bar!)
    const ax = cx - R * 0.14;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(ax - 7, cy - R + 5);      // 35° oblique nib entry (Tarwis)
    ctx.lineTo(ax + 4, cy - R - 2);
    ctx.quadraticCurveTo(ax + 6, cy, ax + 3, cy + R - 10);
    ctx.quadraticCurveTo(ax + 1, cy + R + 2, ax - 3, cy + R + 1); // tapered foot
    ctx.quadraticCurveTo(ax - 1, cy, ax - 5, cy - R + 14);
    ctx.closePath();
    ctx.fillStyle = strokeMain;
    ctx.fill();
    ctx.strokeStyle = accentGold; ctx.lineWidth = 0.8; ctx.stroke();
    ctx.restore();

    // Exactly 7 Translucent Beveled Rhombic Nuqta Diamonds (Exact 1/7 Alif Height!)
    const dStep = (R * 2) / 7;
    for (let i = 0; i < 7; i++) {
      const ny = (cy - R) + dStep * (i + 0.5);
      const sway = Math.sin(t * 1.8 + i * 0.5) * 3.5 + (smx - 0.5) * 10;
      const nx = ax + dStep * 0.95 + sway;
      const hr = dStep * 0.44;

      // Outer beveled diamond
      ctx.beginPath();
      ctx.moveTo(nx, ny - hr); ctx.lineTo(nx + hr, ny); ctx.lineTo(nx, ny + hr); ctx.lineTo(nx - hr, ny); ctx.closePath();
      ctx.fillStyle = i === 3
        ? (palette.lightMode ? "rgba(166,40,28,0.88)" : "rgba(235,193,104,0.85)")
        : (palette.lightMode ? "rgba(166,40,28,0.22)" : "rgba(217,83,68,0.34)");
      ctx.fill();
      ctx.strokeStyle = accentGold; ctx.lineWidth = 1.1; ctx.stroke();

      // Inner jewel facet
      const ir = hr * 0.45;
      ctx.beginPath();
      ctx.moveTo(nx, ny - ir); ctx.lineTo(nx + ir, ny); ctx.lineTo(nx, ny + ir); ctx.lineTo(nx - ir, ny); ctx.closePath();
      ctx.fillStyle = i === 3 ? strokeMain : accentGold; ctx.fill();
    }

    // Fine Calligraphic Reed Harmonic Arcs (Bāʾ & Wāw geometric curves)
    for (let k = 0; k < 2; k++) {
      ctx.beginPath();
      for (let x = -R * 1.1; x <= R * 1.1; x += 5) {
        const y = Math.sin(x * 0.022 + t * (1.1 + k * 0.35) + k * 1.7) * (20 + (smy - 0.5) * 20);
        x === -R * 1.1 ? ctx.moveTo(cx + x, cy + y) : ctx.lineTo(cx + x, cy + y);
      }
      ctx.strokeStyle = k === 0 ? accentGold : strokeLine;
      ctx.lineWidth = k === 0 ? 1.2 : 0.8; ctx.stroke();
    }
  }

  // 4. AL-MIZAN (Weight) — Precision Mīzān al-Ḥikma Horological Balance (Fulcrum Arc, Plumb Needle, Poise Weights, Dedicated Lower Delta Arc!)
  function drawMizan(t) {
    prepStage("rgba(56, 201, 168, 0.20)");
    const cx = W * 0.5, cy = H * 0.47, R = Math.min(W, H) * 0.39;

    // 1. Dedicated Lower Graduated Trajectory Arc (Generous clearance cleanly BELOW the pedestal plinth!)
    const arcCy = cy - R * 0.02;
    ctx.strokeStyle = palette.goldSoft; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(cx, arcCy, R * 0.96, Math.PI * 0.24, Math.PI * 0.76); ctx.stroke();
    for (let i = 0; i <= 24; i++) {
      const a = Math.PI * 0.24 + (i / 24) * (Math.PI * 0.52);
      const maj = i % 6 === 0;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * R * (maj ? 0.90 : 0.93), arcCy + Math.sin(a) * R * (maj ? 0.90 : 0.93));
      ctx.lineTo(cx + Math.cos(a) * R * 0.96, arcCy + Math.sin(a) * R * 0.96);
      ctx.strokeStyle = i <= 19 ? palette.accent : palette.goldSoft;
      ctx.lineWidth = maj ? 1.3 : 0.75; ctx.stroke();
    }
    // Luminous progress arc showing −37.2 kg cumulative descent along the graduated scale!
    ctx.beginPath(); ctx.arc(cx, arcCy, R * 0.96, Math.PI * 0.24, Math.PI * 0.66);
    ctx.strokeStyle = palette.accent; ctx.lineWidth = 2.6; ctx.stroke();

    // 2. Sculpted Knife-Edge Pedestal Pillar + Calibrated Top Degree Protractor (Elevated cleanly above arc!)
    const beamY = cy - R * 0.48;
    const plinthY = cy + R * 0.46;
    ctx.strokeStyle = palette.gold; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx, beamY - 26); ctx.lineTo(cx, plinthY); ctx.stroke();
    // Stepped brass architectural plinth base
    ctx.beginPath();
    ctx.moveTo(cx - R * 0.30, plinthY); ctx.lineTo(cx + R * 0.30, plinthY);
    ctx.moveTo(cx - R * 0.19, plinthY - 7); ctx.lineTo(cx + R * 0.19, plinthY - 7);
    ctx.stroke();

    // Top graduated equilibrium dial
    ctx.beginPath(); ctx.arc(cx, beamY, 26, Math.PI * 1.18, Math.PI * 1.82);
    ctx.strokeStyle = palette.goldSoft; ctx.lineWidth = 1.2; ctx.stroke();

    // 3. Subdivided Steelyard Brass Beam + Sliding Poise Counterweights + Oscillating Plumb Needle
    const tilt = -0.11 + Math.sin(t * 1.15) * 0.038 + (smx - 0.5) * 0.20;
    const arm = R * 0.76;
    const lx = cx - Math.cos(tilt) * arm, ly = beamY - Math.sin(tilt) * arm;
    const rx = cx + Math.cos(tilt) * arm, ry = beamY + Math.sin(tilt) * arm;

    // Plumb indicator needle sweeping across top dial
    ctx.save(); ctx.translate(cx, beamY); ctx.rotate(tilt * 2.2);
    ctx.strokeStyle = palette.accent; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -34); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -34, 2.8, 0, Math.PI * 2); ctx.fillStyle = palette.accent; ctx.fill();
    ctx.restore();

    // Tapered horological beam with graduation notches
    ctx.strokeStyle = palette.gold; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(rx, ry); ctx.stroke();
    for (let n = -4; n <= 4; n++) {
      if (n === 0) continue;
      const fx = cx + Math.cos(tilt) * (arm * n * 0.2), fy = beamY + Math.sin(tilt) * (arm * n * 0.2);
      ctx.beginPath(); ctx.arc(fx, fy, 1.8, 0, Math.PI * 2); ctx.fillStyle = palette.gold; ctx.fill();
    }
    // Sliding brass poise weight on right arm
    const pPos = 0.52 + Math.sin(t * 0.7) * 0.08;
    const wx = cx + Math.cos(tilt) * (arm * pPos), wy = beamY + Math.sin(tilt) * (arm * pPos);
    ctx.fillStyle = palette.accent; ctx.beginPath(); ctx.arc(wx, wy + 7, 4.5, 0, Math.PI * 2); ctx.fill();

    // Fulcrum triangular jewel hub
    ctx.beginPath(); ctx.arc(cx, beamY, 6.5, 0, Math.PI * 2); ctx.fillStyle = palette.bg; ctx.fill();
    ctx.strokeStyle = palette.gold; ctx.lineWidth = 2; ctx.stroke();

    // 4. Filigreed Hemispherical Suspended Brass Pans (3 Chains Each!)
    [[lx, ly, palette.accent], [rx, ry, palette.gold]].forEach(([px, py, col]) => {
      const drop = R * 0.56, pw = R * 0.24;
      ctx.strokeStyle = palette.goldSoft; ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(px, py); ctx.lineTo(px - pw, py + drop);
      ctx.moveTo(px, py); ctx.lineTo(px, py + drop);
      ctx.moveTo(px, py); ctx.lineTo(px + pw, py + drop);
      ctx.stroke();
      // Rim + engraved hemispherical bowl
      ctx.beginPath(); ctx.moveTo(px - pw - 3, py + drop); ctx.lineTo(px + pw + 3, py + drop);
      ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.arc(px, py + drop, pw, 0, Math.PI);
      ctx.fillStyle = col === palette.accent ? "rgba(56,201,168,0.18)" : "rgba(235,193,104,0.16)";
      ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 1.6; ctx.stroke();
    });
  }

  // 5. AL-MAJLIS (Hire) — True 4-Centered Pointed Mamluk Ogive Arch Portal + Spandrel Star Tracery + Sculpted Mishkāt Lamp
  function drawMajlis(t) {
    prepStage("rgba(247, 189, 56, 0.22)");
    const cx = W * 0.5, baseY = H * 0.88;
    const maxW = Math.min(W * 0.78, 300), maxH = Math.min(H * 0.76, 360);

    // Subtle 8-fold geometric star-grid tracery in upper spandrels
    ctx.save();
    ctx.strokeStyle = palette.goldFaint; ctx.lineWidth = 0.7;
    const cell = 34;
    for (let x = cx - maxW * 0.55; x <= cx + maxW * 0.55; x += cell) {
      for (let y = baseY - maxH; y <= baseY - maxH * 0.45; y += cell) {
        ctx.beginPath();
        ctx.moveTo(x, y - cell * 0.4); ctx.lineTo(x + cell * 0.4, y); ctx.lineTo(x, y + cell * 0.4); ctx.lineTo(x - cell * 0.4, y);
        ctx.closePath(); ctx.stroke();
      }
    }
    ctx.restore();

    // Floor perspective tessellation rays converging into the Majlis archway
    ctx.strokeStyle = palette.goldFaint; ctx.lineWidth = 0.8;
    for (let r = -3; r <= 3; r++) {
      ctx.beginPath();
      ctx.moveTo(cx + r * maxW * 0.14, baseY);
      ctx.lineTo(cx + r * maxW * 0.04, baseY - maxH * 0.28);
      ctx.stroke();
    }

    // 7 Nested TRUE Pointed Mamluk Ogive Arches (Sharp Gothic/Islamic Pointed Apex!) receding with 2.5D cursor parallax
    for (let i = 0; i < 7; i++) {
      const depth = i / 6, sc = 1 - depth * 0.56;
      const aw = maxW * sc, ah = maxH * sc;
      const ox = (smx - 0.5) * 34 * depth, oy = (smy - 0.5) * 18 * depth;
      const x = cx + ox, y = baseY - depth * 32 + oy;
      const springY = y - ah * 0.54;
      const apexY = y - ah;

      ctx.beginPath();
      ctx.moveTo(x - aw / 2, y);
      ctx.lineTo(x - aw / 2, springY);
      // True pointed Mamluk 2-centered ogive curves meeting at a sharp architectural finial point!
      ctx.bezierCurveTo(x - aw / 2, springY - ah * 0.26, x - aw * 0.22, apexY + ah * 0.12, x, apexY);
      ctx.bezierCurveTo(x + aw * 0.22, apexY + ah * 0.12, x + aw / 2, springY - ah * 0.26, x + aw / 2, springY);
      ctx.lineTo(x + aw / 2, y);
      ctx.strokeStyle = i === 0 ? palette.gold : `rgba(235, 193, 104, ${(0.68 - depth * 0.48).toFixed(2)})`;
      ctx.lineWidth = i === 0 ? 2.2 : 1.15;
      ctx.stroke();
    }

    // Sculpted Architectural Hanging Mamluk Brass Mishkāt Mosque Lamp (Razor-Sharp Vector Linework + Subtle Halo)
    const lx = cx + (smx - 0.5) * 16 + Math.sin(t * 1.1) * 3.5;
    const ly = baseY - maxH * 0.52 + (smy - 0.5) * 8;
    const glow = ctx.createRadialGradient(lx, ly + 2, 2, lx, ly + 2, 74 + Math.sin(t * 2.2) * 8);
    glow.addColorStop(0, "rgba(255, 224, 134, 0.52)");
    glow.addColorStop(0.45, "rgba(247, 189, 56, 0.14)");
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(lx, ly + 2, 82, 0, Math.PI * 2); ctx.fill();

    // Brass suspension rod + 3 filigree hanger chains to lamp ears
    ctx.strokeStyle = palette.gold; ctx.lineWidth = 1.25;
    ctx.beginPath(); ctx.moveTo(cx, baseY - maxH); ctx.lineTo(lx, ly - 32); ctx.stroke();
    ctx.beginPath(); ctx.arc(lx, ly - 32, 3, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = palette.goldSoft; ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(lx, ly - 29); ctx.lineTo(lx - 13, ly + 2);
    ctx.moveTo(lx, ly - 29); ctx.lineTo(lx + 13, ly + 2);
    ctx.moveTo(lx, ly - 29); ctx.lineTo(lx, ly - 20);
    ctx.stroke();

    // Three-part classic Mamluk mosque lamp silhouette (crisp translucent glass + architectural brass collar & foot)
    ctx.beginPath();
    ctx.moveTo(lx - 10, ly - 20); ctx.lineTo(lx + 10, ly - 20);
    ctx.lineTo(lx + 6, ly - 9);
    ctx.quadraticCurveTo(lx + 16, ly + 3, lx + 7, ly + 17);
    ctx.lineTo(lx + 10, ly + 23); ctx.lineTo(lx - 10, ly + 23);
    ctx.lineTo(lx - 7, ly + 17);
    ctx.quadraticCurveTo(lx - 16, ly + 3, lx - 6, ly - 9);
    ctx.closePath();
    ctx.fillStyle = "rgba(247, 189, 56, 0.24)"; ctx.fill();
    ctx.strokeStyle = palette.gold; ctx.lineWidth = 1.6; ctx.stroke();
    // Engraved neck collar, equatorial band, and bright inner flame wick
    ctx.beginPath();
    ctx.moveTo(lx - 6, ly - 9); ctx.lineTo(lx + 6, ly - 9);
    ctx.moveTo(lx - 11.5, ly + 3); ctx.lineTo(lx + 11.5, ly + 3);
    ctx.moveTo(lx - 7, ly + 17); ctx.lineTo(lx + 7, ly + 17);
    ctx.strokeStyle = palette.gold; ctx.lineWidth = 1; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(lx, ly + 2, 3.2, 5.2, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#fff5d6"; ctx.fill();
  }

  // 6. AL-KHIZANAH (About) — 3D Armillary Celestial Knowledge Sphere (Ecliptic Rings, Starfield, Octagram Geodesics)
  function drawKhizanah(t) {
    prepStage("rgba(180, 120, 235, 0.20)");
    const cx = W * 0.5, cy = H * 0.5, R = Math.min(W, H) * 0.39;

    // Subtle deterministic starfield dust
    for (let i = 0; i < 42; i++) {
      const a = i * 2.39996, rad = Math.sqrt(i / 42) * R * 1.15;
      const sx = cx + Math.cos(a + t * 0.04) * rad, sy = cy + Math.sin(a + t * 0.04) * rad;
      ctx.fillStyle = i % 3 === 0 ? palette.goldSoft : "rgba(255,255,255,0.28)";
      ctx.fillRect(sx, sy, 1.6, 1.6);
    }

    // 4 Tilted 3D Armillary Ecliptic Meridian Ellipses
    ctx.save(); ctx.translate(cx, cy);
    ctx.strokeStyle = palette.gold; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = palette.goldSoft; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(0, 0, R * 0.92, 0, Math.PI * 2); ctx.stroke();

    for (let e = 0; e < 4; e++) {
      ctx.save();
      ctx.rotate(e * (Math.PI / 4) + t * 0.14 + (smx - 0.5) * 0.5);
      ctx.beginPath();
      ctx.ellipse(0, 0, R * 0.92, R * (0.28 + e * 0.11), 0, 0, Math.PI * 2);
      ctx.strokeStyle = e === 0 ? palette.gold : e === 1 ? palette.accent : palette.goldSoft;
      ctx.lineWidth = e < 2 ? 1.2 : 0.85;
      ctx.stroke();
      ctx.restore();
    }

    // Inner Sacred 8-Pointed Star Polygon Backbone linking the 4 Polymathic Pillars
    ctx.save(); ctx.rotate(-t * 0.18);
    for (let sq = 0; sq < 2; sq++) {
      ctx.save(); ctx.rotate(sq * Math.PI / 4);
      const s = R * 0.58;
      ctx.strokeStyle = sq === 0 ? palette.gold : palette.accent;
      ctx.lineWidth = 1.1;
      ctx.strokeRect(-s / 2, -s / 2, s, s);
      ctx.restore();
    }
    ctx.restore();

    // 4 Orbiting Discipline Satellites (Go · Math · Kalām · Craft) with curved geodesics
    const cols = ["#5eaeff", palette.accent, palette.gold, "#f08a5d"];
    const rot = t * 0.25 + (smx - 0.5) * 0.8;
    for (let i = 0; i < 4; i++) {
      const a = rot + i * (Math.PI / 2);
      const nx = Math.cos(a) * R * 0.72, ny = Math.sin(a) * R * 0.72;
      ctx.beginPath(); ctx.arc(nx, ny, 6, 0, Math.PI * 2);
      ctx.fillStyle = palette.bg; ctx.fill(); ctx.strokeStyle = cols[i]; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.arc(nx, ny, 2.2, 0, Math.PI * 2); ctx.fillStyle = cols[i]; ctx.fill();
    }
    ctx.beginPath(); ctx.arc(0, 0, 8.5, 0, Math.PI * 2); ctx.fillStyle = palette.gold; ctx.fill();
    ctx.restore();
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
