// Museum-Grade Three.js PBR 3D Worlds with Procedural Studio HDRI (PMREMGenerator) + Portrait Auto-Framing
// ZERO pitch-black meshes! ZERO crude OpenGL boxes! ZERO mobile edge clipping!
import * as THREE from "../vendor/three.module.min.js";

// Build a real Procedural Studio Lightbox HDRI via PMREMGenerator so metallic PBR brass, bronze & obsidian gleam richly!
function createStudioEnv(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x0c0e14);

  const panels = [
    { pos: [0, 8, 0], rot: [Math.PI / 2, 0, 0], size: [14, 14], col: 0xfff3d4 },
    { pos: [8, 2, 5], rot: [0, -Math.PI / 3, 0], size: [9, 7], col: 0xffd27a },
    { pos: [-8, 1, 5], rot: [0, Math.PI / 3, 0], size: [9, 7], col: 0x5be8cc },
    { pos: [0, -7, 4], rot: [-Math.PI / 2.2, 0, 0], size: [12, 8], col: 0x3a2f22 },
    { pos: [0, 2, -9], rot: [0, 0, 0], size: [14, 8], col: 0xdba952 }
  ];
  panels.forEach(p => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(p.size[0], p.size[1]),
      new THREE.MeshBasicMaterial({ color: p.col, side: THREE.DoubleSide })
    );
    m.position.set(...p.pos);
    m.rotation.set(...p.rot);
    envScene.add(m);
  });

  const rt = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return rt.texture;
}

function createRenderer(canvas, bgHex = 0x050507, alpha = false) {
  const renderer = new THREE.WebGLRenderer({
    canvas, antialias: true, alpha, preserveDrawingBuffer: true, powerPreference: "high-performance"
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.32;
  if (!alpha) renderer.setClearColor(bgHex, 1);
  return renderer;
}

function addStudioLights(scene, accentHex = 0x38c9a8) {
  scene.add(new THREE.HemisphereLight(0xffe9be, 0x16242b, 1.15));
  const key = new THREE.DirectionalLight(0xffe4aa, 2.8);
  key.position.set(5, 7, 7);
  scene.add(key);

  const rim = new THREE.PointLight(accentHex, 4.8, 28);
  rim.position.set(-5.5, 2.5, 5);
  scene.add(rim);

  const warm = new THREE.PointLight(0xf7bd38, 3.8, 24);
  warm.position.set(5, -2.5, 4);
  scene.add(warm);
  return { key, rim, warm };
}

function attachDragOrbit(el, state) {
  let down = false, lx = 0, ly = 0;
  const onDown = (e) => { down = true; lx = e.clientX; ly = e.clientY; };
  const onMove = (e) => {
    const r = el.getBoundingClientRect();
    state.mx = ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 2;
    state.my = ((e.clientY - r.top) / Math.max(1, r.height) - 0.5) * 2;
    if (!down) return;
    state.velY += (e.clientX - lx) * 0.0045;
    state.velX += (e.clientY - ly) * 0.0035;
    lx = e.clientX; ly = e.clientY;
  };
  const onUp = () => { down = false; };
  el.addEventListener("pointerdown", onDown);
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("pointerup", onUp);
  return () => {
    el.removeEventListener("pointerdown", onDown);
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
  };
}

// 1. 3D ENGRAVED GOLDEN ASTROLABE OBSERVATORY (07/index.html & Hub)
export function mountAstrolabe3D(canvas, opts = {}) {
  const renderer = createRenderer(canvas, opts.bg ?? 0x050507, !!opts.alpha);
  const scene = new THREE.Scene();
  scene.environment = createStudioEnv(renderer);
  scene.fog = new THREE.FogExp2(opts.bg ?? 0x050507, 0.038);

  const baseZ = opts.camZ ?? 7.6;
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 80);
  camera.position.set(0, 0.2, baseZ);
  const lights = addStudioLights(scene, 0x38c9a8);

  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf0c975, metalness: 0.92, roughness: 0.20, envMapIntensity: 1.35 });
  const bronzeMat = new THREE.MeshStandardMaterial({ color: 0x6e5430, metalness: 0.86, roughness: 0.30, envMapIntensity: 1.15 });
  const jadeGlow = new THREE.MeshStandardMaterial({ color: 0x4df2c9, emissive: 0x1ea889, emissiveIntensity: 1.6, metalness: 0.4, roughness: 0.18 });

  const root = new THREE.Group();
  scene.add(root);

  // Outer Machined Mater Bezel + Engraved Collar + 72 Degree Teeth
  root.add(new THREE.Mesh(new THREE.TorusGeometry(2.38, 0.11, 24, 96), goldMat));
  root.add(new THREE.Mesh(new THREE.TorusGeometry(2.10, 0.055, 18, 96), bronzeMat));
  root.add(new THREE.Mesh(new THREE.TorusGeometry(1.88, 0.025, 14, 80), goldMat));

  const toothGeo = new THREE.BoxGeometry(0.032, 0.15, 0.075);
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const maj = i % 6 === 0;
    const t = new THREE.Mesh(toothGeo, maj ? jadeGlow : goldMat);
    t.position.set(Math.cos(a) * 2.23, Math.sin(a) * 2.23, 0.045);
    t.rotation.z = a + Math.PI / 2;
    if (maj) t.scale.set(1.5, 1.5, 1.45);
    root.add(t);
  }

  // Sculpted Throne (Kursi) + Suspension Shackle
  const kursi = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.052, 16, 40), goldMat);
  kursi.position.set(0, 2.76, 0);
  const kursiNeck = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.36, 6), bronzeMat);
  kursiNeck.position.set(0, 2.46, 0);
  root.add(kursi, kursiNeck);

  // Rotating Pierced Rete Star-Wheel + Tilted Ecliptic + Star Pointers (Al-Kawakib)
  const rete = new THREE.Group();
  root.add(rete);
  const ecliptic = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.068, 20, 72), goldMat);
  ecliptic.position.set(0, 0.22, 0.12); ecliptic.rotation.x = 0.22;
  rete.add(ecliptic);

  const meridian = new THREE.Mesh(new THREE.TorusGeometry(1.74, 0.034, 16, 72), bronzeMat);
  meridian.rotation.y = Math.PI / 3;
  rete.add(meridian);

  // 8-Fold Islamic Octagram Filigree + 12 Pierced Curved Star Pointers
  const oct1 = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.030, 8, 4), goldMat);
  const oct2 = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.030, 8, 4), goldMat);
  oct2.rotation.z = Math.PI / 4;
  rete.add(oct1, oct2);

  const ptrGeo = new THREE.ConeGeometry(0.055, 0.36, 6);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const p = new THREE.Mesh(ptrGeo, i % 3 === 0 ? jadeGlow : goldMat);
    p.position.set(Math.cos(a) * 1.38, Math.sin(a) * 1.38, 0.14);
    p.rotation.z = a + Math.PI / 2;
    rete.add(p);
  }

  // 6 Luminous Portal Crystals around the Rim
  const gemGeo = new THREE.OctahedronGeometry(0.14, 0);
  const gems = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
    const mat = new THREE.MeshStandardMaterial({
      color: 0xf7bd38, emissive: i === 0 ? 0x2ec4a3 : 0x996514, emissiveIntensity: i === 0 ? 2.0 : 0.85,
      metalness: 0.65, roughness: 0.15
    });
    const g = new THREE.Mesh(gemGeo, mat);
    g.position.set(Math.cos(a) * 1.92, Math.sin(a) * 1.92, 0.22);
    root.add(g);
    gems.push(g);
  }

  // Sweeping Brass Alidade Sight-Rule
  const alidade = new THREE.Group();
  const bar = new THREE.Mesh(new THREE.BoxGeometry(4.42, 0.072, 0.055), goldMat);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.22, 24), goldMat);
  hub.rotation.x = Math.PI / 2;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 8), jadeGlow);
  tip.position.set(2.26, 0, 0.05); tip.rotation.z = -Math.PI / 2;
  alidade.add(bar, hub, tip);
  alidade.position.z = 0.26;
  root.add(alidade);

  // 340 Floating Stardust Motes
  const pCount = 340, pPos = new Float32Array(pCount * 3);
  for (let i = 0; i < pCount; i++) {
    const rad = 2.9 + Math.random() * 5.0, th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
    pPos[i * 3] = rad * Math.sin(ph) * Math.cos(th);
    pPos[i * 3 + 1] = rad * Math.sin(ph) * Math.sin(th);
    pPos[i * 3 + 2] = rad * Math.cos(ph) - 1.0;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
  const stars = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: 0xf0c975, size: 0.048, transparent: true, opacity: 0.72 }));
  scene.add(stars);

  const state = { mx: 0, my: 0, rotX: 0.14, rotY: -0.22, velX: 0, velY: 0, targetAlidade: -Math.PI / 2 };
  const detach = attachDragOrbit(canvas, state);

  function resize() {
    const r = canvas.parentElement ? canvas.parentElement.getBoundingClientRect() : canvas.getBoundingClientRect();
    const w = Math.max(240, r.width), h = Math.max(200, r.height);
    renderer.setSize(w, h, false);
    const asp = w / h;
    camera.aspect = asp;
    // Portrait auto-fit so the full 3D astrolabe sits cleanly ABOVE mobile bottom HUD with ZERO cropping!
    camera.position.z = asp < 1 ? baseZ * Math.max(1.12, 0.96 / asp) : baseZ;
    root.position.y = asp < 1 ? (opts.mobileY ?? 1.15) : (opts.desktopY ?? 0.0);
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize);
  if (canvas.parentElement) ro.observe(canvas.parentElement);
  resize();

  let alive = true, raf = 0;
  const clock = new THREE.Clock();
  function loop() {
    if (!alive) return;
    const t = clock.getElapsedTime();
    state.velX *= 0.92; state.velY *= 0.92;
    state.rotX += state.velX; state.rotY += state.velY;

    root.rotation.y = state.rotY + state.mx * 0.30 + Math.sin(t * 0.35) * 0.11;
    root.rotation.x = state.rotX + state.my * 0.22 + Math.cos(t * 0.28) * 0.05;
    rete.rotation.z = t * 0.15;
    meridian.rotation.x = t * 0.22;
    alidade.rotation.z += (state.targetAlidade - alidade.rotation.z) * 0.08;
    stars.rotation.y = t * 0.028;
    lights.rim.position.x = Math.cos(t * 0.6) * 5.5;
    renderer.render(scene, camera);
    raf = requestAnimationFrame(loop);
  }
  raf = requestAnimationFrame(loop);

  return {
    selectChapter(idx) {
      state.targetAlidade = (idx / 6) * Math.PI * 2 - Math.PI / 2;
      gems.forEach((g, i) => {
        g.scale.setScalar(i === idx ? 1.65 : 1.0);
        g.material.emissive.setHex(i === idx ? 0x38c9a8 : 0x996514);
        g.material.emissiveIntensity = i === idx ? 2.2 : 0.75;
      });
    },
    setMode(m) {
      const isWire = m === "wireframe", isEc = m === "eclipse";
      goldMat.wireframe = isWire; bronzeMat.wireframe = isWire;
      goldMat.color.setHex(isEc ? 0xe05a4a : 0xf0c975);
      lights.rim.color.setHex(isEc ? 0xf7bd38 : 0x38c9a8);
    },
    destroy() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); detach(); renderer.dispose(); }
  };
}

// 2. 3D ILLUMINATED TOPOGRAPHIC 48-WEEK CANYON WITH GLSL CONTOUR LINES + AMBER AVG DIETER RIDGE (07/weight.html)
export function mountTerrain3D(canvas, points = [], avgEnd = -11.5) {
  const renderer = createRenderer(canvas, 0x05070a, false);
  const scene = new THREE.Scene();
  scene.environment = createStudioEnv(renderer);
  scene.fog = new THREE.FogExp2(0x05070a, 0.032);

  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(0.4, 3.8, 9.8);
  camera.lookAt(0, -0.2, 0);
  addStudioLights(scene, 0x38c9a8);

  const root = new THREE.Group();
  scene.add(root);

  const grid = new THREE.GridHelper(16, 28, 0xebc168, 0x16262c);
  grid.position.y = -2.2;
  grid.material.transparent = true; grid.material.opacity = 0.42;
  root.add(grid);

  const pts = points.length ? points : [{ wk: 0, delta_kg: 0 }, { wk: 48, delta_kg: -37.2 }];
  const span = 10.2;
  const maxAbs = Math.max(44, ...pts.map(p => Math.abs(p.delta_kg || 0)));

  // Custom GLSL Topographic Contour Shader Material (ZERO pitch-black silhouette — luminous teal height contours!)
  const contourMat = new THREE.ShaderMaterial({
    uniforms: {
      uLow: { value: new THREE.Color(0x0a1c20) },
      uHigh: { value: new THREE.Color(0x164a46) },
      uLine: { value: new THREE.Color(0x38c9a8) },
      uGold: { value: new THREE.Color(0xebc168) }
    },
    vertexShader: `
      varying vec3 vPos;
      varying vec3 vNrm;
      void main() {
        vPos = position;
        vNrm = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vPos;
      varying vec3 vNrm;
      uniform vec3 uLow, uHigh, uLine, uGold;
      void main() {
        float h = clamp((vPos.y + 2.2) / 4.2, 0.0, 1.0);
        float lit = 0.45 + 0.55 * max(0.0, dot(vNrm, normalize(vec3(0.4, 0.8, 0.6))));
        vec3 col = mix(uLow, uHigh, h) * lit;
        // Glowing horizontal topographic elevation contour bands!
        float contour = smoothstep(0.06, 0.0, abs(fract(vPos.y * 2.4) - 0.5));
        float gridX = smoothstep(0.04, 0.0, abs(fract(vPos.x * 1.1) - 0.5)) * 0.28;
        col += uLine * (contour * 0.68 + gridX);
        col += uGold * smoothstep(0.75, 1.0, h) * 0.22;
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  // Build YOUR 48-Week Sculpted Ridge
  const shape = new THREE.Shape();
  shape.moveTo(-span / 2, -2.2);
  const ridgePts = [];
  pts.forEach((p, i) => {
    const x = -span / 2 + (i / Math.max(1, pts.length - 1)) * span;
    const h = -2.0 + (Math.abs(p.delta_kg || 0) / maxAbs) * 4.0;
    shape.lineTo(x, h);
    ridgePts.push(new THREE.Vector3(x, h, 0.42));
  });
  shape.lineTo(span / 2, -2.2);
  shape.closePath();

  const wall = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, { depth: 0.84, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.04, bevelSegments: 2 }),
    contourMat
  );
  root.add(wall);

  // Glowing Emerald Crest Tube + Architectural Vertical Struts along YOUR Ridge
  const crest = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ridgePts), 96, 0.065, 10, false),
    new THREE.MeshStandardMaterial({ color: 0x5effa9, emissive: 0x25c998, emissiveIntensity: 2.0 })
  );
  root.add(crest);

  // Second Translucent Glowing Amber Wall + Crest for AVERAGE DIETER (−11.5 kg) placed visibly IN FRONT/SIDE!
  const avgShape = new THREE.Shape();
  avgShape.moveTo(-span / 2, -2.2);
  const avgPts = [];
  for (let i = 0; i <= 24; i++) {
    const f = i / 24, x = -span / 2 + f * span;
    const h = -2.0 + ((Math.abs(avgEnd) * Math.sin(f * Math.PI * 0.58)) / maxAbs) * 4.0;
    avgShape.lineTo(x, h);
    avgPts.push(new THREE.Vector3(x, h, 1.95));
  }
  avgShape.lineTo(span / 2, -2.2); avgShape.closePath();
  const avgWall = new THREE.Mesh(
    new THREE.ShapeGeometry(avgShape),
    new THREE.MeshBasicMaterial({ color: 0xebc168, transparent: true, opacity: 0.16, side: THREE.DoubleSide })
  );
  avgWall.position.z = 1.95;
  root.add(avgWall);

  const avgTube = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(avgPts), 48, 0.055, 8, false),
    new THREE.MeshStandardMaterial({ color: 0xf7bd38, emissive: 0xd4961a, emissiveIntensity: 1.8 })
  );
  root.add(avgTube);

  // Clean Vertical Laser Hairline Needle + Glowing Beacon Orb (NO ugly beige square slab!)
  const scanner = new THREE.Group();
  const laserRod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, 4.4, 8),
    new THREE.MeshBasicMaterial({ color: 0xf7bd38, transparent: true, opacity: 0.85 })
  );
  laserRod.position.z = 0.42;
  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.15, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0xf7bd38, emissive: 0xf7bd38, emissiveIntensity: 2.4 })
  );
  beacon.position.z = 0.42;
  scanner.add(laserRod, beacon);
  root.add(scanner);

  const state = { mx: 0, my: 0, rotX: 0.06, rotY: -0.22, velX: 0, velY: 0, targetScanX: span / 2, targetScanY: ridgePts[ridgePts.length - 1]?.y || 1.2, flyT: -1 };
  const detach = attachDragOrbit(canvas, state);

  function resize() {
    const r = canvas.parentElement ? canvas.parentElement.getBoundingClientRect() : canvas.getBoundingClientRect();
    const w = Math.max(240, r.width), h = Math.max(220, r.height);
    renderer.setSize(w, h, false);
    const asp = w / h;
    camera.aspect = asp;
    camera.position.z = asp < 1 ? 10.2 * Math.max(1.25, 0.92 / asp) : 9.8;
    root.position.y = asp < 1 ? 0.35 : -0.1;
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize);
  if (canvas.parentElement) ro.observe(canvas.parentElement);
  resize();

  let alive = true, raf = 0;
  function loop() {
    if (!alive) return;
    state.velX *= 0.9; state.velY *= 0.9;
    state.rotY += state.velY; state.rotX = Math.max(-0.3, Math.min(0.45, state.rotX + state.velX));

    if (state.flyT >= 0) {
      state.flyT += 0.008;
      const a = state.flyT * Math.PI * 1.1;
      camera.position.x = Math.sin(a) * 8.6;
      camera.position.z = Math.cos(a) * 8.6 + 1.8;
      camera.position.y = 3.0 + Math.sin(a * 2) * 1.1;
      camera.lookAt(0, 0, 0);
      if (state.flyT >= 1.0) state.flyT = -1;
    } else {
      root.rotation.y = state.rotY + state.mx * 0.22;
      root.rotation.x = state.rotX + state.my * 0.10;
    }

    scanner.position.x += (state.targetScanX - scanner.position.x) * 0.14;
    beacon.position.y += (state.targetScanY - beacon.position.y) * 0.14;
    renderer.render(scene, camera);
    raf = requestAnimationFrame(loop);
  }
  raf = requestAnimationFrame(loop);

  return {
    setWeekIndex(i) {
      const idx = Math.max(0, Math.min(ridgePts.length - 1, i));
      state.targetScanX = ridgePts[idx].x;
      state.targetScanY = ridgePts[idx].y;
    },
    flythrough() { state.flyT = 0; },
    destroy() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); detach(); renderer.dispose(); }
  };
}

// 3. 3D AL-JAZARI INTERLOCKING BRONZE & TITANIUM GEARWORK (07/oss.html — Zero Black Voids!)
export function mountAutomata3D(canvas, count = 6) {
  const renderer = createRenderer(canvas, 0x05060a, false);
  const scene = new THREE.Scene();
  scene.environment = createStudioEnv(renderer);

  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 80);
  camera.position.set(0, 0.2, 8.8);
  addStudioLights(scene, 0x4cd3e0);

  const root = new THREE.Group();
  scene.add(root);

  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf0c975, metalness: 0.90, roughness: 0.22, envMapIntensity: 1.4 });
  const titaniumMat = new THREE.MeshStandardMaterial({ color: 0x8ea0b5, metalness: 0.88, roughness: 0.25, envMapIntensity: 1.4 });
  const cyanWire = new THREE.MeshBasicMaterial({ color: 0x4cd3e0, wireframe: true });

  const positions = [
    [-2.4, 1.15, 0], [0, 1.45, 0.22], [2.4, 1.05, -0.1],
    [-2.15, -1.15, 0.15], [0.15, -1.35, -0.1], [2.35, -1.1, 0.2]
  ];
  const radii = [1.02, 1.22, 0.96, 0.98, 1.10, 1.00];
  const assemblies = [];

  for (let i = 0; i < count; i++) {
    const g = new THREE.Group();
    const r = radii[i];
    const mat = i % 2 === 0 ? goldMat : titaniumMat;

    // Chamfered dual outer rim + inner rivet ring
    g.add(new THREE.Mesh(new THREE.TorusGeometry(r, 0.085, 16, 48), mat));
    g.add(new THREE.Mesh(new THREE.TorusGeometry(r * 0.72, 0.032, 12, 36), goldMat));

    // Holographic glowing cyan ring + faceted wireframe core (NO flat toy cubes!)
    const holoRing = new THREE.Mesh(
      new THREE.TorusGeometry(r * 0.44, 0.028, 12, 32),
      new THREE.MeshStandardMaterial({ color: 0x4cd3e0, emissive: 0x22b8cf, emissiveIntensity: 1.8 })
    );
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(r * 0.28, 0), cyanWire.clone());
    g.add(holoRing, core);

    // 18 Beveled Involute Gear Teeth + 6 Spokes
    const tGeo = new THREE.BoxGeometry(0.10, 0.20, 0.14);
    for (let k = 0; k < 18; k++) {
      const a = (k / 18) * Math.PI * 2;
      const tooth = new THREE.Mesh(tGeo, mat);
      tooth.position.set(Math.cos(a) * (r + 0.10), Math.sin(a) * (r + 0.10), 0);
      tooth.rotation.z = a + Math.PI / 2;
      g.add(tooth);
    }
    for (let s = 0; s < 3; s++) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(r * 1.44, 0.048, 0.045), mat);
      sp.rotation.z = (s * Math.PI) / 3;
      g.add(sp);
    }

    g.position.set(...positions[i]);
    root.add(g);
    assemblies.push({ g, holoRing, core, dir: i % 2 === 0 ? 1 : -1, speed: 0.42 + (i % 3) * 0.14 });
  }

  // Luminous golden energy conduits between assemblies
  const linePts = [0, 1, 1, 2, 0, 3, 1, 4, 2, 5, 3, 4, 4, 5];
  const verts = [];
  for (let i = 0; i < linePts.length; i += 2) verts.push(...positions[linePts[i]], ...positions[linePts[i + 1]]);
  const cGeo = new THREE.BufferGeometry();
  cGeo.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
  root.add(new THREE.LineSegments(cGeo, new THREE.LineBasicMaterial({ color: 0xf0c975, transparent: true, opacity: 0.52 })));

  const state = { mx: 0, my: 0, rotX: 0, rotY: 0, velX: 0, velY: 0, active: 0 };
  const detach = attachDragOrbit(canvas, state);

  function resize() {
    const r = canvas.parentElement ? canvas.parentElement.getBoundingClientRect() : canvas.getBoundingClientRect();
    const w = Math.max(240, r.width), h = Math.max(220, r.height);
    renderer.setSize(w, h, false);
    const asp = w / h;
    camera.aspect = asp;
    camera.position.z = asp < 1.05 ? 9.2 * Math.max(1.18, 1.08 / asp) : 8.6;
    root.position.y = asp < 1 ? 0.35 : 0;
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize);
  if (canvas.parentElement) ro.observe(canvas.parentElement);
  resize();

  let alive = true, raf = 0;
  const clock = new THREE.Clock();
  function loop() {
    if (!alive) return;
    const t = clock.getElapsedTime();
    state.velX *= 0.9; state.velY *= 0.9;
    state.rotY += state.velY; state.rotX += state.velX;
    root.rotation.y = state.rotY + state.mx * 0.24;
    root.rotation.x = state.rotX + state.my * 0.16;

    assemblies.forEach((a, i) => {
      const mult = i === state.active ? 2.4 : 1.0;
      a.g.rotation.z = t * a.speed * a.dir * mult;
      a.core.rotation.x = t * 1.3; a.core.rotation.y = t * 1.1;
      a.holoRing.rotation.x = t * 1.5;
      const sc = i === state.active ? 1.15 : 1.0;
      a.g.scale.lerp(new THREE.Vector3(sc, sc, sc), 0.1);
      a.holoRing.material.emissive.setHex(i === state.active ? 0xf7bd38 : 0x22b8cf);
    });
    renderer.render(scene, camera);
    raf = requestAnimationFrame(loop);
  }
  raf = requestAnimationFrame(loop);

  return {
    focus(idx) { state.active = idx; },
    destroy() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); detach(); renderer.dispose(); }
  };
}

// 4. 3D CELESTIAL ARMILLARY KNOWLEDGE UNIVERSE (07/about.html — Engraved Ticks + Dual-Core Sun + Orbital Halos!)
export function mountConstellation3D(canvas) {
  const renderer = createRenderer(canvas, 0x050508, false);
  const scene = new THREE.Scene();
  scene.environment = createStudioEnv(renderer);

  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 80);
  camera.position.set(0, 0.2, 8.6);
  addStudioLights(scene, 0xd4a4eb);

  const root = new THREE.Group();
  scene.add(root);

  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf0c975, metalness: 0.92, roughness: 0.20, envMapIntensity: 1.4 });
  const r1 = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.045, 16, 96), goldMat);
  const r2 = new THREE.Mesh(new THREE.TorusGeometry(2.24, 0.036, 16, 96), goldMat); r2.rotation.x = Math.PI / 3;
  const r3 = new THREE.Mesh(new THREE.TorusGeometry(1.94, 0.030, 16, 96), goldMat); r3.rotation.y = Math.PI / 2.6;
  root.add(r1, r2, r3);

  // 36 Brass Meridian Degree Ticks on Outer Ring
  const tkGeo = new THREE.BoxGeometry(0.028, 0.12, 0.05);
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const tk = new THREE.Mesh(tkGeo, goldMat);
    tk.position.set(Math.cos(a) * 2.46, Math.sin(a) * 2.46, 0);
    tk.rotation.z = a + Math.PI / 2;
    r1.add(tk);
  }

  // Dual-Layered Glowing Sun Core (Solid Dark-Gold Inner + Outer Glowing Wireframe Cage)
  const sunInner = new THREE.Mesh(new THREE.IcosahedronGeometry(0.36, 1), new THREE.MeshStandardMaterial({ color: 0x3b280e, emissive: 0xd4961a, emissiveIntensity: 1.2, metalness: 0.85, roughness: 0.2 }));
  const sunCage = new THREE.Mesh(new THREE.IcosahedronGeometry(0.54, 1), new THREE.MeshBasicMaterial({ color: 0xf0c975, wireframe: true, transparent: true, opacity: 0.72 }));
  root.add(sunInner, sunCage);

  // 4 Refractive Faceted Crystal Nodes with Orbital Halo Rings!
  const pColors = [0x4cd3e0, 0x38c9a8, 0xf7bd38, 0xe87a5e];
  const pCoords = [[-1.58, 1.12, 0.55], [1.58, 1.12, -0.45], [1.48, -1.14, 0.55], [-1.48, -1.14, -0.45]];
  const nodes = pCoords.map((c, i) => {
    const grp = new THREE.Group();
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.24, 0),
      new THREE.MeshStandardMaterial({ color: pColors[i], emissive: pColors[i], emissiveIntensity: 1.2, metalness: 0.75, roughness: 0.12 })
    );
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.38, 0.018, 10, 32),
      new THREE.MeshBasicMaterial({ color: pColors[i], transparent: true, opacity: 0.75 })
    );
    halo.rotation.x = Math.PI / 2.5;
    grp.add(crystal, halo);
    grp.position.set(...c);
    root.add(grp);
    return { grp, crystal, halo };
  });

  const ev = [];
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) ev.push(...pCoords[i], ...pCoords[j]);
  const eGeo = new THREE.BufferGeometry();
  eGeo.setAttribute("position", new THREE.Float32BufferAttribute(ev, 3));
  root.add(new THREE.LineSegments(eGeo, new THREE.LineBasicMaterial({ color: 0xf0c975, transparent: true, opacity: 0.45 })));

  const state = { mx: 0, my: 0, rotX: 0, rotY: 0, velX: 0, velY: 0, active: 0 };
  const detach = attachDragOrbit(canvas, state);

  function resize() {
    const r = canvas.parentElement ? canvas.parentElement.getBoundingClientRect() : canvas.getBoundingClientRect();
    const w = Math.max(240, r.width), h = Math.max(220, r.height);
    renderer.setSize(w, h, false);
    const asp = w / h;
    camera.aspect = asp;
    // Pull camera back & elevate armillary cleanly BETWEEN top clock & bottom dossier card on mobile!
    camera.position.z = asp < 1 ? 9.4 * Math.max(1.22, 0.96 / asp) : 8.4;
    root.position.y = asp < 1 ? 1.35 : 0.15;
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize);
  if (canvas.parentElement) ro.observe(canvas.parentElement);
  resize();

  let alive = true, raf = 0;
  const clock = new THREE.Clock();
  function loop() {
    if (!alive) return;
    const t = clock.getElapsedTime();
    state.velX *= 0.92; state.velY *= 0.92;
    state.rotY += state.velY; state.rotX += state.velX;
    root.rotation.y = state.rotY + t * 0.14 + state.mx * 0.28;
    root.rotation.x = state.rotX + state.my * 0.18;
    r2.rotation.z = t * 0.22; r3.rotation.x = -t * 0.18;
    sunCage.rotation.y = -t * 0.45;
    nodes.forEach((n, i) => {
      n.crystal.rotation.y = t * 1.4;
      n.halo.rotation.z = -t * 1.1;
      const sc = i === state.active ? 1.48 : 1.0;
      n.grp.scale.lerp(new THREE.Vector3(sc, sc, sc), 0.1);
    });
    renderer.render(scene, camera);
    raf = requestAnimationFrame(loop);
  }
  raf = requestAnimationFrame(loop);

  return {
    focus(idx) { state.active = idx; },
    destroy() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); detach(); renderer.dispose(); }
  };
}

// 5. HOLOGRAPHIC STACKED STRATA COST MONOLITHS (07/hire.html — Killed the 1998 unlit boxes!)
export function mountCostMonolith3D(canvas) {
  const renderer = createRenderer(canvas, 0x06070a, true);
  const scene = new THREE.Scene();
  scene.environment = createStudioEnv(renderer);

  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 60);
  camera.position.set(0, 2.35, 7.8);
  camera.lookAt(0, 1.15, 0);
  addStudioLights(scene, 0x38c9a8);

  const root = new THREE.Group();
  scene.add(root);

  const grid = new THREE.GridHelper(8, 16, 0xebc168, 0x1c2026);
  grid.material.transparent = true; grid.material.opacity = 0.45;
  root.add(grid);

  // Build 14 Stacked Glowing Architectural Strata Plates for AWS vs 2 Sleek Jade Plates for SFTPGo
  const awsGroup = new THREE.Group(); awsGroup.position.x = -1.45; root.add(awsGroup);
  const awsPlates = [];
  const plateGeo = new THREE.BoxGeometry(1.38, 0.11, 1.38);
  const awsMat = new THREE.MeshStandardMaterial({ color: 0xe85a4a, emissive: 0x992418, emissiveIntensity: 1.1, metalness: 0.75, roughness: 0.22 });
  for (let i = 0; i < 14; i++) {
    const p = new THREE.Mesh(plateGeo, awsMat);
    p.position.y = 0.12 + i * 0.24;
    awsGroup.add(p);
    awsPlates.push(p);
  }
  const awsCage = new THREE.Mesh(new THREE.BoxGeometry(1.52, 3.5, 1.52), new THREE.MeshBasicMaterial({ color: 0xe85a4a, wireframe: true, transparent: true, opacity: 0.35 }));
  awsCage.position.y = 1.75; awsGroup.add(awsCage);

  const sftpGroup = new THREE.Group(); sftpGroup.position.x = 1.45; root.add(sftpGroup);
  const sftpMat = new THREE.MeshStandardMaterial({ color: 0x4df2c9, emissive: 0x1ea889, emissiveIntensity: 1.6, metalness: 0.85, roughness: 0.18 });
  const sftpPlates = [];
  for (let i = 0; i < 4; i++) {
    const p = new THREE.Mesh(plateGeo, sftpMat);
    p.position.y = 0.12 + i * 0.22;
    sftpGroup.add(p);
    sftpPlates.push(p);
  }
  const sftpRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.025, 12, 48), new THREE.MeshBasicMaterial({ color: 0x4df2c9, transparent: true, opacity: 0.65 }));
  sftpRing.rotation.x = Math.PI / 2; sftpRing.position.y = 0.06; sftpGroup.add(sftpRing);

  const state = { awsCount: 10, sftpCount: 2 };
  function resize() {
    const r = canvas.parentElement ? canvas.parentElement.getBoundingClientRect() : canvas.getBoundingClientRect();
    const w = Math.max(220, r.width), h = Math.max(180, r.height);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize);
  if (canvas.parentElement) ro.observe(canvas.parentElement);
  resize();

  let alive = true, raf = 0;
  const clock = new THREE.Clock();
  function loop() {
    if (!alive) return;
    const t = clock.getElapsedTime();
    awsPlates.forEach((p, i) => {
      const show = i < state.awsCount;
      const target = show ? 1 : 0.001;
      p.scale.x += (target - p.scale.x) * 0.12;
      p.scale.z = p.scale.x;
      p.visible = p.scale.x > 0.02;
    });
    const cageH = Math.max(0.5, state.awsCount * 0.24 + 0.12);
    awsCage.scale.y += ((cageH / 3.5) - awsCage.scale.y) * 0.12;
    awsCage.position.y = (awsCage.scale.y * 3.5) / 2;

    sftpPlates.forEach((p, i) => { p.visible = i < state.sftpCount; });
    sftpRing.rotation.z = t * 0.8;
    root.rotation.y = Math.sin(t * 0.45) * 0.28;
    renderer.render(scene, camera);
    raf = requestAnimationFrame(loop);
  }
  raf = requestAnimationFrame(loop);

  return {
    setRatio(awsCost, sftpCost) {
      state.awsCount = Math.max(3, Math.min(14, Math.round(awsCost / 480)));
      state.sftpCount = Math.max(1, Math.min(3, Math.round(sftpCost / 55)));
    },
    destroy() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); renderer.dispose(); }
  };
}
