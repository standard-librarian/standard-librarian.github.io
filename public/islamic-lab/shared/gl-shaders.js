// Pure WebGL GPU Fragment Shader Engine (60fps, Zero Dependencies, preserveDrawingBuffer: true)
// Powers real-time Muqarnas caustics, Liquid-Gold Metabolic Tank, Qalam Vellum, and Brutalist Disputation Shaders.

const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const SHADERS = {
  // 1. Raymarched / FBM-Warped 12-Fold Mamluk Muqarnas Golden Caustics Vault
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

    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

    float starField(vec2 p, float n) {
      float a = atan(p.y, p.x);
      float r = length(p);
      float seg = 6.2831853 / n;
      float fa = mod(a + seg * 0.5, seg) - seg * 0.5;
      vec2 q = vec2(cos(fa), abs(sin(fa))) * r;
      float d1 = abs(q.x - 0.52);
      float d2 = abs(dot(q, normalize(vec2(0.866, 0.5))) - 0.42);
      float d3 = abs(r - 0.64);
      return min(min(d1, d2), d3);
    }

    void main() {
      vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / min(uRes.x, uRes.y);
      vec2 m = (uMouse - 0.5) * 0.55;
      vec2 p = uv - m * 0.35;

      // Infinite vaulted tunnel depth projection (Muqarnas cupola looking straight up!)
      float r = length(p) + 0.001;
      float ang = atan(p.y, p.x);

      vec3 col = uBg;
      float acc = 0.0;
      float ridge = 0.0;

      for (int i = 0; i < 6; i++) {
        float fi = float(i);
        float z = fract(fi / 6.0 - uTime * 0.055);
        float scale = mix(3.4, 0.38, z);
        vec2 q = p * scale;
        q = rot(uTime * 0.06 * (mod(fi, 2.0) > 0.5 ? 1.0 : -1.0) + fi * 0.2618) * q;

        float d = starField(q, 12.0);
        float line = smoothstep(0.022, 0.002, d);
        float glow = 0.008 / (d + 0.015);
        float fade = sin(z * 3.14159);

        // Specular lighting from cursor zenith
        float light = 0.55 + 0.65 * exp(-length(uv - m) * 2.2);
        col += uGold * (line * 0.52 + glow * 0.16) * fade * light;
        col += uAccent * smoothstep(0.015, 0.001, abs(length(q) - 0.28)) * 0.25 * fade;
        acc += glow * fade;
      }

      // Golden zenith oculus + volumetric god-rays
      float rays = pow(max(0.0, cos(ang * 12.0 + uTime * 0.25) * 0.5 + 0.5), 3.0);
      float oculus = exp(-r * 3.6);
      col += uGold * oculus * (0.42 + 0.35 * rays);
      col += uAccent * exp(-length(uv - m) * 4.5) * 0.14;

      // Subtle architectural vignette
      col *= smoothstep(1.35, 0.28, length(uv));
      gl_FragColor = vec4(col, 1.0);
    }
  `,

  // 2. Interactive Liquid-Gold & Jade Metabolic Wave Vessel (07/foods.html)
  liquidVessel: `
    precision highp float;
    varying vec2 vUv;
    uniform float uTime;
    uniform vec2 uRes;
    uniform vec2 uMouse;
    uniform float uFill;     // 0.0..1.0 (kcal / 1700)
    uniform float uProtein;  // 0.0..1.0 (protein / 150)
    uniform float uWave;     // Impulse splash amplitude
    uniform vec3 uBg;
    uniform vec3 uGold;
    uniform vec3 uAccent;

    void main() {
      vec2 uv = vUv;
      float aspect = uRes.x / max(1.0, uRes.y);
      vec2 p = (uv - 0.5) * vec2(aspect, 1.0);

      // Multi-harmonic fluid surface wave with cursor + splash impulse
      float dx = uv.x - uMouse.x;
      float wave =
        sin(uv.x * 7.5 + uTime * 2.1) * 0.018 +
        cos(uv.x * 13.0 - uTime * 2.9) * 0.010 +
        sin(dx * 18.0 - uTime * 6.5) * exp(-abs(dx) * 3.2) * (0.025 + uWave * 0.075);

      float surface = clamp(uFill, 0.08, 0.94) + wave;
      float below = smoothstep(surface + 0.008, surface - 0.008, uv.y);
      float meniscus = exp(-abs(uv.y - surface) * 95.0);

      // Background subtle sacred geometric lattice above the liquid
      vec2 g = fract(p * 6.0) - 0.5;
      float lattice = smoothstep(0.015, 0.0, abs(abs(g.x) + abs(g.y) - 0.38)) * 0.14;
      vec3 sky = uBg + uGold * lattice * (0.5 + 0.5 * exp(-length(p - (uMouse - 0.5) * vec2(aspect, 1.0)) * 2.5));

      // Inside liquid: shimmering golden-jade caustic plasma streams
      float c1 = sin(p.x * 9.0 + uTime * 1.4 + sin(p.y * 7.0 - uTime)) * 0.5 + 0.5;
      float c2 = cos(p.x * 14.0 - p.y * 10.0 + uTime * 1.9) * 0.5 + 0.5;
      float caust = pow(c1 * c2, 1.6);

      float depth = clamp((surface - uv.y) / max(0.1, surface), 0.0, 1.0);
      vec3 deepCol = mix(uGold * 0.42, uAccent * 0.34, clamp(uProtein, 0.0, 1.0));
      vec3 liq = mix(uGold * 0.85, deepCol, depth * 0.85);
      liq += mix(uGold, uAccent, 0.45) * caust * 0.65;

      // Rising micro-bubbles
      for (int i = 0; i < 8; i++) {
        float fi = float(i);
        float bx = fract(sin(fi * 78.23) * 43758.5);
        float by = fract(fi * 0.17 + uTime * (0.08 + mod(fi, 3.0) * 0.03));
        float br = 0.008 + mod(fi, 3.0) * 0.004;
        float bd = length((uv - vec2(bx, by * surface)) * vec2(aspect, 1.0));
        liq += uGold * smoothstep(br, br * 0.35, bd) * 0.35;
      }

      // Over-cap warning ember tint when uFill > 0.92
      float warn = smoothstep(0.90, 1.0, uFill);
      liq = mix(liq, vec3(0.88, 0.25, 0.18), warn * 0.35);

      vec3 col = mix(sky, liq, below);
      col += mix(uGold, vec3(1.0, 0.97, 0.88), 0.55) * meniscus * 1.35;

      // Horizontal 1700 kcal target hairline
      float capLine = smoothstep(0.003, 0.0, abs(uv.y - 0.92)) * 0.45;
      col += uGold * capLine;

      gl_FragColor = vec4(col, 1.0);
    }
  `,

  // 3. Living Calligraphic Reed-Nib Obsidian Vellum (07/posts.html)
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
      vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / min(uRes.x, uRes.y);
      vec2 m = (uMouse - 0.5) * vec2(uRes.x / min(uRes.x, uRes.y), uRes.y / min(uRes.x, uRes.y));

      // Flowing calligraphic ink harmonic ribbons
      float w1 = sin(uv.x * 3.8 + uTime * 0.55 + cos(uv.y * 2.4 - uTime * 0.3)) * 0.22;
      float w2 = cos(uv.x * 5.2 - uTime * 0.42 + sin(uv.y * 3.1)) * 0.16;
      float ribbon1 = exp(-abs(uv.y - w1) * 28.0);
      float ribbon2 = exp(-abs(uv.y + 0.18 - w2) * 34.0);

      // Ibn Muqla Alif compass rings centered gently on cursor
      float md = length(uv - m);
      float ring1 = smoothstep(0.007, 0.001, abs(md - 0.22));
      float ring2 = smoothstep(0.005, 0.001, abs(md - 0.34));
      float diamond = smoothstep(0.006, 0.001, abs(abs(uv.x - m.x) + abs(uv.y - m.y) - 0.12));

      vec3 col = uBg;
      col += uGold * (ribbon1 * 0.30 + ribbon2 * 0.14);
      col += uAccent * exp(-md * 3.8) * 0.16;
      col += uGold * (ring1 * 0.55 + ring2 * 0.24 + diamond * 0.45);

      // Fine ruled manuscript lines
      float rule = smoothstep(0.004, 0.0, abs(fract(uv.y * 7.0) - 0.5)) * 0.05;
      col += uGold * rule;

      gl_FragColor = vec4(col, 1.0);
    }
  `,

  // 4. Brutalist Kinetic Sacred-Tessellation Morph Shader (10/index.html & Edition 10 Hero)
  kaleidoDisputation: `
    precision highp float;
    varying vec2 vUv;
    uniform float uTime;
    uniform vec2 uRes;
    uniform vec2 uMouse;
    uniform float uGlitch;   // 0.0 (Dalil harmonic lock) .. 1.0 (Man' tension fracture!)
    uniform float uMode;     // 0..5 chapter symmetry shift
    uniform vec3 uBg;
    uniform vec3 uAccent;
    uniform vec3 uInk;

    mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

    void main() {
      vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / min(uRes.x, uRes.y);
      vec2 m = (uMouse - 0.5) * 0.6;

      // Challenge (Man') horizontal shear fracture
      float shear = sin(uv.y * 38.0 + uTime * 22.0) * uGlitch * 0.055;
      vec2 p = uv + vec2(shear, 0.0) - m * 0.28;

      // Sculptural Kufic / Girih folded space
      float sym = 8.0 + floor(mod(uMode, 3.0)) * 2.0; // 8, 10, or 12-fold symmetry!
      float ang = atan(p.y, p.x);
      float rad = length(p);
      float seg = 6.2831853 / sym;
      float fa = abs(mod(ang + uTime * 0.08 + uGlitch * 0.5, seg) - seg * 0.5);
      vec2 q = vec2(cos(fa), sin(fa)) * rad;

      // Multi-scale kinetic relief bands
      float bands = sin(q.x * 16.0 - uTime * 1.4) * cos(q.y * 16.0 + uTime * 1.1);
      float iso = smoothstep(0.08, 0.01, abs(bands - 0.25));
      float bevel = smoothstep(-0.3, 0.7, bands);

      // Sharp geometric architectural spokes
      float spoke = smoothstep(0.014, 0.002, abs(q.y - 0.16 * sin(q.x * 5.0 + uTime)));
      float ring = smoothstep(0.012, 0.002, abs(fract(rad * 2.4 - uTime * 0.12) - 0.5));

      vec3 col = uBg;
      // Rich tonal sculptural embossing directly on the chapter color!
      col = mix(col, mix(uBg, uInk, 0.10), bevel * 0.65);
      col = mix(col, uAccent, (iso * 0.28 + spoke * 0.42 + ring * 0.22) * (0.45 + 0.55 * exp(-rad * 1.1)));

      // Cursor spotlight flare
      float spot = exp(-length(uv - m) * 2.6);
      col += uAccent * spot * 0.16;

      // Glitch tension edge flash
      if (uGlitch > 0.05) {
        float scan = step(0.86, fract(uv.y * 24.0 + uTime * 9.0));
        col = mix(col, uInk, scan * uGlitch * 0.18);
      }

      gl_FragColor = vec4(col, 1.0);
    }
  `,

  // 5. F1 Telemetry Neon Lattice Horizon (10/weight.html)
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
      vec2 uv = vUv;
      vec2 p = uv - vec2(0.5, 0.58);
      float horizon = smoothstep(0.02, -0.02, p.y);

      // Perspective ground grid rushing forward at telemetry speed
      float z = 0.28 / max(0.03, -p.y);
      float x = p.x * z;
      float gz = z + uTime * (1.8 + uSpeed * 3.5);
      float gx = smoothstep(0.06, 0.0, abs(fract(x * 1.2) - 0.5));
      float gl = smoothstep(0.06, 0.0, abs(fract(gz * 0.55) - 0.5));
      float grid = max(gx, gl) * exp(-z * 0.14);

      vec3 col = uBg;
      col += uAccent * grid * horizon * 0.42;
      // Glowing horizon meridian line
      col += uGold * exp(-abs(p.y) * 60.0) * 0.65;
      // Upper sky faint star-grid
      float sky = smoothstep(0.01, 0.0, abs(fract((uv.x + uMouse.x * 0.05) * 14.0) - 0.5)) * (1.0 - horizon) * 0.08;
      col += uAccent * sky;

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
    fill: opts.fill ?? 0.78,
    protein: opts.protein ?? 0.92,
    wave: 0.0,
    glitch: opts.glitch ?? 0.0,
    mode: opts.mode ?? 0.0,
    speed: opts.speed ?? 0.4,
    mx: 0.5, my: 0.5, smx: 0.5, smy: 0.5
  };

  let alive = true, raf = 0;
  function resize() {
    const r = canvas.parentElement ? canvas.parentElement.getBoundingClientRect() : canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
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
