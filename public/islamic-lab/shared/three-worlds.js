// Real-Time Three.js PBR 3D Worlds (Local Vendored Three.js r170, preserveDrawingBuffer: true)
// Powers: 3D Golden Astrolabe, 3D Sculpted 48-Week Canyon, 3D Al-Jazari Automata, 3D Armillary Universe, 3D Cost Monoliths.
import * as THREE from "../vendor/three.module.min.js";

function createRenderer(canvas, bgHex = 0x050507, alpha = false) {
  const renderer = new THREE.WebGLRenderer({
    canvas, antialias: true, alpha, preserveDrawingBuffer: true, powerPreference: "high-performance"
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;
  if (!alpha) renderer.setClearColor(bgHex, 1);
  return renderer;
}

function addStudioLights(scene, accentHex = 0x38c9a8) {
  scene.add(new THREE.AmbientLight(0xfff1d6, 0.55));
  const key = new THREE.DirectionalLight(0xffe1a4, 2.8);
  key.position.set(5, 7, 6);
  scene.add(key);

  const rim = new THREE.PointLight(accentHex, 4.2, 24);
  rim.position.set(-5, -2.5, 4);
  scene.add(rim);

  const goldFill = new THREE.PointLight(0xf7bd38, 3.4, 22);
  goldFill.position.set(4, -3, -3);
  scene.add(goldFill);

  return { key, rim, goldFill };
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

// 1. 3D MACHINED GOLDEN ASTROLABE OBSERVATORY (07/index.html & Hub)
export function mountAstrolabe3D(canvas, opts = {}) {
  const renderer = createRenderer(canvas, opts.bg ?? 0x050507, !!opts.alpha);
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(opts.bg ?? 0x050507, 0.045);

  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 80);
  camera.position.set(0, 0.25, opts.camZ ?? 7.8);
  const lights = addStudioLights(scene, 0x38c9a8);

  const goldMat = new THREE.MeshStandardMaterial({ color: 0xebc168, metalness: 0.92, roughness: 0.22 });
  const darkBrass = new THREE.MeshStandardMaterial({ color: 0x201c16, metalness: 0.85, roughness: 0.35 });
  const jadeGlow = new THREE.MeshStandardMaterial({ color: 0x38c9a8, emissive: 0x1e8f76, emissiveIntensity: 1.4, metalness: 0.5, roughness: 0.2 });
  const wireMat = new THREE.MeshBasicMaterial({ color: 0xebc168, wireframe: true, transparent: true, opacity: 0.48 });

  const root = new THREE.Group();
  scene.add(root);

  // Outer Machined Mater Bezel + 72 Degree Teeth
  const mater = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.11, 24, 96), goldMat);
  root.add(mater);
  const innerTrack = new THREE.Mesh(new THREE.TorusGeometry(2.04, 0.04, 16, 80), darkBrass);
  root.add(innerTrack);

  const toothGeo = new THREE.BoxGeometry(0.032, 0.14, 0.08);
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const t = new THREE.Mesh(toothGeo, i % 6 === 0 ? jadeGlow : goldMat);
    t.position.set(Math.cos(a) * 2.19, Math.sin(a) * 2.19, 0.04);
    t.rotation.z = a + Math.PI / 2;
    if (i % 6 === 0) t.scale.set(1.5, 1.45, 1.4);
    root.add(t);
  }

  // Throne (Kursi) + Suspension Ring
  const kursi = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.055, 16, 40), goldMat);
  kursi.position.set(0, 2.78, 0);
  root.add(kursi);

  // Rotating Rete Star-Wheel + Tilted 3D Celestial Ecliptic Ring
  const rete = new THREE.Group();
  root.add(rete);
  const ecliptic = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.065, 20, 72), goldMat);
  ecliptic.position.set(0, 0.24, 0.12);
  ecliptic.rotation.x = 0.24;
  rete.add(ecliptic);

  const meridian = new THREE.Mesh(new THREE.TorusGeometry(1.78, 0.035, 16, 72), goldMat);
  meridian.rotation.y = Math.PI / 3;
  rete.add(meridian);

  // 8-Fold Islamic Star Octagram Filigree at Core
  const oct1 = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.028, 6, 4), goldMat);
  const oct2 = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.028, 6, 4), goldMat);
  oct2.rotation.z = Math.PI / 4;
  rete.add(oct1, oct2);

  // 6 Luminous Portal Gems around the Rete (corresponding to the 6 rooms!)
  const gemGeo = new THREE.OctahedronGeometry(0.14, 0);
  const gems = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
    const mat = i === 0 ? jadeGlow.clone() : new THREE.MeshStandardMaterial({ color: 0xf7bd38, emissive: 0x8f5b12, emissiveIntensity: 0.9, metalness: 0.7, roughness: 0.15 });
    const g = new THREE.Mesh(gemGeo, mat);
    g.position.set(Math.cos(a) * 1.92, Math.sin(a) * 1.92, 0.22);
    root.add(g);
    gems.push(g);
  }

  // Sweeping Brass Alidade Sight-Rule (aims toward active chapter!)
  const alidade = new THREE.Group();
  const bar = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.075, 0.06), goldMat);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.24, 24), goldMat);
  hub.rotation.x = Math.PI / 2;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 8), jadeGlow);
  tip.position.set(2.26, 0, 0.05); tip.rotation.z = -Math.PI / 2;
  alidade.add(bar, hub, tip);
  alidade.position.z = 0.26;
  root.add(alidade);

  // 360 Floating Golden Celestial Dust Particles
  const pCount = 360;
  const pPos = new Float32Array(pCount * 3);
  for (let i = 0; i < pCount; i++) {
    const rad = 2.8 + Math.random() * 5.2;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    pPos[i * 3] = rad * Math.sin(ph) * Math.cos(th);
    pPos[i * 3 + 1] = rad * Math.sin(ph) * Math.sin(th);
    pPos[i * 3 + 2] = rad * Math.cos(ph) - 1.0;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
  const stars = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: 0xebc168, size: 0.045, transparent: true, opacity: 0.72 }));
  scene.add(stars);

  const state = { mx: 0, my: 0, rotX: 0.14, rotY: -0.22, velX: 0, velY: 0, targetAlidade: -Math.PI / 2, mode: "brass" };
  const detach = attachDragOrbit(canvas, state);

  function resize() {
    const r = canvas.parentElement ? canvas.parentElement.getBoundingClientRect() : canvas.getBoundingClientRect();
    const w = Math.max(240, r.width), h = Math.max(200, r.height);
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
    state.velX *= 0.92; state.velY *= 0.92;
    state.rotX += state.velX;
    state.rotY += state.velY;

    root.rotation.y = state.rotY + state.mx * 0.34 + Math.sin(t * 0.35) * 0.12;
    root.rotation.x = state.rotX + state.my * 0.24 + Math.cos(t * 0.28) * 0.06;

    rete.rotation.z = t * 0.16;
    meridian.rotation.x = t * 0.24;
    meridian.rotation.y = Math.PI / 3 + t * 0.18;

    // Smooth Alidade pointer convergence
    alidade.rotation.z += (state.targetAlidade - alidade.rotation.z) * 0.08;
    stars.rotation.y = t * 0.03;
    lights.rim.position.x = Math.cos(t * 0.6) * 5;
    lights.rim.position.y = Math.sin(t * 0.5) * 4;

    renderer.render(scene, camera);
    raf = requestAnimationFrame(loop);
  }
  raf = requestAnimationFrame(loop);

  return {
    selectChapter(idx) {
      state.targetAlidade = (idx / 6) * Math.PI * 2 - Math.PI / 2;
      gems.forEach((g, i) => {
        g.scale.setScalar(i === idx ? 1.65 : 1.0);
        g.material.emissive.setHex(i === idx ? 0x38c9a8 : 0x8f5b12);
        g.material.emissiveIntensity = i === idx ? 2.2 : 0.7;
      });
    },
    setMode(m) {
      state.mode = m;
      const isWire = m === "wireframe";
      const isEclipse = m === "eclipse";
      goldMat.wireframe = isWire;
      darkBrass.wireframe = isWire;
      goldMat.color.setHex(isEclipse ? 0xd95344 : 0xebc168);
      lights.rim.color.setHex(isEclipse ? 0xf7bd38 : 0x38c9a8);
      lights.key.intensity = isEclipse ? 1.4 : 2.8;
    },
    destroy() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); detach(); renderer.dispose(); }
  };
}

// 2. 3D SCULPTED 48-WEEK DESCENT CANYON (07/weight.html — Shift-Invariant Only!)
export function mountTerrain3D(canvas, points = [], avgEnd = -11.5) {
  const renderer = createRenderer(canvas, 0x050507, false);
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x050507, 0.045);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(0.6, 4.4, 9.6);
  camera.lookAt(0, -0.3, 0);
  addStudioLights(scene, 0x38c9a8);

  const root = new THREE.Group();
  scene.add(root);

  // Architectural floor coordinate grid
  const grid = new THREE.GridHelper(16, 24, 0xebc168, 0x1a2024);
  grid.position.y = -2.35;
  grid.material.transparent = true;
  grid.material.opacity = 0.35;
  root.add(grid);

  const pts = points.length ? points : [{ wk: 0, delta_kg: 0 }, { wk: 48, delta_kg: -37.2 }];
  const span = 10.6;
  const maxAbs = Math.max(44, ...pts.map(p => Math.abs(p.delta_kg || 0)));

  // Build 3D extruded mountain-wall ribbon representing cumulative weight lost (height rises as progress deepens!)
  const shape = new THREE.Shape();
  shape.moveTo(-span / 2, -2.3);
  const ridgePts = [];
  pts.forEach((p, i) => {
    const x = -span / 2 + (i / Math.max(1, pts.length - 1)) * span;
    const h = -2.1 + (Math.abs(p.delta_kg || 0) / maxAbs) * 4.2;
    shape.lineTo(x, h);
    ridgePts.push(new THREE.Vector3(x, h, 0.35));
  });
  shape.lineTo(span / 2, -2.3);
  shape.closePath();

  const extrudeGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.7, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.04, bevelSegments: 3 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x0d2621, metalness: 0.72, roughness: 0.28 });
  const wall = new THREE.Mesh(extrudeGeo, wallMat);
  root.add(wall);

  // Glowing emerald crest tube along your real 48-week ridge
  const curve = new THREE.CatmullRomCurve3(ridgePts);
  const crest = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 96, 0.055, 10, false),
    new THREE.MeshStandardMaterial({ color: 0x38c9a8, emissive: 0x22b391, emissiveIntensity: 1.8 })
  );
  root.add(crest);

  // Parallel shallow amber ridge for Average Dieter (−11.5 kg benchmark)
  const avgPts = [];
  for (let i = 0; i <= 20; i++) {
    const f = i / 20;
    const x = -span / 2 + f * span;
    const avgCur = Math.abs(avgEnd) * Math.sin(f * Math.PI * 0.56);
    avgPts.push(new THREE.Vector3(x, -2.1 + (avgCur / maxAbs) * 4.2, -1.45));
  }
  const avgCurve = new THREE.CatmullRomCurve3(avgPts);
  const avgTube = new THREE.Mesh(
    new THREE.TubeGeometry(avgCurve, 48, 0.042, 8, false),
    new THREE.MeshStandardMaterial({ color: 0xebc168, emissive: 0x9b6d16, emissiveIntensity: 1.2 })
  );
  root.add(avgTube);

  // Vertical Glowing 3D Laser-Scanner Plane tracking active check-in week!
  const scanner = new THREE.Group();
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 5.0),
    new THREE.MeshBasicMaterial({ color: 0xebc168, transparent: true, opacity: 0.14, side: THREE.DoubleSide })
  );
  plane.rotation.y = Math.PI / 2;
  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0xebc168, emissive: 0xebc168, emissiveIntensity: 2.2 })
  );
  scanner.add(plane, beacon);
  root.add(scanner);

  const state = { mx: 0, my: 0, rotX: 0, rotY: -0.18, velX: 0, velY: 0, targetScanX: span / 2, targetScanY: ridgePts[ridgePts.length - 1]?.y || 1.2, flyT: -1 };
  const detach = attachDragOrbit(canvas, state);

  function resize() {
    const r = canvas.parentElement ? canvas.parentElement.getBoundingClientRect() : canvas.getBoundingClientRect();
    const w = Math.max(240, r.width), h = Math.max(220, r.height);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize);
  if (canvas.parentElement) ro.observe(canvas.parentElement);
  resize();

  let alive = true, raf = 0;
  function loop() {
    if (!alive) return;
    state.velX *= 0.9; state.velY *= 0.9;
    state.rotY += state.velY; state.rotX = Math.max(-0.35, Math.min(0.45, state.rotX + state.velX));

    if (state.flyT >= 0) {
      state.flyT += 0.008;
      const a = state.flyT * Math.PI * 1.1;
      camera.position.x = Math.sin(a) * 8.2;
      camera.position.z = Math.cos(a) * 8.2 + 1.5;
      camera.position.y = 3.2 + Math.sin(a * 2) * 1.2;
      camera.lookAt(0, 0, 0);
      if (state.flyT >= 1.0) state.flyT = -1;
    } else {
      root.rotation.y = state.rotY + state.mx * 0.24;
      root.rotation.x = state.rotX + state.my * 0.12;
    }

    scanner.position.x += (state.targetScanX - scanner.position.x) * 0.14;
    beacon.position.y += (state.targetScanY - beacon.position.y) * 0.14;
    beacon.position.z = 0.35;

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

// 3. 3D AL-JAZARI INTERLOCKING METALLIC GEARWORK AUTOMATA (07/oss.html)
export function mountAutomata3D(canvas, count = 6) {
  const renderer = createRenderer(canvas, 0x050507, false);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 80);
  camera.position.set(0, 0.4, 9.2);
  addStudioLights(scene, 0x4cd3e0);

  const root = new THREE.Group();
  scene.add(root);

  const goldMat = new THREE.MeshStandardMaterial({ color: 0xebc168, metalness: 0.9, roughness: 0.22 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x2a2f38, metalness: 0.88, roughness: 0.28 });
  const cyanMat = new THREE.MeshStandardMaterial({ color: 0x4cd3e0, emissive: 0x168899, emissiveIntensity: 1.5 });

  const positions = [
    [-2.5, 1.15, 0], [0, 1.45, 0.2], [2.5, 1.05, -0.1],
    [-2.2, -1.2, 0.15], [0.2, -1.35, -0.1], [2.4, -1.15, 0.2]
  ];
  const radii = [1.05, 1.25, 0.98, 1.0, 1.12, 1.02];
  const assemblies = [];

  for (let i = 0; i < count; i++) {
    const g = new THREE.Group();
    const r = radii[i];
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.08, 14, 48), i % 2 === 0 ? goldMat : steelMat);
    g.add(rim);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(r * 0.34, 0), cyanMat.clone());
    g.add(core);

    const teeth = 16;
    const tGeo = new THREE.BoxGeometry(0.11, 0.22, 0.14);
    for (let k = 0; k < teeth; k++) {
      const a = (k / teeth) * Math.PI * 2;
      const tooth = new THREE.Mesh(tGeo, i % 2 === 0 ? goldMat : steelMat);
      tooth.position.set(Math.cos(a) * (r + 0.1), Math.sin(a) * (r + 0.1), 0);
      tooth.rotation.z = a + Math.PI / 2;
      g.add(tooth);
    }
    const sp1 = new THREE.Mesh(new THREE.BoxGeometry(r * 1.9, 0.055, 0.05), goldMat);
    const sp2 = new THREE.Mesh(new THREE.BoxGeometry(r * 1.9, 0.055, 0.05), goldMat);
    sp2.rotation.z = Math.PI / 2;
    g.add(sp1, sp2);

    g.position.set(...positions[i]);
    root.add(g);
    assemblies.push({ g, core, dir: i % 2 === 0 ? 1 : -1, speed: 0.45 + (i % 3) * 0.15 });
  }

  // Energy conduits linking assemblies
  const linePts = [0, 1, 1, 2, 0, 3, 1, 4, 2, 5, 3, 4, 4, 5];
  const verts = [];
  for (let i = 0; i < linePts.length; i += 2) {
    verts.push(...positions[linePts[i]], ...positions[linePts[i + 1]]);
  }
  const cGeo = new THREE.BufferGeometry();
  cGeo.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
  root.add(new THREE.LineSegments(cGeo, new THREE.LineBasicMaterial({ color: 0xebc168, transparent: true, opacity: 0.45 })));

  const state = { mx: 0, my: 0, rotX: 0, rotY: 0, velX: 0, velY: 0, active: 0 };
  const detach = attachDragOrbit(canvas, state);

  function resize() {
    const r = canvas.parentElement ? canvas.parentElement.getBoundingClientRect() : canvas.getBoundingClientRect();
    const w = Math.max(240, r.width), h = Math.max(220, r.height);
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
    state.velX *= 0.9; state.velY *= 0.9;
    state.rotY += state.velY; state.rotX += state.velX;
    root.rotation.y = state.rotY + state.mx * 0.28;
    root.rotation.x = state.rotX + state.my * 0.18;

    assemblies.forEach((a, i) => {
      const mult = i === state.active ? 2.4 : 1.0;
      a.g.rotation.z = t * a.speed * a.dir * mult;
      a.core.rotation.x = t * 1.4;
      a.core.rotation.y = t * 1.1;
      const s = i === state.active ? 1.16 : 1.0;
      a.g.scale.lerp(new THREE.Vector3(s, s, s), 0.1);
      a.core.material.emissive.setHex(i === state.active ? 0xebc168 : 0x168899);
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

// 4. 3D CELESTIAL ARMILLARY KNOWLEDGE UNIVERSE (07/about.html)
export function mountConstellation3D(canvas) {
  const renderer = createRenderer(canvas, 0x050507, false);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 80);
  camera.position.set(0, 0.3, 8.6);
  addStudioLights(scene, 0xd4a4eb);

  const root = new THREE.Group();
  scene.add(root);

  const goldMat = new THREE.MeshStandardMaterial({ color: 0xebc168, metalness: 0.9, roughness: 0.22 });
  const r1 = new THREE.Mesh(new THREE.TorusGeometry(2.65, 0.04, 16, 96), goldMat);
  const r2 = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.032, 16, 96), goldMat);
  r2.rotation.x = Math.PI / 3;
  const r3 = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.028, 16, 96), goldMat);
  r3.rotation.y = Math.PI / 2.6;
  root.add(r1, r2, r3);

  // Core Sun + 4 Pillar Satellites
  const sun = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45, 1), new THREE.MeshStandardMaterial({ color: 0xebc168, emissive: 0x996515, emissiveIntensity: 1.5, wireframe: true }));
  root.add(sun);

  const pColors = [0x4cd3e0, 0x38c9a8, 0xebc168, 0xe07a5f];
  const pCoords = [[-1.7, 1.2, 0.6], [1.7, 1.2, -0.5], [1.6, -1.25, 0.6], [-1.6, -1.25, -0.5]];
  const nodes = pCoords.map((c, i) => {
    const m = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.28, 0),
      new THREE.MeshStandardMaterial({ color: pColors[i], emissive: pColors[i], emissiveIntensity: 1.3 })
    );
    m.position.set(...c);
    root.add(m);
    return m;
  });

  // Cross-discipline geodesic edges
  const ev = [];
  for (let i = 0; i < 4; i++) {
    for (let j = i + 1; j < 4; j++) ev.push(...pCoords[i], ...pCoords[j]);
  }
  const eGeo = new THREE.BufferGeometry();
  eGeo.setAttribute("position", new THREE.Float32BufferAttribute(ev, 3));
  root.add(new THREE.LineSegments(eGeo, new THREE.LineBasicMaterial({ color: 0xebc168, transparent: true, opacity: 0.42 })));

  const state = { mx: 0, my: 0, rotX: 0, rotY: 0, velX: 0, velY: 0, active: 0 };
  const detach = attachDragOrbit(canvas, state);

  function resize() {
    const r = canvas.parentElement ? canvas.parentElement.getBoundingClientRect() : canvas.getBoundingClientRect();
    const w = Math.max(240, r.width), h = Math.max(220, r.height);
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
    state.velX *= 0.92; state.velY *= 0.92;
    state.rotY += state.velY; state.rotX += state.velX;
    root.rotation.y = state.rotY + t * 0.14 + state.mx * 0.3;
    root.rotation.x = state.rotX + state.my * 0.2;
    r2.rotation.z = t * 0.22;
    r3.rotation.x = -t * 0.18;
    sun.rotation.y = -t * 0.5;
    nodes.forEach((n, i) => {
      n.rotation.y = t * 1.3;
      const sc = i === state.active ? 1.55 : 1.0;
      n.scale.lerp(new THREE.Vector3(sc, sc, sc), 0.1);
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

// 5. 3D ARCHITECTURAL COST MONOLITHS (07/hire.html)
export function mountCostMonolith3D(canvas) {
  const renderer = createRenderer(canvas, 0x050507, true);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60);
  camera.position.set(0, 2.2, 7.6);
  camera.lookAt(0, 1.0, 0);
  addStudioLights(scene, 0x38c9a8);

  const root = new THREE.Group();
  scene.add(root);

  const base = new THREE.GridHelper(8, 12, 0xebc168, 0x22201d);
  root.add(base);

  const awsTower = new THREE.Mesh(
    new THREE.BoxGeometry(1.25, 1, 1.25),
    new THREE.MeshStandardMaterial({ color: 0xe05a4a, emissive: 0x7c1d14, emissiveIntensity: 0.7, metalness: 0.6, roughness: 0.25 })
  );
  awsTower.position.set(-1.35, 1.5, 0);
  root.add(awsTower);

  const sftpTower = new THREE.Mesh(
    new THREE.BoxGeometry(1.25, 1, 1.25),
    new THREE.MeshStandardMaterial({ color: 0x38c9a8, emissive: 0x168068, emissiveIntensity: 1.1, metalness: 0.85, roughness: 0.2 })
  );
  sftpTower.position.set(1.35, 0.25, 0);
  root.add(sftpTower);

  const state = { awsH: 3.0, sftpH: 0.28, curAws: 3.0, curSftp: 0.28 };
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
    state.curAws += (state.awsH - state.curAws) * 0.1;
    state.curSftp += (state.sftpH - state.curSftp) * 0.1;
    awsTower.scale.y = state.curAws; awsTower.position.y = state.curAws / 2;
    sftpTower.scale.y = state.curSftp; sftpTower.position.y = state.curSftp / 2;
    root.rotation.y = Math.sin(t * 0.45) * 0.24;
    renderer.render(scene, camera);
    raf = requestAnimationFrame(loop);
  }
  raf = requestAnimationFrame(loop);

  return {
    setRatio(awsCost, sftpCost) {
      state.awsH = Math.max(0.8, Math.min(4.2, awsCost / 1400));
      state.sftpH = Math.max(0.16, Math.min(1.0, (sftpCost / Math.max(1, awsCost)) * state.awsH * 2.5));
    },
    destroy() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); renderer.dispose(); }
  };
}
