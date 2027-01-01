"use client";

import { useEffect, useRef, useState } from "react";
import type { WeightProgressPoint } from "@/lib/weights";
import type { DailyFoodLog } from "@/lib/daily-food-baseline";
import { PANTRY_FOODS } from "@/lib/pantry-foods";

/**
 * Shared lightweight Three.js canvas host — pauses RAF when scrolled offscreen so 5 scenes stay 60fps.
 */
function useVisible(ref: React.RefObject<HTMLElement | null>) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { threshold: 0.08 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return visible;
}

/* ============================================================================
   #1 — 3D "Gravity Shed" Plate Stack (37 real 1-kg plates you no longer carry)
   ============================================================================ */
export function Demo01GravityPlates({ totalDeltaKg }: { totalDeltaKg: number }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const visible = useVisible(hostRef);
  const [dropTrigger, setDropTrigger] = useState(0);
  const plateCount = Math.max(5, Math.min(45, Math.round(Math.abs(totalDeltaKg))));

  useEffect(() => {
    if (!visible || !hostRef.current) return;
    const container = hostRef.current;
    let disposed = false;
    let raf = 0;

    async function init() {
      const THREE = await import("three");
      if (disposed || !container) return;

      const w = container.clientWidth || 440;
      const h = 270;
      const scene = new THREE.Scene();
      scene.background = new THREE.Color("#060606");
      scene.fog = new THREE.Fog("#060606", 10, 22);

      const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 50);
      camera.position.set(0, 4.6, 9.2);
      camera.lookAt(0, 2.2, 0);

      const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(w, h);
      container.innerHTML = "";
      container.appendChild(renderer.domElement);

      const amb = new THREE.AmbientLight(0xffffff, 0.55);
      const key = new THREE.DirectionalLight(0xffffff, 1.4);
      key.position.set(5, 10, 6);
      const rim = new THREE.PointLight(0x4ade80, 2.6, 18);
      rim.position.set(-4, 4, 4);
      scene.add(amb, key, rim);

      const grid = new THREE.GridHelper(18, 22, 0x262626, 0x151515);
      scene.add(grid);

      // Build 3 stacks of matte-black Olympic plates
      const geom = new THREE.CylinderGeometry(0.95, 0.95, 0.16, 28);
      const ringGeom = new THREE.TorusGeometry(0.92, 0.025, 8, 32);
      const mat = new THREE.MeshStandardMaterial({ color: 0x181818, metalness: 0.75, roughness: 0.3 });
      const greenMat = new THREE.MeshBasicMaterial({ color: 0x4ade80 });
      const grayMat = new THREE.MeshBasicMaterial({ color: 0x444444 });

      interface PlateBody {
        mesh: import("three").Group;
        targetY: number;
        y: number;
        vy: number;
        delay: number;
      }

      const plates: PlateBody[] = [];
      const stackXs = [-2.2, 0, 2.2];
      const stackHeights = [0, 0, 0];

      for (let i = 0; i < plateCount; i++) {
        const sIdx = i % 3;
        const level = stackHeights[sIdx]++;
        const targetY = 0.09 + level * 0.19;
        const g = new THREE.Group();
        const disc = new THREE.Mesh(geom, mat);
        const rimRing = new THREE.Mesh(ringGeom, (i + 1) % 10 === 0 ? greenMat : grayMat);
        rimRing.rotation.x = Math.PI / 2;
        rimRing.position.y = 0.08;
        g.add(disc, rimRing);

        const jitterX = (Math.sin(i * 12.7) * 0.06);
        const jitterZ = (Math.cos(i * 9.3) * 0.06);
        g.position.set(stackXs[sIdx] + jitterX, 7.5 + i * 0.32, jitterZ);
        scene.add(g);
        plates.push({ mesh: g, targetY, y: g.position.y, vy: 0, delay: i * 2 });
      }

      let dragAngle = 0;
      let isDrag = false;
      let lastX = 0;
      const onDown = (e: PointerEvent) => { isDrag = true; lastX = e.clientX; };
      const onMove = (e: PointerEvent) => {
        if (!isDrag) return;
        dragAngle += (e.clientX - lastX) * 0.008;
        lastX = e.clientX;
      };
      const onUp = () => { isDrag = false; };
      renderer.domElement.addEventListener("pointerdown", onDown);
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);

      let frame = 0;
      function animate() {
        if (disposed) return;
        frame++;
        for (const p of plates) {
          if (frame < p.delay) continue;
          if (p.y > p.targetY || Math.abs(p.vy) > 0.008) {
            p.vy -= 0.022;
            p.y += p.vy;
            if (p.y <= p.targetY) {
              p.y = p.targetY;
              p.vy = -p.vy * 0.28;
              if (Math.abs(p.vy) < 0.015) p.vy = 0;
            }
            p.mesh.position.y = p.y;
          }
        }
        const angle = dragAngle + frame * 0.003;
        camera.position.x = Math.sin(angle) * 9.4;
        camera.position.z = Math.cos(angle) * 9.4;
        camera.lookAt(0, 1.5, 0);
        renderer.render(scene, camera);
        raf = requestAnimationFrame(animate);
      }
      animate();

      return () => {
        renderer.domElement.removeEventListener("pointerdown", onDown);
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        renderer.dispose();
        geom.dispose();
        ringGeom.dispose();
        mat.dispose();
        greenMat.dispose();
        grayMat.dispose();
      };
    }

    let cleanup: (() => void) | undefined;
    init().then((fn) => { cleanup = fn; });
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      cleanup?.();
    };
  }, [visible, dropTrigger, plateCount]);

  return (
    <div>
      <div ref={hostRef} className="lab-3d-stage" />
      <div className="lab-demo-bar">
        <span>{plateCount} × 1 kg plates shed (every 10th glows emerald) · drag to orbit</span>
        <button type="button" className="fl-btn" onClick={() => setDropTrigger((n) => n + 1)}>
          Drop again
        </button>
      </div>
    </div>
  );
}

/* ============================================================================
   #2 — 3D Topographic Descent Terrain (wireframe canyon of your 48-week curve)
   ============================================================================ */
export function Demo02TopoTerrain({ points }: { points: WeightProgressPoint[] }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const visible = useVisible(hostRef);

  useEffect(() => {
    if (!visible || !hostRef.current || points.length < 2) return;
    const container = hostRef.current;
    let disposed = false;
    let raf = 0;

    async function init() {
      const THREE = await import("three");
      if (disposed || !container) return;

      const w = container.clientWidth || 440;
      const h = 270;
      const scene = new THREE.Scene();
      scene.background = new THREE.Color("#060606");
      scene.fog = new THREE.Fog("#060606", 9, 24);

      const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 60);
      camera.position.set(0, 5.2, 8.8);

      const renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(w, h);
      container.innerHTML = "";
      container.appendChild(renderer.domElement);

      const segX = points.length - 1;
      const segZ = 18;
      const plane = new THREE.PlaneGeometry(11, 5.5, segX, segZ);
      plane.rotateX(-Math.PI / 2);

      const pos = plane.attributes.position;
      const colors: number[] = [];
      const minDelta = Math.min(...points.map((p) => p.delta_kg));

      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const z = pos.getZ(i);
        const t = Math.max(0, Math.min(1, (x + 5.5) / 11));
        const idx = Math.min(points.length - 1, Math.round(t * (points.length - 1)));
        const normDrop = points[idx].delta_kg / Math.min(-1, minDelta); // 0 -> 1
        const valleyWall = Math.pow(Math.abs(z) / 2.75, 1.8) * 1.65;
        const y = 2.0 - normDrop * 2.5 + valleyWall;
        pos.setY(i, y);

        const c = new THREE.Color().setHSL(0.39, 0.65 * normDrop, 0.22 + 0.45 * normDrop);
        colors.push(c.r, c.g, c.b);
      }
      plane.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
      const wire = new THREE.Mesh(
        plane,
        new THREE.MeshBasicMaterial({ vertexColors: true, wireframe: true })
      );
      scene.add(wire);

      // Spine glow along center
      const curvePts = points.map((p, i) => {
        const x = -5.5 + (i / (points.length - 1)) * 11;
        const normDrop = p.delta_kg / Math.min(-1, minDelta);
        return new THREE.Vector3(x, 2.05 - normDrop * 2.5, 0);
      });
      const lineGeo = new THREE.BufferGeometry().setFromPoints(curvePts);
      const line = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0xf5f5f5 }));
      scene.add(line);

      let angle = 0.35;
      let dragging = false;
      let lx = 0;
      const onDown = (e: PointerEvent) => { dragging = true; lx = e.clientX; };
      const onMove = (e: PointerEvent) => { if (dragging) { angle += (e.clientX - lx) * 0.008; lx = e.clientX; } };
      const onUp = () => { dragging = false; };
      renderer.domElement.addEventListener("pointerdown", onDown);
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);

      function animate() {
        if (disposed) return;
        if (!dragging) angle += 0.0025;
        camera.position.x = Math.sin(angle) * 9.2;
        camera.position.z = Math.cos(angle) * 9.2;
        camera.lookAt(0, 0.8, 0);
        renderer.render(scene, camera);
        raf = requestAnimationFrame(animate);
      }
      animate();

      return () => {
        renderer.domElement.removeEventListener("pointerdown", onDown);
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        renderer.dispose();
        plane.dispose();
        lineGeo.dispose();
      };
    }

    let cleanup: (() => void) | undefined;
    init().then((fn) => { cleanup = fn; });
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      cleanup?.();
    };
  }, [visible, points]);

  return (
    <div>
      <div ref={hostRef} className="lab-3d-stage" />
      <div className="lab-demo-bar">
        <span>Wireframe valley of your 35 check-ins · emerald = deepest lows · drag to orbit</span>
      </div>
    </div>
  );
}

/* ============================================================================
   #3 — 3D Floating Plate Builder (tap foods to drop 3D items onto a ceramic plate)
   ============================================================================ */
export function Demo03Plate3D() {
  const hostRef = useRef<HTMLDivElement>(null);
  const visible = useVisible(hostRef);
  const [items, setItems] = useState<string[]>(["wonderfit-greek-blueberry", "milkman-light-yoghurt"]);

  const totals = items.reduce(
    (acc, id) => {
      const f = PANTRY_FOODS.find((x) => x.id === id);
      if (!f) return acc;
      const pt = f.portions[0];
      return { kcal: acc.kcal + pt.kcal, p: acc.p + pt.p };
    },
    { kcal: 0, p: 0 }
  );

  useEffect(() => {
    if (!visible || !hostRef.current) return;
    const container = hostRef.current;
    let disposed = false;
    let raf = 0;

    async function init() {
      const THREE = await import("three");
      if (disposed || !container) return;

      const w = container.clientWidth || 440;
      const h = 250;
      const scene = new THREE.Scene();
      scene.background = new THREE.Color("#060606");

      const camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 40);
      camera.position.set(0, 4.2, 6.4);
      camera.lookAt(0, 0.4, 0);

      const renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(w, h);
      container.innerHTML = "";
      container.appendChild(renderer.domElement);

      scene.add(new THREE.AmbientLight(0xffffff, 0.65));
      const dir = new THREE.DirectionalLight(0xffffff, 1.5);
      dir.position.set(4, 8, 5);
      scene.add(dir);

      const root = new THREE.Group();
      scene.add(root);

      // Ceramic dark plate
      const plateGeo = new THREE.CylinderGeometry(2.3, 1.85, 0.18, 48);
      const plateMat = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.25, metalness: 0.6 });
      const plateMesh = new THREE.Mesh(plateGeo, plateMat);
      root.add(plateMesh);

      // Calorie progress ring around plate rim
      const pct = Math.min(1, totals.kcal / 600);
      const ringGeo = new THREE.TorusGeometry(2.45, 0.045, 12, 64, Math.max(0.08, pct * Math.PI * 2));
      const ringMat = new THREE.MeshBasicMaterial({ color: totals.kcal > 500 ? 0xfb923c : 0x4ade80 });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI / 2;
      root.add(ring);

      const palette = [0x4ade80, 0x60a5fa, 0xc084fc, 0xfbbf24, 0xfb923c, 0xf5f5f5];
      const meshes: { m: import("three").Mesh; ty: number }[] = [];

      items.forEach((id, i) => {
        const angle = (i / Math.max(1, items.length)) * Math.PI * 2;
        const r = items.length === 1 ? 0 : 0.95;
        const geo = i % 2 === 0 ? new THREE.CylinderGeometry(0.42, 0.36, 0.55, 20) : new THREE.BoxGeometry(0.75, 0.35, 0.5);
        const mat = new THREE.MeshStandardMaterial({
          color: palette[i % palette.length],
          roughness: 0.35,
          metalness: 0.25,
        });
        const m = new THREE.Mesh(geo, mat);
        m.position.set(Math.cos(angle) * r, 3.2 + i * 0.4, Math.sin(angle) * r);
        root.add(m);
        meshes.push({ m, ty: 0.36 });
      });

      function animate() {
        if (disposed) return;
        root.rotation.y += 0.006;
        for (const obj of meshes) {
          obj.m.position.y += (obj.ty - obj.m.position.y) * 0.12;
        }
        renderer.render(scene, camera);
        raf = requestAnimationFrame(animate);
      }
      animate();

      return () => {
        renderer.dispose();
        plateGeo.dispose();
        plateMat.dispose();
        ringGeo.dispose();
        ringMat.dispose();
      };
    }

    let cleanup: (() => void) | undefined;
    init().then((fn) => { cleanup = fn; });
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      cleanup?.();
    };
  }, [visible, items, totals.kcal]);

  return (
    <div>
      <div ref={hostRef} className="lab-3d-stage" style={{ height: 250 }} />
      <div className="lab-demo-bar" style={{ gap: 6 }}>
        <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
          {PANTRY_FOODS.slice(0, 4).map((f) => (
            <button
              key={f.id}
              type="button"
              className="fl-btn"
              style={{ height: 26, fontSize: "0.72rem" }}
              onClick={() => setItems((prev) => [...prev.slice(-5), f.id])}
            >
              + {f.brand}
            </button>
          ))}
          <button
            type="button"
            className="fl-btn subtle"
            style={{ height: 26, fontSize: "0.72rem" }}
            onClick={() => setItems([])}
          >
            Clear
          </button>
        </div>
        <strong style={{ color: "var(--fl-good)", fontSize: "0.8rem" }}>
          {totals.kcal} kcal · {totals.p.toFixed(1)}g P
        </strong>
      </div>
    </div>
  );
}

/* ============================================================================
   #4 — 3D Camera Flythrough of Your Year (scrub through −10/−20/−30/−40 gates)
   ============================================================================ */
export function Demo04Flythrough({ points }: { points: WeightProgressPoint[] }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const visible = useVisible(hostRef);
  const [progress, setProgress] = useState(0.75);
  const progressRef = useRef(progress);
  progressRef.current = progress;

  useEffect(() => {
    if (!visible || !hostRef.current || points.length < 2) return;
    const container = hostRef.current;
    let disposed = false;
    let raf = 0;

    async function init() {
      const THREE = await import("three");
      if (disposed || !container) return;

      const w = container.clientWidth || 440;
      const h = 240;
      const scene = new THREE.Scene();
      scene.background = new THREE.Color("#050505");
      scene.fog = new THREE.Fog("#050505", 4, 20);

      const camera = new THREE.PerspectiveCamera(58, w / h, 0.1, 60);
      const renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(w, h);
      container.innerHTML = "";
      container.appendChild(renderer.domElement);

      const splinePts = points.map(
        (p, i) => new THREE.Vector3(Math.sin(i * 0.25) * 0.6, 2.2 + p.delta_kg * 0.06, -i * 0.9)
      );
      const curve = new THREE.CatmullRomCurve3(splinePts);
      const tubeGeo = new THREE.TubeGeometry(curve, 120, 0.05, 8, false);
      const tube = new THREE.Mesh(tubeGeo, new THREE.MeshBasicMaterial({ color: 0x4ade80 }));
      scene.add(tube);

      // Milestone neon gates at -10, -20, -30, -40 kg
      const gateGeo = new THREE.TorusGeometry(1.4, 0.035, 10, 40);
      const gateMat = new THREE.MeshBasicMaterial({ color: 0xf5f5f5 });
      for (const target of [-10, -20, -30, -40]) {
        const idx = points.findIndex((p) => p.delta_kg <= target);
        if (idx >= 0) {
          const t = idx / (points.length - 1);
          const pos = curve.getPointAt(t);
          const gate = new THREE.Mesh(gateGeo, gateMat);
          gate.position.copy(pos);
          scene.add(gate);
        }
      }

      const floor = new THREE.GridHelper(60, 40, 0x1d1d1d, 0x111111);
      floor.position.set(0, -1.5, -15);
      scene.add(floor);

      let smoothT = progressRef.current;
      function animate() {
        if (disposed) return;
        smoothT += (progressRef.current - smoothT) * 0.1;
        const t = Math.max(0.01, Math.min(0.96, smoothT));
        const pos = curve.getPointAt(t);
        const look = curve.getPointAt(Math.min(0.99, t + 0.03));
        camera.position.set(pos.x, pos.y + 0.55, pos.z + 1.8);
        camera.lookAt(look.x, look.y, look.z);
        renderer.render(scene, camera);
        raf = requestAnimationFrame(animate);
      }
      animate();

      return () => {
        renderer.dispose();
        tubeGeo.dispose();
        gateGeo.dispose();
        gateMat.dispose();
      };
    }

    let cleanup: (() => void) | undefined;
    init().then((fn) => { cleanup = fn; });
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      cleanup?.();
    };
  }, [visible, points]);

  const idx = Math.min(points.length - 1, Math.round(progress * (points.length - 1)));
  const pt = points[idx];

  return (
    <div>
      <div ref={hostRef} className="lab-3d-stage" style={{ height: 240 }} />
      <div className="lab-demo-bar">
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={progress}
          onChange={(e) => setProgress(Number(e.target.value))}
          style={{ flex: 1, accentColor: "#4ade80" }}
          aria-label="Flythrough timeline"
        />
        <span style={{ fontVariantNumeric: "tabular-nums" }}>
          {pt ? `${pt.date} · ${pt.delta_kg.toFixed(1)} kg` : ""}
        </span>
      </div>
    </div>
  );
}

/* ============================================================================
   #5 — 3D Macro Crystal / Energy Prism (morphs per day's kcal & protein)
   ============================================================================ */
export function Demo05MacroCrystal({ days }: { days: DailyFoodLog[] }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const visible = useVisible(hostRef);
  const sampleDays = days.slice(0, 5);
  const [idx, setIdx] = useState(1); // Default Thu Dec 31 or Wed Dec 30
  const active = sampleDays[idx] ?? sampleDays[0];

  useEffect(() => {
    if (!visible || !hostRef.current || !active) return;
    const container = hostRef.current;
    let disposed = false;
    let raf = 0;

    async function init() {
      const THREE = await import("three");
      if (disposed || !container) return;

      const w = container.clientWidth || 440;
      const h = 240;
      const scene = new THREE.Scene();
      scene.background = new THREE.Color("#060606");

      const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 30);
      camera.position.set(0, 0.6, 5.2);

      const renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(w, h);
      container.innerHTML = "";
      container.appendChild(renderer.domElement);

      const pRatio = Math.min(1, active.total_protein / 130);
      const kRatio = Math.max(0.45, Math.min(1.5, active.total_calories / 1800));

      const geo = new THREE.OctahedronGeometry(1.15, 1);
      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color().setHSL(0.39, 0.3 + pRatio * 0.55, 0.25 + pRatio * 0.28),
        roughness: 0.18,
        metalness: 0.72,
        flatShading: true,
      });
      const wireMat = new THREE.MeshBasicMaterial({
        color: 0x4ade80,
        wireframe: true,
        transparent: true,
        opacity: 0.25 + pRatio * 0.45,
      });

      const crystal = new THREE.Mesh(geo, mat);
      const cage = new THREE.Mesh(geo, wireMat);
      cage.scale.setScalar(1.04);
      const group = new THREE.Group();
      group.add(crystal, cage);
      group.scale.set(0.85 + pRatio * 0.3, kRatio, 0.85 + pRatio * 0.3);
      scene.add(group);

      const l1 = new THREE.PointLight(0x4ade80, 3.5, 14);
      l1.position.set(3, 3, 4);
      const l2 = new THREE.PointLight(0xffffff, 2.2, 14);
      l2.position.set(-4, -2, 3);
      scene.add(l1, l2, new THREE.AmbientLight(0xffffff, 0.35));

      function animate() {
        if (disposed) return;
        group.rotation.y += 0.009;
        group.rotation.x = Math.sin(Date.now() * 0.0008) * 0.25;
        renderer.render(scene, camera);
        raf = requestAnimationFrame(animate);
      }
      animate();

      return () => {
        renderer.dispose();
        geo.dispose();
        mat.dispose();
        wireMat.dispose();
      };
    }

    let cleanup: (() => void) | undefined;
    init().then((fn) => { cleanup = fn; });
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      cleanup?.();
    };
  }, [visible, active]);

  return (
    <div>
      <div ref={hostRef} className="lab-3d-stage" style={{ height: 240 }} />
      <div className="lab-demo-bar">
        <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
          {sampleDays.map((d, i) => (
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
        {active && (
          <span style={{ fontVariantNumeric: "tabular-nums" }}>
            {active.total_calories} kcal · {active.total_protein}g P
          </span>
        )}
      </div>
    </div>
  );
}
