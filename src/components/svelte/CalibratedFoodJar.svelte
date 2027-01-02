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

  const COLORS = ["#4ade80", "#60a5fa", "#fbbf24", "#c084fc", "#38bdf8"];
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

      ctx.fillStyle = "#040406";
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
        grad.addColorStop(0, "rgba(248, 113, 113, 0.34)");
        grad.addColorStop(1, "rgba(248, 113, 113, 0.08)");
      } else {
        grad.addColorStop(0, "rgba(251, 191, 36, 0.24)");
        grad.addColorStop(1, "rgba(251, 191, 36, 0.05)");
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(jarL, jarBot);
      for (let x = jarL; x <= jarR; x += 8) {
        const wy = liqY + Math.sin(x * 0.032 + t * 2.6) * 3.0;
        ctx.lineTo(x, wy);
      }
      ctx.lineTo(jarR, jarBot);
      ctx.closePath();
      ctx.fill();

      // Bright animated meniscus crest line
      ctx.strokeStyle = over ? "#f87171" : "#fbbf24";
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = jarL; x <= jarR; x += 8) {
        const wy = liqY + Math.sin(x * 0.032 + t * 2.6) * 3.0;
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
          ? "rgba(248, 113, 113, 0.85)"
          : major
            ? "rgba(255, 255, 255, 0.34)"
            : "rgba(255, 255, 255, 0.12)";
        ctx.lineWidth = isCap ? 1.6 : 1;
        if (isCap) ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.moveTo(jarL - (major || isCap ? 10 : 5), ty);
        ctx.lineTo(isCap ? jarR : jarL + (major ? 14 : 6), ty);
        ctx.stroke();
        ctx.setLineDash([]);

        if (major || isCap) {
          ctx.fillStyle = isCap ? "#f87171" : "rgba(255, 255, 255, 0.65)";
          ctx.font = "600 9px 'JetBrains Mono', monospace";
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
        ctx.fillStyle = "#0b0b0f";
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.strokeStyle = isHi ? "#ffffff" : b.col;
        ctx.lineWidth = isHi ? 2.4 : 1.5;
        ctx.strokeRect(b.x, b.y, b.w, b.h);

        // Left protein-density stripe inside every block!
        const pRatio = Math.min(1, (b.protein_g * 4) / Math.max(1, b.calories));
        ctx.fillStyle = b.col;
        ctx.fillRect(b.x + 1, b.y + b.h * (1 - pRatio), 4, b.h * pRatio - 1);

        ctx.fillStyle = b.col;
        const tFont = narrow ? "600 9.5px 'JetBrains Mono', monospace" : "600 10.5px 'JetBrains Mono', monospace";
        ctx.font = tFont;
        ctx.fillText(fitText(b.title.toUpperCase(), b.w - 20, tFont), b.x + 11, b.y + 18);

        ctx.fillStyle = "#f5f5f5";
        const kFont = narrow ? "700 11px 'Space Grotesk', sans-serif" : "700 12.5px 'Space Grotesk', sans-serif";
        ctx.font = kFont;
        ctx.fillText(fitText(b.kStr, b.w - 20, kFont), b.x + 11, b.y + b.h - 10);
      }

      // 4. BEVELED GLASS JAR OUTLINE + DROP-TO-REMOVE MOUTH ZONE
      ctx.strokeStyle = "rgba(255, 255, 255, 0.32)";
      ctx.lineWidth = 1.8;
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
        ctx.fillStyle = "#f87171";
        ctx.font = "700 10px 'JetBrains Mono', monospace";
        ctx.textAlign = "center";
        ctx.fillText("↑ RELEASE TO REMOVE MEAL", (jarL + jarR) * 0.5, 38);
        ctx.textAlign = "left";
      } else {
        ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
        ctx.font = "600 9px 'JetBrains Mono', monospace";
        ctx.textAlign = "center";
        ctx.fillText("DRAG BLOCKS · PULL ABOVE RIM TO REMOVE", (jarL + jarR) * 0.5, 38);
        ctx.textAlign = "left";
      }

      // 5. LIVE SLIDING CALORIE MEASURE POINTER ON RIGHT EDGE OF JAR!
      const py = Math.max(jarTop + 14, Math.min(jarBot - 14, liqY));
      ctx.fillStyle = over ? "#f87171" : "#fbbf24";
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

      ctx.fillStyle = "rgba(255, 255, 255, 0.04)";
      ctx.fillRect(pX, jarTop, pW, jarH);
      ctx.fillStyle = animFillProt >= PROTEIN_GOAL ? "#4ade80" : "rgba(74, 222, 128, 0.58)";
      ctx.fillRect(pX + 2, pY, pW - 4, jarBot - pY);
      ctx.strokeStyle = "rgba(74, 222, 128, 0.48)";
      ctx.lineWidth = 1.4;
      ctx.strokeRect(pX, jarTop, pW, jarH);

      // 150g protein floor tick on burette
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(pX - 4, goalY);
      ctx.lineTo(pX + pW + 4, goalY);
      ctx.stroke();

      ctx.fillStyle = "#4ade80";
      ctx.font = "700 9px 'JetBrains Mono', monospace";
      ctx.textAlign = "center";
      ctx.fillText(`${Math.round(animFillProt)}g`, pX + pW / 2, jarTop - 16);
      ctx.fillText("PROT", pX + pW / 2, jarTop - 6);
      ctx.textAlign = narrow ? "center" : "left";
      ctx.fillStyle = "#f5f5f5";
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
      <div class="f-kicker">CALIBRATED VOLUMETRIC JAR · AFRICA/CAIRO</div>
      <h1 class="f-heading">Foods &amp; Daily Macro Jar</h1>
    </div>
    <div class="f-top-links">
      <button class="f-btn accent" type="button" onclick={copyShare7d}>
        {copiedLink ? "✓ Copied /foods/latest" : "Share 7-Day Link"}
      </button>
      <a class="f-btn" href="/days/ingest">Log via Gemini ↗</a>
      <a class="f-btn" href="/foods/latest">Latest 7d ↗</a>
    </div>
  </header>

  <!-- Live Calibrated Telemetry Strip -->
  <section class="f-measure-strip">
    <div class={`fm-cell ${isOverCap ? "over" : ""}`}>
      <span class="fm-k">LIVE JAR MEASURE</span>
      <strong class="fm-v" style={`color: ${isOverCap ? "#f87171" : "#fbbf24"};`} dir="ltr">
        {totalKcal.toLocaleString()} / {CAP_KCAL.toLocaleString()} kcal
      </strong>
      <span class="fm-s">{isOverCap ? `+${Math.abs(remainingKcal)} over cap` : `${remainingKcal} kcal remaining`}</span>
    </div>
    <div class="fm-cell">
      <span class="fm-k">PROTEIN BURETTE</span>
      <strong class="fm-v" style="color: #4ade80;" dir="ltr">{totalProt}g / {PROTEIN_GOAL}g</strong>
      <span class="fm-s">{Math.round((totalProt / PROTEIN_GOAL) * 100)}% of daily floor</span>
    </div>
    <div class="fm-cell">
      <span class="fm-k">WATER &amp; WALK</span>
      <strong class="fm-v" style="color: #60a5fa;" dir="ltr">{currentDay?.water_liters || 3.5}L · {currentDay?.walk_minutes || 60}m</strong>
      <span class="fm-s">Zero liquid cal · 12:30–20:00 EET</span>
    </div>
  </section>

  <!-- Mobile View Switcher -->
  <div class="f-mob-tabs">
    <button class={`f-btn ${mobileView === "jar" ? "accent" : ""}`} type="button" onclick={() => (mobileView = "jar")}>
      ⚗ Calibrated Jar
    </button>
    <button class={`f-btn ${mobileView === "receipt" ? "accent" : ""}`} type="button" onclick={() => (mobileView = "receipt")}>
      🧾 Daily Receipt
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

  <!-- MAIN SPLIT: DARK THERMAL RECEIPT (LEFT) + CALIBRATED GLASS PHYSICS JAR (RIGHT) -->
  <div class={`f-grid view-${mobileView}`}>
    <section class="rc-col">
      <div class="receipt">
        <div class="rc-head">
          <div class="rc-title">DAILY NUTRITION RECEIPT</div>
          <div class="rc-sub">{currentDay?.date || "TODAY"} · AFRICA/CAIRO</div>
        </div>

        <div class="rc-items">
          {#if activeMeals.length === 0}
            <div style="padding:18px 0;text-align:center;font-size:12px;color:var(--muted);">Jar empty — drop a meal on the right!</div>
          {:else}
            {#each activeMeals as m}
              <div
                class={`rc-line ${highlightedId === m.uid ? "hi" : ""}`}
                onmouseenter={() => (highlightedId = m.uid)}
                onmouseleave={() => (highlightedId = null)}
              >
                <div>
                  <strong><span class="rc-time">{m.time}</span> {m.title} {#if m.simulated}<em class="sim-tag">SIM</em>{/if}</strong>
                  {#if m.note}<span class="rc-note">{m.note}</span>{/if}
                </div>
                <div class="rc-right" dir="ltr">
                  <strong style="color: #fbbf24;">{m.calories} kcal</strong>
                  <span style="color: #4ade80;">{m.protein_g}g P</span>
                  <button type="button" class="rc-x" title="Remove from jar" onclick={() => removeMeal(m.uid)}>×</button>
                </div>
              </div>
            {/each}
          {/if}
        </div>

        <div class="rc-totals">
          <span>TOTAL / CAP {CAP_KCAL}</span>
          <span dir="ltr">
            <b style={`color: ${isOverCap ? "#f87171" : "#fbbf24"};`}>{totalKcal.toLocaleString()} kcal</b> · <b style="color: #4ade80;">{totalProt}g P</b>
          </span>
        </div>
        <div class="barcode"></div>
        <div class="rc-foot">MDHT.ME/FOODS · LIVE /API/DAYS</div>
      </div>

      <div class="rc-btns">
        <button class="f-btn accent" type="button" onclick={downloadReceiptPng} style="flex:1">↓ Save Receipt PNG</button>
        <button class="f-btn" type="button" onclick={playMacroSynth}>▶ Play Synth</button>
      </div>
    </section>

    <section class="jar-col">
      <div class="jar-tools">
        <button class="f-btn accent" type="button" onclick={() => dropQuickMeal("2 Boiled Eggs", 150, 13)}>+2 Eggs (150)</button>
        <button class="f-btn" type="button" onclick={() => dropQuickMeal("150g Grilled Chicken", 245, 46)}>+Chicken (245)</button>
        <button class="f-btn" type="button" onclick={() => dropQuickMeal("Whey Scoop", 120, 24)}>+Whey (120)</button>
        <button class="f-btn" type="button" onclick={() => dropQuickMeal("Foul & Toast", 310, 16)}>+Foul (310)</button>
        <button class="f-btn" type="button" onclick={shakeJar}>⚡ Shake</button>
        <button class="f-btn" type="button" onclick={() => loadDay(activeDayIdx)}>↺ Reset</button>
      </div>

      <div class="jar-box">
        <canvas bind:this={canvasEl}></canvas>
      </div>
    </section>
  </div>

  <!-- 7-Day Calibrated Rhythm Bar Chart -->
  <section class="rhythm-box">
    <div class="rb-head">
      <span class="f-kicker">LATEST 7-DAY RHYTHM · KCAL VS 1,700 CAP</span>
      <div style="display:flex;gap:14px;font-family:var(--font-mono);font-size:0.74rem;">
        <a href="/this-week" style="color:#60a5fa;">This Week →</a>
        <a href="/days" style="color:#c084fc;">Full Archive →</a>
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
  .f-wrap { width: min(1040px, 92%); max-width: 100%; margin: 0 auto; padding: 36px 0 18px; display: flex; flex-direction: column; gap: 18px; }
  .f-top { display: flex; justify-content: space-between; align-items: flex-end; gap: 14px; flex-wrap: wrap; }
  .f-kicker { font-family: var(--font-mono); font-size: 0.7rem; letter-spacing: 0.12em; text-transform: uppercase; color: #fbbf24; }
  .f-heading { margin: 4px 0 0; font-size: clamp(1.5rem, 3vw, 2.05rem); font-weight: 700; letter-spacing: -0.02em; color: var(--ink); }
  .f-top-links { display: flex; gap: 8px; flex-wrap: wrap; }

  .f-btn {
    appearance: none; display: inline-flex; align-items: center; justify-content: center; gap: 6px;
    padding: 7px 12px; border-radius: 8px; border: 1px solid var(--line-strong);
    background: var(--surface); color: var(--ink); font-family: var(--font-mono);
    font-size: 0.74rem; font-weight: 500; text-decoration: none; cursor: pointer;
    transition: border-color 0.14s ease, background 0.14s ease, color 0.14s ease;
  }
  .f-btn:hover { border-color: rgba(255, 255, 255, 0.32); background: var(--surface-2); }
  .f-btn.accent {
    border-color: rgba(74, 222, 128, 0.42); background: rgba(74, 222, 128, 0.1); color: #4ade80;
  }
  .f-btn.accent:hover { background: #4ade80; color: #000000; }

  .f-measure-strip { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
  .fm-cell {
    background: var(--surface); border: 1px solid var(--line); border-radius: 12px; padding: 14px 16px;
    display: flex; flex-direction: column; gap: 4px;
  }
  .fm-cell.over { border-color: rgba(248, 113, 113, 0.5); background: rgba(248, 113, 113, 0.06); }
  .fm-k { font-family: var(--font-mono); font-size: 0.68rem; letter-spacing: 0.12em; color: var(--muted); }
  .fm-v { font-size: clamp(1.15rem, 2.2vw, 1.55rem); font-weight: 700; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; }
  .fm-s { font-family: var(--font-mono); font-size: 0.72rem; color: var(--muted); }

  .f-mob-tabs { display: none; gap: 8px; }
  .f-mob-tabs button { flex: 1; }

  .f-days {
    display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none; padding-bottom: 2px; padding-right: 28px;
    -webkit-mask-image: linear-gradient(to right, #000 92%, transparent 100%);
    mask-image: linear-gradient(to right, #000 92%, transparent 100%);
  }
  .f-days::-webkit-scrollbar { display: none; }
  .fd-pill {
    flex: 0 0 auto; background: var(--surface); border: 1px solid var(--line); border-radius: 8px; color: var(--muted);
    padding: 6px 11px; font-family: var(--font-mono); font-size: 0.72rem; cursor: pointer;
    transition: border-color 0.14s ease, color 0.14s ease, background 0.14s ease;
  }
  .fd-pill.on, .fd-pill:hover {
    background: rgba(251, 191, 36, 0.12); color: #fbbf24; border-color: rgba(251, 191, 36, 0.45);
  }

  .f-grid { display: grid; grid-template-columns: 380px 1fr; gap: 20px; align-items: start; }

  .rc-col { display: flex; flex-direction: column; gap: 10px; }
  .receipt {
    background: var(--surface); color: var(--ink); padding: 18px 18px 16px;
    border: 1px solid var(--line); border-radius: 12px;
  }
  .rc-head { text-align: center; border-bottom: 1px dashed var(--line-strong); padding-bottom: 10px; margin-bottom: 10px; }
  .rc-title { font-family: var(--font-mono); font-size: 0.84rem; font-weight: 700; letter-spacing: 0.12em; color: #4ade80; }
  .rc-sub { font-family: var(--font-mono); font-size: 0.7rem; letter-spacing: 0.12em; color: var(--muted); margin-top: 3px; }
  .rc-line {
    display: flex; justify-content: space-between; gap: 10px; padding: 8px 6px;
    border-bottom: 1px dashed rgba(255, 255, 255, 0.08); font-size: 0.82rem; transition: background .14s; border-radius: 6px;
  }
  .rc-line.hi { background: rgba(255, 255, 255, 0.05); }
  .rc-line strong { display: block; font-size: 0.84rem; font-weight: 600; color: var(--ink); }
  .rc-time { font-family: var(--font-mono); font-size: 0.74rem; color: #60a5fa; margin-right: 4px; }
  .rc-note { font-size: 0.74rem; color: var(--muted); }
  .sim-tag { font-style: normal; font-family: var(--font-mono); background: rgba(192, 132, 252, 0.18); color: #c084fc; border: 1px solid rgba(192, 132, 252, 0.4); font-size: 0.64rem; padding: 1px 4px; border-radius: 4px; margin-left: 4px; }
  .rc-right { display: flex; align-items: center; gap: 8px; text-align: right; white-space: nowrap; font-family: var(--font-mono); font-size: 0.76rem; }
  .rc-x { background: transparent; border: 1px solid var(--line-strong); border-radius: 4px; color: #f87171; width: 20px; height: 20px; cursor: pointer; font-weight: 700; line-height: 1; }
  .rc-x:hover { background: rgba(248, 113, 113, 0.16); }
  .rc-totals { margin-top: 10px; padding-top: 10px; border-top: 1px dashed var(--line-strong); display: flex; justify-content: space-between; font-family: var(--font-mono); font-size: 0.8rem; color: var(--muted); }
  .barcode { height: 20px; margin-top: 12px; opacity: 0.35; background: repeating-linear-gradient(90deg, #f5f5f5 0 2px, transparent 2px 5px, #f5f5f5 5px 6px, transparent 6px 9px, #f5f5f5 9px 12px, transparent 12px 15px); }
  .rc-foot { text-align: center; font-family: var(--font-mono); font-size: 0.66rem; letter-spacing: 0.16em; color: var(--muted); margin-top: 8px; }
  .rc-btns { display: flex; gap: 8px; }

  .jar-col { display: flex; flex-direction: column; gap: 10px; }
  .jar-tools { display: flex; gap: 6px; flex-wrap: wrap; }
  .jar-tools .f-btn { padding: 6px 10px; font-size: 0.72rem; }
  .jar-box { width: 100%; height: 500px; border: 1px solid var(--line-strong); border-radius: 12px; background: #040406; overflow: hidden; cursor: grab; }
  .jar-box:active { cursor: grabbing; }
  .jar-box canvas { width: 100%; height: 100%; display: block; }

  .rhythm-box { background: var(--surface); border: 1px solid var(--line); border-radius: 12px; padding: 16px 18px; }
  .rb-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 14px; }
  .rb-bars { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 8px; }
  .rb-col {
    background: #050507; border: 1px solid var(--line); border-radius: 8px; padding: 10px 6px; color: var(--ink);
    font-family: var(--font-mono); cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: 6px;
    transition: border-color 0.14s ease, background 0.14s ease;
  }
  .rb-col.on, .rb-col:hover { border-color: rgba(251, 191, 36, 0.5); background: rgba(251, 191, 36, 0.06); }
  .rb-val { font-size: 0.72rem; font-weight: 600; color: #fbbf24; }
  .rb-track { width: 20px; height: 84px; background: rgba(255, 255, 255, 0.06); border-radius: 4px; position: relative; display: flex; align-items: flex-end; overflow: hidden; }
  .rb-cap-line { position: absolute; left: 0; right: 0; bottom: 85%; border-top: 1px dashed #f87171; }
  .rb-fill { width: 100%; background: #fbbf24; transition: height .25s; }
  .rb-fill.over { background: #f87171; }
  .rb-dt { font-size: 0.68rem; color: var(--muted); }
  .rb-p { font-size: 0.68rem; color: #4ade80; }

  @media (max-width: 920px) {
    .f-wrap { padding: 20px 0 12px; }
    .f-measure-strip { grid-template-columns: 1fr; gap: 8px; }
    .f-mob-tabs { display: flex; }
    .f-grid { grid-template-columns: 1fr; }
    .f-grid.view-jar .rc-col { display: none; }
    .f-grid.view-receipt .jar-col { display: none; }
    .jar-box { height: 390px; }
    .rb-bars { gap: 5px; }
    .rb-col { padding: 8px 2px; }
    .rb-val, .rb-dt, .rb-p { font-size: 0.62rem; }
  }
</style>
