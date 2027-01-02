<script lang="ts">
  import { onMount } from "svelte";
  import type { DailyFoodLog, DailyMealItem } from "@/lib/daily-food-baseline";
  import { playTone, HIJAZ_SCALE } from "@/src/lib/sound";

  let {
    allDays = [],
    latest7Dates = [],
  }: {
    allDays: DailyFoodLog[];
    latest7Dates: string[];
  } = $props();

  const CAP_KCAL = 1700;
  const MAX_SCALE_KCAL = 2000;
  const PROTEIN_GOAL = 150;
  const MAX_SCALE_PROT = 180;

  const days = $derived(allDays.slice(0, 10));
  let activeDayIdx = $state(0);
  let mobileView = $state<"jar" | "receipt">("jar");
  let copiedLink = $state(false);
  let highlightedId = $state<string | null>(null);

  interface SimMeal {
    uid: string;
    time: string;
    title: string;
    calories: number;
    protein_g: number;
    note?: string;
    simulated?: boolean;
  }

  function mapDayToSim(d: DailyFoodLog | undefined): SimMeal[] {
    if (!d) return [];
    return (d.items || []).map((it: DailyMealItem, i: number) => ({
      uid: `${d.date}-${i}-${it.id || i}`,
      time: it.time || "—",
      title: it.title,
      calories: Math.round(it.calories || 0),
      protein_g: Math.round(it.protein_g || 0),
      note: it.note || "",
    }));
  }

  // Synchronously initialize from SSR data so 0ms first-paint shows real live meals & totals (never 0 kcal!)
  let activeMeals = $state<SimMeal[]>(mapDayToSim(allDays[0]));
  let currentDay = $derived(days[activeDayIdx] ?? days[0]);
  let totalKcal = $derived(Math.round(activeMeals.reduce((s, m) => s + (m.calories || 0), 0)));
  let totalProt = $derived(Math.round(activeMeals.reduce((s, m) => s + (m.protein_g || 0), 0)));
  let remainingKcal = $derived(CAP_KCAL - totalKcal);
  let isOverCap = $derived(totalKcal > CAP_KCAL);

  interface Block {
    uid: string;
    x: number;
    y: number;
    vx: number;
    vy: number;
    w: number;
    h: number;
    title: string;
    kStr: string;
    calories: number;
    protein_g: number;
    col: string;
  }

  const COLORS = ["#ffe066", "#5effa9", "#f8f2e4", "#ff9684", "#66e2f2"];
  let canvasEl: HTMLCanvasElement | undefined;
  let blocks: Block[] = [];
  let animFillKcal = 0;
  let animFillProt = 0;
  let drag: Block | null = null;
  let dragOff = { x: 0, y: 0 };
  let lastP = { x: 0, y: 0 };
  let W = 620;
  let H = 560;

  function cleanTitle(raw: string): string {
    return String(raw || "Meal").replace(/\s*\([^)]*\)/g, "").trim() || String(raw || "Meal");
  }

  function makeBlock(m: SimMeal, idx: number, dropFromMouth = false): Block {
    const narrow = W < 440;
    const jarL = narrow ? 46 : 62;
    const jarR = W - (narrow ? 72 : 106);
    const jarW = Math.max(160, jarR - jarL);
    const kStr = `${Math.round(m.calories)} kcal · ${Math.round(m.protein_g)}g P`;
    const bw = Math.min(jarW - 22, Math.max(narrow ? 132 : 172, 130 + m.calories * 0.14));
    // Height is strictly proportional to exact calories!
    const bh = Math.max(narrow ? 42 : 46, Math.min(narrow ? 78 : 94, 34 + (m.calories / 700) * 56));
    const startY = dropFromMouth
      ? 62
      : Math.min(H - bh - 44, 110 + (idx % 4) * (bh + 8));

    return {
      uid: m.uid,
      x: jarL + 10 + Math.random() * Math.max(8, jarW - bw - 20),
      y: startY,
      vx: (Math.random() - 0.5) * 2.4,
      vy: dropFromMouth ? 3.5 : 0.8,
      w: bw,
      h: bh,
      title: cleanTitle(m.title),
      kStr,
      calories: m.calories,
      protein_g: m.protein_g,
      col: COLORS[idx % COLORS.length],
    };
  }

  function loadDay(idx: number) {
    activeDayIdx = idx;
    const d = days[idx];
    if (!d) return;
    const mapped = mapDayToSim(d);
    activeMeals = mapped;
    blocks = mapped.map((m, i) => makeBlock(m, i, false));
  }

  function dropQuickMeal(title: string, calories: number, protein_g: number) {
    const uid = `sim-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const nowTime = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Africa/Cairo",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(new Date());
    const item: SimMeal = { uid, time: nowTime, title, calories, protein_g, simulated: true };
    activeMeals = [...activeMeals, item];
    blocks.push(makeBlock(item, blocks.length, true));
    playTone(340 + Math.min(280, calories * 0.7), 0.16, "triangle", 0.045);
  }

  function removeMeal(uid: string) {
    activeMeals = activeMeals.filter((m) => m.uid !== uid);
    blocks = blocks.filter((b) => b.uid !== uid);
    playTone(210, 0.14, "sine", 0.04);
  }

  function shakeJar() {
    blocks.forEach((b) => {
      b.vy = -10 - Math.random() * 7;
      b.vx = (Math.random() - 0.5) * 14;
    });
    playTone(240, 0.2, "sawtooth", 0.04);
  }

  function playMacroSynth() {
    activeMeals.forEach((m, i) => {
      setTimeout(() => {
        highlightedId = m.uid;
        const note = HIJAZ_SCALE[Math.min(HIJAZ_SCALE.length - 1, Math.floor(m.calories / 130))];
        playTone(note, 0.3, "triangle", 0.055);
        if (i === activeMeals.length - 1) setTimeout(() => (highlightedId = null), 420);
      }, i * 240);
    });
  }

  function copyShare7d() {
    if (typeof navigator === "undefined" || !navigator.clipboard) return;
    navigator.clipboard.writeText(`${window.location.origin}/foods/latest`).then(() => {
      copiedLink = true;
      setTimeout(() => (copiedLink = false), 1800);
    });
  }

  function downloadReceiptPng() {
    const c = document.createElement("canvas");
    c.width = 760;
    c.height = Math.max(760, 320 + activeMeals.length * 52);
    const g = c.getContext("2d");
    if (!g) return;
    g.fillStyle = "#f8f2e4";
    g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = "#be2116";
    g.font = "bold 34px Georgia, serif";
    g.fillText("CAIRO KITCHEN · AL-MAIDAH", 42, 74);
    g.fillStyle = "#16120e";
    g.font = "bold 17px monospace";
    g.fillText(`DATE: ${currentDay?.date || "TODAY"} · MDHT.ME/FOODS`, 42, 114);
    g.fillRect(42, 134, 676, 3);
    let y = 182;
    activeMeals.forEach((m) => {
      g.fillStyle = "#16120e";
      g.font = "bold 17px monospace";
      g.fillText(`${m.time}  ${m.title.slice(0, 32)}`, 42, y);
      g.textAlign = "right";
      g.fillText(`${m.calories} kcal · ${m.protein_g}g P`, 718, y);
      g.textAlign = "left";
      y += 48;
    });
    g.fillRect(42, y, 676, 3);
    g.font = "bold 24px monospace";
    g.fillText(`TOTAL: ${totalKcal.toLocaleString()} / ${CAP_KCAL} KCAL · ${totalProt}G PROTEIN`, 42, y + 48);
    const a = document.createElement("a");
    a.download = `mdht-foods-${currentDay?.date || "today"}.png`;
    a.href = c.toDataURL("image/png");
    a.click();
  }

  // 7-Day Rhythm Summary Data
  const rhythmDays = $derived(
    latest7Dates.map((iso) => {
      const found = allDays.find((d) => d.date === iso);
      return {
        date: iso,
        short: iso.slice(5),
        kcal: Math.round(found?.total_calories || 0),
        prot: Math.round(found?.total_protein || 0),
      };
    })
  );

  onMount(() => {
    const cv = canvasEl;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const r = cv.parentElement?.getBoundingClientRect();
      if (!r) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.max(280, r.width);
      H = Math.max(360, r.height);
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const ro = new ResizeObserver(resize);
    if (cv.parentElement) ro.observe(cv.parentElement);
    resize();

    // Seed blocks & fill immediately at full target values after real canvas W/H is known!
    animFillKcal = totalKcal;
    animFillProt = totalProt;
    blocks = activeMeals.map((m, i) => makeBlock(m, i, false));

    const fitText = (str: string, maxW: number, font: string) => {
      ctx.font = font;
      if (ctx.measureText(str).width <= maxW) return str;
      let s = str;
      while (s.length > 3 && ctx.measureText(s + "…").width > maxW) s = s.slice(0, -1);
      return s + "…";
    };

    let alive = true;
    let raf = 0;

    const render = (now: number) => {
      if (!alive) return;
      const t = now * 0.001;
      const narrow = W < 440;
      const jarL = narrow ? 46 : 62;
      const jarR = W - (narrow ? 72 : 106);
      const jarTop = 64;
      const jarBot = H - 22;
      const jarH = jarBot - jarTop;
      const kcalToY = (k: number) => jarBot - Math.max(0, Math.min(1, k / MAX_SCALE_KCAL)) * jarH;

      animFillKcal += (totalKcal - animFillKcal) * 0.10;
      animFillProt += (totalProt - animFillProt) * 0.10;

      ctx.fillStyle = "#110606";
      ctx.fillRect(0, 0, W, H);

      // 1. LIVE CALIBRATED CALORIE LIQUID COLUMN INSIDE GLASS JAR!
      const liqY = kcalToY(animFillKcal);
      const over = animFillKcal > CAP_KCAL;
      ctx.save();
      ctx.beginPath();
      ctx.rect(jarL + 2, jarTop, jarR - jarL - 4, jarH);
      ctx.clip();

      const grad = ctx.createLinearGradient(0, liqY, 0, jarBot);
      if (over) {
        grad.addColorStop(0, "rgba(255, 94, 87, 0.44)");
        grad.addColorStop(1, "rgba(180, 28, 22, 0.22)");
      } else {
        grad.addColorStop(0, "rgba(255, 224, 102, 0.34)");
        grad.addColorStop(1, "rgba(184, 128, 22, 0.12)");
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(jarL, jarBot);
      for (let x = jarL; x <= jarR; x += 8) {
        const wy = liqY + Math.sin(x * 0.032 + t * 2.6) * 3.2;
        ctx.lineTo(x, wy);
      }
      ctx.lineTo(jarR, jarBot);
      ctx.closePath();
      ctx.fill();

      // Bright animated meniscus crest line
      ctx.strokeStyle = over ? "#ff5e57" : "#ffe066";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let x = jarL; x <= jarR; x += 8) {
        const wy = liqY + Math.sin(x * 0.032 + t * 2.6) * 3.2;
        if (x === jarL) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
      ctx.restore();

      // 2. SCIENTIFIC GRADUATED RULER TICKS (0 -> 2,000 KCAL every 100 kcal + 1,700 CAP!)
      for (let k = 200; k <= 1900; k += 100) {
        const ty = kcalToY(k);
        const major = k % 500 === 0;
        const isCap = k === CAP_KCAL;
        ctx.strokeStyle = isCap
          ? "rgba(255, 94, 87, 0.85)"
          : major
            ? "rgba(255, 224, 102, 0.45)"
            : "rgba(255, 224, 102, 0.16)";
        ctx.lineWidth = isCap ? 1.8 : 1;
        if (isCap) ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.moveTo(jarL - (major || isCap ? 10 : 5), ty);
        ctx.lineTo(isCap ? jarR : jarL + (major ? 14 : 6), ty);
        ctx.stroke();
        ctx.setLineDash([]);

        if (major || isCap) {
          ctx.fillStyle = isCap ? "#ff8078" : "rgba(255, 224, 102, 0.72)";
          ctx.font = "700 9px 'JetBrains Mono', monospace";
          ctx.textAlign = "right";
          ctx.fillText(isCap ? "1700" : String(k), jarL - 12, ty + 3);
        }
      }
      ctx.textAlign = "left";

      // 3. PHYSICS STEP FOR PROPORTIONAL MEAL BLOCKS (DRAG ABOVE MOUTH TO REMOVE!)
      const minX = jarL + 6;
      const maxX = jarR - 6;
      const floorY = jarBot - 6;
      const topCeil = jarTop + 4;

      for (let i = 0; i < blocks.length; i++) {
        const b = blocks[i];
        if (b !== drag) {
          b.vy += 0.42;
          b.x += b.vx;
          b.y += b.vy;
          b.vx *= 0.988;
          if (b.x < minX) { b.x = minX; b.vx = Math.abs(b.vx) * 0.55; }
          if (b.x + b.w > maxX) { b.x = maxX - b.w; b.vx = -Math.abs(b.vx) * 0.55; }
          if (b.y < topCeil) { b.y = topCeil; b.vy = Math.abs(b.vy) * 0.25; }
          if (b.y + b.h > floorY) { b.y = floorY - b.h; b.vy = -Math.abs(b.vy) * 0.38; b.vx *= 0.85; }
        }
        for (let j = i + 1; j < blocks.length; j++) {
          const o = blocks[j];
          const ox = Math.min(b.x + b.w, o.x + o.w) - Math.max(b.x, o.x);
          const oy = Math.min(b.y + b.h, o.y + o.h) - Math.max(b.y, o.y);
          if (ox > 0 && oy > 0) {
            if (oy < ox) {
              const d = b.y < o.y ? -1 : 1;
              if (b !== drag) { b.y += d * oy * 0.5; b.vy *= -0.25; }
              if (o !== drag) { o.y -= d * oy * 0.5; o.vy *= -0.25; }
            } else {
              const d = b.x < o.x ? -1 : 1;
              if (b !== drag) { b.x += d * ox * 0.5; b.vx *= -0.3; }
              if (o !== drag) { o.x -= d * ox * 0.5; o.vx *= -0.3; }
            }
          }
        }

        const isHi = highlightedId === b.uid;
        ctx.fillStyle = b.col;
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.strokeStyle = isHi ? "#ffffff" : "#110606";
        ctx.lineWidth = isHi ? 3.5 : 2.2;
        ctx.strokeRect(b.x, b.y, b.w, b.h);

        // Left protein-density stripe inside every block!
        const pRatio = Math.min(1, (b.protein_g * 4) / Math.max(1, b.calories));
        ctx.fillStyle = "#0e8a5c";
        ctx.fillRect(b.x + 2, b.y + b.h * (1 - pRatio), 5, b.h * pRatio - 2);

        ctx.fillStyle = "#110606";
        const tFont = narrow ? "700 9.5px 'JetBrains Mono', monospace" : "700 10.5px 'JetBrains Mono', monospace";
        ctx.font = tFont;
        ctx.fillText(fitText(b.title.toUpperCase(), b.w - 22, tFont), b.x + 12, b.y + 18);

        const kFont = narrow ? "900 11px 'Inter', sans-serif" : "900 13px 'Inter', sans-serif";
        ctx.font = kFont;
        ctx.fillText(fitText(b.kStr, b.w - 22, kFont), b.x + 12, b.y + b.h - 10);
      }

      // 4. BEVELED APOTHECARY GLASS JAR OUTLINE + DROP-TO-REMOVE MOUTH ZONE
      ctx.strokeStyle = "rgba(255, 224, 102, 0.62)";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(jarL + (jarR - jarL) * 0.24, 20);
      ctx.lineTo(jarR - (jarR - jarL) * 0.24, 20);
      ctx.moveTo(jarL + (jarR - jarL) * 0.26, 20);
      ctx.lineTo(jarL + (jarR - jarL) * 0.26, 44);
      ctx.quadraticCurveTo(jarL, 50, jarL, jarTop + 12);
      ctx.lineTo(jarL, jarBot - 12);
      ctx.quadraticCurveTo(jarL, jarBot, jarL + 14, jarBot);
      ctx.lineTo(jarR - 14, jarBot);
      ctx.quadraticCurveTo(jarR, jarBot, jarR, jarBot - 12);
      ctx.lineTo(jarR, jarTop + 12);
      ctx.quadraticCurveTo(jarR, 50, jarR - (jarR - jarL) * 0.26, 44);
      ctx.lineTo(jarR - (jarR - jarL) * 0.26, 20);
      ctx.stroke();

      // Drag-out-to-remove hint when dragging near mouth
      if (drag && drag.y < jarTop + 16) {
        ctx.fillStyle = "rgba(255, 94, 87, 0.9)";
        ctx.font = "700 10px 'JetBrains Mono', monospace";
        ctx.textAlign = "center";
        ctx.fillText("↑ RELEASE TO REMOVE MEAL", (jarL + jarR) * 0.5, 38);
        ctx.textAlign = "left";
      } else {
        ctx.fillStyle = "rgba(255, 224, 102, 0.6)";
        ctx.font = "700 9px 'JetBrains Mono', monospace";
        ctx.textAlign = "center";
        ctx.fillText("DRAG BLOCKS · PULL ABOVE RIM TO REMOVE", (jarL + jarR) * 0.5, 38);
        ctx.textAlign = "left";
      }

      // 5. LIVE SLIDING CALORIE MEASURE POINTER ON RIGHT EDGE OF JAR!
      const py = Math.max(jarTop + 14, Math.min(jarBot - 14, liqY));
      ctx.fillStyle = over ? "#ff5e57" : "#ffe066";
      ctx.beginPath();
      ctx.moveTo(jarR + 3, py);
      ctx.lineTo(jarR + 11, py - 5);
      ctx.lineTo(jarR + 11, py + 5);
      ctx.closePath();
      ctx.fill();

      // 6. PARALLEL CALIBRATED EMERALD PROTEIN BURETTE TUBE (0g -> 180g) ON FAR RIGHT!
      const pX = jarR + (narrow ? 18 : 26);
      const pW = narrow ? 18 : 24;
      const protToY = (g: number) => jarBot - Math.max(0, Math.min(1, g / MAX_SCALE_PROT)) * jarH;
      const pY = protToY(animFillProt);
      const goalY = protToY(PROTEIN_GOAL);

      ctx.fillStyle = "rgba(255, 255, 255, 0.05)";
      ctx.fillRect(pX, jarTop, pW, jarH);
      ctx.fillStyle = animFillProt >= PROTEIN_GOAL ? "#5effa9" : "rgba(94, 255, 169, 0.62)";
      ctx.fillRect(pX + 2, pY, pW - 4, jarBot - pY);
      ctx.strokeStyle = "rgba(94, 255, 169, 0.55)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(pX, jarTop, pW, jarH);

      // 150g protein floor tick on burette
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(pX - 4, goalY);
      ctx.lineTo(pX + pW + 4, goalY);
      ctx.stroke();

      ctx.fillStyle = "#5effa9";
      ctx.font = "700 9px 'JetBrains Mono', monospace";
      ctx.textAlign = "center";
      ctx.fillText(`${Math.round(animFillProt)}g`, pX + pW / 2, jarTop - 16);
      ctx.fillText("PROT", pX + pW / 2, jarTop - 6);
      // Always label 150g protein floor clearly on BOTH desktop and mobile!
      ctx.textAlign = narrow ? "center" : "left";
      ctx.fillStyle = "#ffffff";
      ctx.font = "700 8.5px 'JetBrains Mono', monospace";
      ctx.fillText("150g", narrow ? pX + pW / 2 : pX + pW + 6, narrow ? goalY - 5 : goalY + 3);
      ctx.textAlign = "left";

      raf = requestAnimationFrame(render);
    };
    // Paint frame 1 synchronously immediately on mount!
    render(performance.now());

    const onDown = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      const px = e.clientX - r.left;
      const py = e.clientY - r.top;
      for (let i = blocks.length - 1; i >= 0; i--) {
        const b = blocks[i];
        if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) {
          drag = b;
          highlightedId = b.uid;
          dragOff = { x: px - b.x, y: py - b.y };
          lastP = { x: px, y: py };
          break;
        }
      }
    };
    const onMove = (e: PointerEvent) => {
      if (!drag) return;
      const r = cv.getBoundingClientRect();
      const px = e.clientX - r.left;
      const py = e.clientY - r.top;
      drag.vx = (px - lastP.x) * 0.65;
      drag.vy = (py - lastP.y) * 0.65;
      drag.x = px - dragOff.x;
      drag.y = py - dragOff.y;
      lastP = { x: px, y: py };
    };
    const onUp = () => {
      if (drag && drag.y < 52) {
        removeMeal(drag.uid);
      }
      drag = null;
      highlightedId = null;
    };

    cv.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      cv.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  });
</script>

<div class="f-wrap">
  <header class="f-top">
    <div>
      <div class="k-kicker">CAIRO LIVE NUTRITION · CALIBRATED VOLUMETRIC JAR</div>
      <div class="k-ar f-ar" lang="ar"><bdi dir="rtl">المَائِدَة — قِيَاسُ السُّعُرَاتِ وَالبُرُوتِين</bdi></div>
    </div>
    <div class="f-top-links">
      <button class="k-btn solid" type="button" onclick={copyShare7d}>
        {copiedLink ? "✓ Copied /foods/latest" : "Share 7-Day Link"}
      </button>
      <a class="k-btn" href="/days/ingest">Log via Gemini ↗</a>
      <a class="k-btn" href="/foods/latest">Latest 7d ↗</a>
    </div>
  </header>

  <!-- Live Calibrated Telemetry Strip -->
  <section class="f-measure-strip">
    <div class={`fm-cell ${isOverCap ? "over" : ""}`}>
      <span class="fm-k">LIVE JAR MEASURE</span>
      <strong class="fm-v" dir="ltr">{totalKcal.toLocaleString()} / {CAP_KCAL.toLocaleString()} kcal</strong>
      <span class="fm-s">{isOverCap ? `+${Math.abs(remainingKcal)} OVER CAP` : `${remainingKcal} kcal remaining`}</span>
    </div>
    <div class="fm-cell">
      <span class="fm-k">PROTEIN BURETTE</span>
      <strong class="fm-v" style="color:var(--good)" dir="ltr">{totalProt}g / {PROTEIN_GOAL}g</strong>
      <span class="fm-s">{Math.round((totalProt / PROTEIN_GOAL) * 100)}% of daily floor</span>
    </div>
    <div class="fm-cell">
      <span class="fm-k">WATER &amp; WALK</span>
      <strong class="fm-v" dir="ltr">{currentDay?.water_liters || 3.5}L · {currentDay?.walk_minutes || 60}m</strong>
      <span class="fm-s">Zero liquid cal · 12:30–20:00 EET</span>
    </div>
  </section>

  <!-- Mobile View Switcher -->
  <div class="f-mob-tabs">
    <button class={`k-btn ${mobileView === "jar" ? "solid" : ""}`} type="button" onclick={() => (mobileView = "jar")}>
      ⚗ Calibrated Jar
    </button>
    <button class={`k-btn ${mobileView === "receipt" ? "solid" : ""}`} type="button" onclick={() => (mobileView = "receipt")}>
      🧾 Cairo Receipt
    </button>
  </div>

  <!-- Day Selector Pills -->
  <div class="f-days">
    {#each days as d, i}
      <button
        type="button"
        class={`fd-pill ${i === activeDayIdx ? "on" : ""}`}
        onclick={() => loadDay(i)}
      >
        {d.date} · {Math.round(d.total_calories || 0).toLocaleString()} kcal
      </button>
    {/each}
  </div>

  <!-- MAIN SPLIT: THERMAL RECEIPT (LEFT) + CALIBRATED GLASS PHYSICS JAR (RIGHT) -->
  <div class={`f-grid view-${mobileView}`}>
    <section class="rc-col">
      <div class="receipt">
        <div class="rc-head">
          <div class="rc-ar" lang="ar"><bdi dir="rtl">مَطْبَخُ القَاهِرَةِ — المَائِدَة</bdi></div>
          <div class="rc-sub">{currentDay?.date || "TODAY"} · AFRICA/CAIRO</div>
        </div>

        <div class="rc-items">
          {#if activeMeals.length === 0}
            <div style="padding:18px 0;text-align:center;font-size:12px;opacity:0.65">Jar empty — drop a meal on the right!</div>
          {:else}
            {#each activeMeals as m}
              <div
                class={`rc-line ${highlightedId === m.uid ? "hi" : ""}`}
                onmouseenter={() => (highlightedId = m.uid)}
                onmouseleave={() => (highlightedId = null)}
              >
                <div>
                  <strong>{m.time} · {m.title} {#if m.simulated}<em class="sim-tag">SIM</em>{/if}</strong>
                  {#if m.note}<span class="rc-note">{m.note}</span>{/if}
                </div>
                <div class="rc-right" dir="ltr">
                  <strong>{m.calories} kcal</strong>
                  <span>{m.protein_g}g P</span>
                  <button type="button" class="rc-x" title="Remove from jar" onclick={() => removeMeal(m.uid)}>×</button>
                </div>
              </div>
            {/each}
          {/if}
        </div>

        <div class="rc-totals">
          <span>TOTAL / CAP {CAP_KCAL}</span>
          <span dir="ltr">{totalKcal.toLocaleString()} KCAL · {totalProt}G P</span>
        </div>
        <div class="barcode"></div>
        <div class="rc-foot">MDHT.ME/FOODS · LIVE /API/DAYS</div>
      </div>

      <div class="rc-btns">
        <button class="k-btn solid" type="button" onclick={downloadReceiptPng} style="flex:1">↓ Save PNG</button>
        <button class="k-btn" type="button" onclick={playMacroSynth}>▶ Play Synth</button>
      </div>
    </section>

    <section class="jar-col">
      <div class="jar-tools">
        <button class="k-btn solid" type="button" onclick={() => dropQuickMeal("2 Boiled Eggs", 150, 13)}>+2 Eggs (150)</button>
        <button class="k-btn" type="button" onclick={() => dropQuickMeal("150g Grilled Chicken", 245, 46)}>+Chicken (245)</button>
        <button class="k-btn" type="button" onclick={() => dropQuickMeal("Whey Scoop", 120, 24)}>+Whey (120)</button>
        <button class="k-btn" type="button" onclick={() => dropQuickMeal("Foul & Toast", 310, 16)}>+Foul (310)</button>
        <button class="k-btn" type="button" onclick={shakeJar}>⚡ Shake</button>
        <button class="k-btn" type="button" onclick={() => loadDay(activeDayIdx)}>↺ Reset</button>
      </div>

      <div class="jar-box">
        <canvas bind:this={canvasEl}></canvas>
      </div>
    </section>
  </div>

  <!-- 7-Day Calibrated Rhythm Bar Chart -->
  <section class="rhythm-box">
    <div class="rb-head">
      <span class="k-kicker">LATEST 7-DAY RHYTHM · KCAL VS 1,700 CAP</span>
      <div style="display:flex;gap:12px;font-size:10px;font-weight:700">
        <a href="/this-week" style="color:var(--accent);text-decoration:none">This Week →</a>
        <a href="/days" style="color:var(--ink);text-decoration:none">Full Archive →</a>
      </div>
    </div>
    <div class="rb-bars">
      {#each rhythmDays as r}
        {@const pct = Math.min(100, Math.round((r.kcal / 2000) * 100))}
        {@const matchIdx = days.findIndex((d) => d.date === r.date)}
        <button
          type="button"
          class={`rb-col ${matchIdx === activeDayIdx ? "on" : ""}`}
          onclick={() => { if (matchIdx >= 0) loadDay(matchIdx); }}
        >
          <span class="rb-val">{r.kcal ? r.kcal : "—"}</span>
          <div class="rb-track">
            <div class="rb-cap-line"></div>
            <div class={`rb-fill ${r.kcal > CAP_KCAL ? "over" : ""}`} style={`height:${pct}%`}></div>
          </div>
          <span class="rb-dt">{r.short}</span>
          <span class="rb-p">{r.prot ? `${r.prot}g` : ""}</span>
        </button>
      {/each}
    </div>
  </section>
</div>

<style>
  .f-wrap { max-width: 1340px; margin: 0 auto; padding: 24px 28px 24px; display: flex; flex-direction: column; gap: 18px; }
  .f-top { display: flex; justify-content: space-between; align-items: flex-end; gap: 14px; flex-wrap: wrap; }
  .f-ar { font-size: clamp(24px, 3.4vw, 42px); color: var(--accent); font-weight: 700; margin-top: 6px; }
  .f-top-links { display: flex; gap: 8px; flex-wrap: wrap; }

  .f-measure-strip { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
  .fm-cell {
    background: var(--surface); border: 2px solid var(--line-strong); padding: 14px 16px;
    display: flex; flex-direction: column; gap: 3px;
  }
  .fm-cell.over { border-color: #ff5e57; background: rgba(70, 8, 8, 0.9); }
  .fm-k { font-size: 9.5px; font-weight: 700; letter-spacing: 0.16em; color: var(--muted); }
  .fm-v { font-family: 'Inter', sans-serif; font-weight: 900; font-size: clamp(20px, 2.6vw, 32px); letter-spacing: -0.03em; color: var(--accent); font-variant-numeric: tabular-nums; }
  .fm-s { font-size: 10px; color: var(--ink); letter-spacing: 0.08em; }

  .f-mob-tabs { display: none; gap: 8px; }
  .f-mob-tabs button { flex: 1; }

  .f-days {
    display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none; padding-bottom: 2px; padding-right: 28px;
    -webkit-mask-image: linear-gradient(to right, #000 92%, transparent 100%);
    mask-image: linear-gradient(to right, #000 92%, transparent 100%);
  }
  .f-days::-webkit-scrollbar { display: none; }
  .fd-pill {
    flex: 0 0 auto; background: rgba(0,0,0,0.28); border: 1.5px solid var(--line); color: var(--ink);
    padding: 6px 11px; font: inherit; font-size: 10px; font-weight: 700; cursor: pointer;
  }
  .fd-pill.on, .fd-pill:hover { background: var(--accent); color: var(--accent-ink); border-color: var(--accent); }

  .f-grid { display: grid; grid-template-columns: 420px 1fr; gap: 26px; align-items: start; }

  .rc-col { display: flex; flex-direction: column; gap: 12px; }
  .receipt {
    background: #f8f2e4; color: #16120e; padding: 22px 20px 28px;
    box-shadow: 0 20px 44px rgba(0,0,0,0.38);
    clip-path: polygon(0 0, 100% 0, 100% calc(100% - 9px), 96% 100%, 92% calc(100% - 9px), 88% 100%, 84% calc(100% - 9px), 80% 100%, 76% calc(100% - 9px), 72% 100%, 68% calc(100% - 9px), 64% 100%, 60% calc(100% - 9px), 56% 100%, 52% calc(100% - 9px), 48% 100%, 44% calc(100% - 9px), 40% 100%, 36% calc(100% - 9px), 32% 100%, 28% calc(100% - 9px), 24% 100%, 20% calc(100% - 9px), 16% 100%, 12% calc(100% - 9px), 8% 100%, 4% calc(100% - 9px), 0 100%);
  }
  .rc-head { text-align: center; border-bottom: 2px dashed #16120e; padding-bottom: 10px; margin-bottom: 10px; }
  .rc-ar { font-family: 'Amiri', serif; font-size: 26px; font-weight: 700; color: #be2116; }
  .rc-sub { font-size: 9.5px; letter-spacing: 0.16em; margin-top: 2px; }
  .rc-line {
    display: flex; justify-content: space-between; gap: 10px; padding: 8px 4px;
    border-bottom: 1px dotted rgba(22,18,14,0.28); font-size: 11px; transition: background .15s;
  }
  .rc-line.hi { background: rgba(190, 33, 22, 0.12); }
  .rc-line strong { display: block; font-size: 11.5px; }
  .rc-note { font-size: 10px; opacity: 0.72; }
  .sim-tag { font-style: normal; background: #be2116; color: #fff; font-size: 8.5px; padding: 1px 4px; margin-left: 4px; }
  .rc-right { display: flex; align-items: center; gap: 8px; text-align: right; white-space: nowrap; }
  .rc-x { background: none; border: 1px solid rgba(22,18,14,0.3); color: #be2116; width: 20px; height: 20px; cursor: pointer; font-weight: 700; line-height: 1; }
  .rc-totals { margin-top: 10px; padding-top: 10px; border-top: 2px dashed #16120e; display: flex; justify-content: space-between; font-size: 13.5px; font-weight: 700; }
  .barcode { height: 28px; margin-top: 12px; background: repeating-linear-gradient(90deg, #16120e 0 3px, transparent 3px 5px, #16120e 5px 6px, transparent 6px 9px, #16120e 9px 13px, transparent 13px 16px); }
  .rc-foot { text-align: center; font-size: 9px; letter-spacing: 0.2em; margin-top: 6px; }
  .rc-btns { display: flex; gap: 8px; }

  .jar-col { display: flex; flex-direction: column; gap: 10px; }
  .jar-tools { display: flex; gap: 6px; flex-wrap: wrap; }
  .jar-tools .k-btn { padding: 7px 10px; font-size: 9.5px; }
  .jar-box { width: 100%; height: 540px; border: 3px solid var(--accent); background: #110606; overflow: hidden; cursor: grab; }
  .jar-box:active { cursor: grabbing; }
  .jar-box canvas { width: 100%; height: 100%; display: block; }

  .rhythm-box { background: var(--surface); border: 2px solid var(--line-strong); padding: 18px 20px; }
  .rb-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 14px; }
  .rb-bars { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 10px; }
  .rb-col {
    background: none; border: 1.5px solid var(--line); padding: 10px 6px; color: var(--ink);
    font: inherit; cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: 6px;
  }
  .rb-col.on, .rb-col:hover { border-color: var(--accent); background: rgba(255,224,102,0.10); }
  .rb-val { font-size: 10px; font-weight: 700; color: var(--accent); }
  .rb-track { width: 22px; height: 90px; background: rgba(255,255,255,0.08); position: relative; display: flex; align-items: flex-end; }
  .rb-cap-line { position: absolute; left: -4px; right: -4px; bottom: 85%; border-top: 1.5px dashed #ff8078; }
  .rb-fill { width: 100%; background: var(--accent); transition: height .3s; }
  .rb-fill.over { background: #ff5e57; }
  .rb-dt { font-size: 9.5px; font-weight: 700; }
  .rb-p { font-size: 9px; color: var(--good); }

  @media (max-width: 960px) {
    .f-wrap { padding: 16px 14px 16px; }
    .f-measure-strip { grid-template-columns: 1fr; gap: 8px; }
    .f-mob-tabs { display: flex; }
    .f-grid { grid-template-columns: 1fr; }
    .f-grid.view-jar .rc-col { display: none; }
    .f-grid.view-receipt .jar-col { display: none; }
    .jar-box { height: 390px; }
    .rb-bars { gap: 5px; }
    .rb-col { padding: 8px 2px; }
    .rb-val, .rb-dt { font-size: 8.5px; }
  }
</style>
