// Razor-Sharp 60fps WebGL GPU Shader Engine (Zero Blurry Blobs · Crisp Anti-Aliased Sacred Geometry · preserveDrawingBuffer: true)

const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const SHADERS = {
  // 1. Sharp Raymarched 12-Fold Mamluk Muqarnas Vault Light-Well (07/hire.html)
  muqarnasCaustics: `
    precision highp float;
    varying vec2 vUv;
    uniform float uTime;
    uniform vec2 uRes;
    uniform vec2 uMouse;
    uniform vec3 uBg;
    uniform vec3 uGold;
    uniform vec3 uAccent;

    mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

    float girihStar(vec2 p, float n) {
      float a = atan(p.y, p.x);
      float r = length(p);
      float seg = 6.2831853 / n;
      float fa = abs(mod(a + seg * 0.5, seg) - seg * 0.5);
      vec2 q = vec2(cos(fa), sin(fa)) * r;
      float d1 = abs(q.x - 0.54);
      float d2 = abs(dot(q, normalize(vec2(0.866, 0.5))) - 0.44);
      float d3 = abs(dot(q, normalize(vec2(0.5, 0.866))) - 0.34);
      float d4 = abs(r - 0.68);
      return min(min(d1, d2), min(d3, d4));
    }

    void main() {
      float px = 1.5 / min(uRes.x, uRes.y);
      vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / min(uRes.x, uRes.y);
      vec2 m = (uMouse - 0.5) * 0.42;
      vec2 p = uv - m * 0.28;

      vec3 col = uBg;
      for (int i = 0; i < 6; i++) {
        float fi = float(i);
        float z = fract(fi / 6.0 - uTime * 0.045);
        float sc = mix(3.2, 0.42, z);
        vec2 q = rot(uTime * 0.05 * (mod(fi, 2.0) > 0.5 ? 1.0 : -1.0) + fi * 0.2618) * (p * sc);

        float d = girihStar(q, 12.0);
        float sharp = smoothstep(px * sc * 1.9, px * sc * 0.3, d);
        float halo = 0.0055 / (d + 0.012);
        float fade = sin(z * 3.14159);
        float lit = 0.72 + 0.65 * exp(-length(uv - m) * 1.8);

        col += uGold * (sharp * 0.75 + halo * 0.14) * fade * lit;
        col += uAccent * smoothstep(px * sc * 1.5, 0.0, abs(length(q) - 0.30)) * 0.35 * fade;
      }

      float ang = atan(p.y, p.x);
      float rays = pow(max(0.0, cos(ang * 12.0 + uTime * 0.2) * 0.5 + 0.5), 4.0);
      col += uGold * exp(-length(p) * 3.2) * (0.45 + 0.45 * rays);
      col *= smoothstep(1.38, 0.22, length(uv));
      gl_FragColor = vec4(col, 1.0);
    }
  `,

  // 2. Sculpted Molten-Gold & Obsidian Glass Metabolic Vessel (07/foods.html — Rests in lower 56% so top HUD is 100% legible!)
  liquidVessel: `
    precision highp float;
    varying vec2 vUv;
    uniform float uTime;
    uniform vec2 uRes;
    uniform vec2 uMouse;
    uniform float uFill;     // Mapped strictly to 0.16..0.56 so upper sky stays deep obsidian!
    uniform float uProtein;
    uniform float uWave;
    uniform vec3 uBg;
    uniform vec3 uGold;
    uniform vec3 uAccent;

    void main() {
      vec2 uv = vUv;
      float aspect = uRes.x / max(1.0, uRes.y);
      vec2 p = (uv - 0.5) * vec2(aspect, 1.0);

      float dx = uv.x - uMouse.x;
      float w1 = sin(uv.x * 8.5 + uTime * 2.2) * 0.015;
      float w2 = cos(uv.x * 16.0 - uTime * 3.1) * 0.008;
      float w3 = sin(dx * 22.0 - uTime * 7.0) * exp(-abs(dx) * 3.5) * (0.016 + uWave * 0.055);
      float slope = cos(uv.x * 8.5 + uTime * 2.2) * 0.12 - sin(uv.x * 16.0 - uTime * 3.1) * 0.10;

      float surface = clamp(uFill, 0.16, 0.56) + w1 + w2 + w3;
      float below = smoothstep(surface + 0.004, surface - 0.004, uv.y);

      // Deep dark architectural graduated glass vessel sky above the liquid (high contrast for hero typography!)
      vec2 g = fract(p * 8.0) - 0.5;
      float tick = smoothstep(0.010, 0.0, abs(abs(g.x) + abs(g.y) - 0.36)) * 0.09;
      vec3 sky = uBg + uGold * tick;
      // Subtle vertical glass cylinder edge Fresnel reflection
      float edgeGlass = pow(abs(uv.x - 0.5) * 2.0, 5.0);
      sky += uGold * edgeGlass * 0.14;

      // Silky 24K Molten-Gold Liquid Shader (Pure Warm Gold/Amber Palette — ZERO Olive Cast, ZERO Pinwheel Singularities!)
      float depth = clamp((surface - uv.y) / max(0.08, surface), 0.0, 1.0);
      float f1 = sin(p.x * 7.5 + uTime * 1.45 + sin(p.y * 5.0 - uTime * 0.9) * 1.2);
      float f2 = cos(p.x * 13.0 - p.y * 9.0 + uTime * 1.85) * 0.55;
      float f3 = sin((p.x + p.y) * 19.0 - uTime * 2.4) * 0.28;
      float ripple = (f1 + f2 + f3) * 0.5 + 0.5;
      float sheen = smoothstep(0.62, 0.98, ripple);
      float ribbon = pow(max(0.0, sin(p.x * 9.0 + f1 * 1.1 + uTime * 1.1) * 0.5 + 0.5), 4.0);

      vec3 deepAmber = vec3(0.11, 0.06, 0.02);
      vec3 richGold = vec3(0.62, 0.39, 0.08);
      vec3 brightGold = vec3(0.98, 0.82, 0.42);
      vec3 liq = mix(richGold, deepAmber, pow(depth, 0.78));
      liq += brightGold * sheen * (1.0 - depth * 0.55) * 0.52;
      liq += vec3(1.0, 0.90, 0.62) * ribbon * (1.0 - depth * 0.65) * 0.32;
      liq += uGold * edgeGlass * 0.24;

      // Crisp 3D effervescent bubbles rising toward meniscus
      for (int i = 0; i < 10; i++) {
        float fi = float(i);
        float bx = fract(sin(fi * 91.7) * 43758.5);
        float by = fract(fi * 0.19 + uTime * (0.06 + mod(fi, 3.0) * 0.025));
        float br = 0.0045 + mod(fi, 3.0) * 0.0025;
        float bd = length((uv - vec2(bx, by * surface)) * vec2(aspect, 1.0));
        float rim = smoothstep(br, br * 0.62, bd) - smoothstep(br * 0.62, br * 0.25, bd);
        liq += vec3(1.0, 0.94, 0.76) * rim * 0.7;
      }

      // Razor-sharp bright meniscus lip + subtle 1700 kcal target hairline at y=0.56
      float meniscus = exp(-abs(uv.y - surface) * 180.0);
      float capLine = smoothstep(0.0025, 0.0, abs(uv.y - 0.56)) * 0.42;

      vec3 col = mix(sky, liq, below);
      col += mix(uGold, vec3(1.0, 0.96, 0.86), 0.65) * meniscus * 1.15;
      col += uGold * capLine;

      gl_FragColor = vec4(col, 1.0);
    }
  `,

  // 3. Living Calligraphic Qalam Vellum (07/posts.html — Elevated subtle calipers so header copy stays 100% readable)
  qalamVellum: `
    precision highp float;
    varying vec2 vUv;
    uniform float uTime;
    uniform vec2 uRes;
    uniform vec2 uMouse;
    uniform vec3 uBg;
    uniform vec3 uGold;
    uniform vec3 uAccent;

    void main() {
      float px = 1.6 / min(uRes.x, uRes.y);
      vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / min(uRes.x, uRes.y);
      vec2 m = (uMouse - 0.5) * vec2(uRes.x / min(uRes.x, uRes.y), uRes.y / min(uRes.x, uRes.y));

      // Subtle architectural diagonal ink streams shifted right of text column
      float w1 = sin(uv.x * 3.2 + uTime * 0.45) * 0.16 - 0.22;
      float ribbon = exp(-abs(uv.y - w1) * 42.0) * 0.18;

      // Crisp 1px Ibn Muqla cursor calipers (follows pointer cleanly!)
      float md = length(uv - m);
      float r1 = smoothstep(px * 1.8, 0.0, abs(md - 0.18));
      float r2 = smoothstep(px * 1.4, 0.0, abs(md - 0.30));
      float dia = smoothstep(px * 1.5, 0.0, abs(abs(uv.x - m.x) + abs(uv.y - m.y) - 0.10));
      float crossHair = (smoothstep(px, 0.0, abs(uv.x - m.x)) + smoothstep(px, 0.0, abs(uv.y - m.y))) * exp(-md * 4.5);

      vec3 col = uBg;
      col += uGold * ribbon;
      col += uGold * (r1 * 0.28 + r2 * 0.14 + dia * 0.26 + crossHair * 0.12);
      col += uAccent * exp(-md * 5.0) * 0.08;

      // Fine horizontal manuscript ruling
      float rule = smoothstep(px * 1.2, 0.0, abs(fract(uv.y * 8.0) - 0.5)) * 0.04;
      col += uGold * rule;

      gl_FragColor = vec4(col, 1.0);
    }
  `,

  // 4. Razor-Sharp Kinetic Girih / Astrolabe Reticle Shader (10/index.html & Hub Right — ZERO Blurry Amoeba Blobs!)
  kaleidoDisputation: `
    precision highp float;
    varying vec2 vUv;
    uniform float uTime;
    uniform vec2 uRes;
    uniform vec2 uMouse;
    uniform float uGlitch;
    uniform float uMode;
    uniform vec3 uBg;
    uniform vec3 uAccent;
    uniform vec3 uInk;

    mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

    float segDist(vec2 p, vec2 a, vec2 b) {
      vec2 pa = p - a, ba = b - a;
      float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
      return length(pa - ba * h);
    }

    void main() {
      float px = 1.6 / min(uRes.x, uRes.y);
      vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / min(uRes.x, uRes.y);
      vec2 m = (uMouse - 0.5) * 0.35;

      // Crisp horizontal scan-shear only when Challenge (Man') is active!
      float band = floor(uv.y * 26.0);
      float shear = sin(band * 12.989 + uTime * 24.0) * uGlitch * 0.042;
      vec2 p = uv + vec2(shear, 0.0) - vec2(0.22, -0.02) - m * 0.25;

      // 12-Fold Mathematical Girih Star Polygon Lattice (Razor-sharp 1px vector strokes!)
      float sym = 12.0;
      float ang = atan(p.y, p.x);
      float rad = length(p);
      float seg = 6.2831853 / sym;
      float aRot = ang + uTime * 0.055 + uMode * 0.2618;
      float fa = abs(mod(aRot + seg * 0.5, seg) - seg * 0.5);
      vec2 q = vec2(cos(fa), sin(fa)) * rad;

      // Crisp mathematical Girih kite & star edges
      float dEdge1 = segDist(q, vec2(0.20, 0.0), vec2(0.46, 0.12));
      float dEdge2 = segDist(q, vec2(0.46, 0.12), vec2(0.72, 0.0));
      float dEdge3 = segDist(q, vec2(0.32, 0.08), vec2(0.62, 0.16));
      float dStar = min(dEdge1, min(dEdge2, dEdge3));

      // Precision concentric astrolabe degree rings + 72 radial vernier ticks
      float rRing1 = abs(rad - 0.72);
      float rRing2 = abs(rad - 0.48);
      float rRing3 = abs(rad - 0.20);
      float ticks = abs(mod(ang + uTime * 0.02, 6.2831853 / 72.0) - 3.1415926 / 72.0) * rad;
      float tickMask = step(0.68, rad) * step(rad, 0.72);

      // Infinite subtle background isometric grid
      vec2 gp = rot(0.2618) * (uv * 7.0);
      float bgGrid = min(abs(fract(gp.x) - 0.5), abs(fract(gp.y) - 0.5));

      float lineStar = smoothstep(px * 1.9, px * 0.25, dStar);
      float lineRings = smoothstep(px * 1.8, px * 0.25, min(rRing1, min(rRing2, rRing3)));
      float lineTicks = smoothstep(px * 1.4, 0.0, ticks) * tickMask;
      float lineGrid = smoothstep(px * 6.0, px * 1.0, bgGrid) * 0.12;

      vec3 col = uBg;
      col = mix(col, uInk, lineGrid);
      col = mix(col, uAccent, clamp(lineStar * 0.82 + lineRings * 0.55 + lineTicks * 0.65, 0.0, 1.0));

      // Crisp inner star-center highlight
      col += uAccent * exp(-rad * 5.0) * 0.14;

      if (uGlitch > 0.05) {
        float glitchBar = step(0.91, fract(uv.y * 18.0 + uTime * 11.0));
        col = mix(col, uInk, glitchBar * uGlitch * 0.22);
      }

      gl_FragColor = vec4(col, 1.0);
    }
  `,

  // 5. Crisp 1px Anti-Aliased F1 Telemetry Horizon Grid (10/weight.html — ZERO Blurry Fog!)
  laserCircuit: `
    precision highp float;
    varying vec2 vUv;
    uniform float uTime;
    uniform vec2 uRes;
    uniform vec2 uMouse;
    uniform float uSpeed;
    uniform vec3 uBg;
    uniform vec3 uAccent;
    uniform vec3 uGold;

    void main() {
      float px = 1.5 / min(uRes.x, uRes.y);
      vec2 uv = vUv;
      vec2 p = uv - vec2(0.5, 0.54);
      float horizon = step(p.y, 0.0);

      // Sharp perspective ground telemetry grid
      float z = 0.24 / max(0.015, -p.y);
      float x = p.x * z;
      float gz = z + uTime * (1.2 + uSpeed * 2.8);

      float fwX = max(0.008, z * 0.012);
      float fwZ = max(0.008, z * 0.016);
      float gx = smoothstep(fwX, 0.0, abs(fract(x * 1.1) - 0.5));
      float gl = smoothstep(fwZ, 0.0, abs(fract(gz * 0.45) - 0.5));
      float grid = max(gx, gl) * exp(-z * 0.18) * horizon;

      vec3 col = uBg;
      col += uAccent * grid * 0.42;
      col += uGold * smoothstep(px * 2.2, 0.0, abs(p.y)) * 0.55;

      // Subtle upper radar reticle ticks
      float rTick = smoothstep(px * 1.4, 0.0, abs(fract(uv.x * 16.0) - 0.5)) * (1.0 - horizon) * 0.06;
      col += uAccent * rTick;

      gl_FragColor = vec4(col, 1.0);
    }
  `
};

function hexToRgb(hex) {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map(c => c + c).join("") : h, 16);
  return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
}

export function mountShader(canvas, shaderName = "muqarnasCaustics", opts = {}) {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: true, preserveDrawingBuffer: true });
  if (!gl) return { setUniform() {}, setColors() {}, pulseWave() {}, destroy() {} };

  function compile(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  }

  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, SHADERS[shaderName] || SHADERS.muqarnasCaustics));
  gl.linkProgram(prog);
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "aPos");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const state = {
    bg: hexToRgb(opts.bg || "#050507"),
    gold: hexToRgb(opts.gold || "#ebc168"),
    accent: hexToRgb(opts.accent || "#38c9a8"),
    ink: hexToRgb(opts.ink || "#f6f0e4"),
    fill: opts.fill ?? 0.48,
    protein: opts.protein ?? 0.92,
    wave: 0.0,
    glitch: opts.glitch ?? 0.0,
    mode: opts.mode ?? 0.0,
    speed: opts.speed ?? 0.35,
    mx: 0.5, my: 0.5, smx: 0.5, smy: 0.5
  };

  let alive = true, raf = 0;
  function resize() {
    const r = canvas.parentElement ? canvas.parentElement.getBoundingClientRect() : canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(240, Math.round(r.width * dpr));
    const h = Math.max(180, Math.round(r.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w; canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
  }
  const ro = new ResizeObserver(resize);
  if (canvas.parentElement) ro.observe(canvas.parentElement);
  resize();

  const onMove = (e) => {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const nx = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    const ny = Math.max(0, Math.min(1, 1 - (e.clientY - r.top) / r.height));
    if (Math.abs(nx - state.mx) > 0.015) state.wave = Math.min(1.0, state.wave + 0.14);
    state.mx = nx; state.my = ny;
  };
  window.addEventListener("pointermove", onMove, { passive: true });

  const uLoc = (n) => gl.getUniformLocation(prog, n);
  const t0 = performance.now();

  function tick(now) {
    if (!alive) return;
    const t = (now - t0) * 0.001;
    state.smx += (state.mx - state.smx) * 0.08;
    state.smy += (state.my - state.smy) * 0.08;
    state.wave *= 0.94;

    gl.useProgram(prog);
    gl.uniform1f(uLoc("uTime"), t);
    gl.uniform2f(uLoc("uRes"), canvas.width, canvas.height);
    gl.uniform2f(uLoc("uMouse"), state.smx, state.smy);
    gl.uniform3fv(uLoc("uBg"), state.bg);
    gl.uniform3fv(uLoc("uGold"), state.gold);
    gl.uniform3fv(uLoc("uAccent"), state.accent);
    gl.uniform3fv(uLoc("uInk"), state.ink);
    gl.uniform1f(uLoc("uFill"), state.fill);
    gl.uniform1f(uLoc("uProtein"), state.protein);
    gl.uniform1f(uLoc("uWave"), state.wave);
    gl.uniform1f(uLoc("uGlitch"), state.glitch);
    gl.uniform1f(uLoc("uMode"), state.mode);
    gl.uniform1f(uLoc("uSpeed"), state.speed);

    gl.drawArrays(gl.TRIANGLES, 0, 6);
    raf = requestAnimationFrame(tick);
  }
  raf = requestAnimationFrame(tick);

  return {
    setUniform(k, v) { state[k] = v; },
    setColors({ bg, gold, accent, ink } = {}) {
      if (bg) state.bg = hexToRgb(bg);
      if (gold) state.gold = hexToRgb(gold);
      if (accent) state.accent = hexToRgb(accent);
      if (ink) state.ink = hexToRgb(ink);
    },
    pulseWave(amt = 0.85) { state.wave = Math.min(1.4, state.wave + amt); },
    destroy() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); window.removeEventListener("pointermove", onMove); }
  };
}
