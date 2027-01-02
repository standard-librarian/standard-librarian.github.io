<script lang="ts">
  import { onMount } from "svelte";

  type Algo = "token" | "fixed" | "sliding";

  interface Packet {
    x: number;
    y: number;
    vx: number;
    ok: boolean;
    born: number;
  }

  let algo = $state<Algo>("token");
  let refillRate = $state(4);
  let capacity = $state(12);
  let accepted = $state(5);
  let dropped = $state(0);
  let tokensNow = $state(10);

  let canvasEl: HTMLCanvasElement | undefined;
  let packets: Packet[] = [];
  let tokenCount = 10;
  let windowCount = 0;
  let windowStart = 0;
  let slidingLog: number[] = [];

  function evaluateRequest(now: number): boolean {
    if (algo === "token") {
      if (tokenCount >= 1) {
        tokenCount -= 1;
        tokensNow = Math.floor(tokenCount);
        return true;
      }
      return false;
    }
    if (algo === "fixed") {
      if (now - windowStart >= 3000) {
        windowStart = now;
        windowCount = 0;
      }
      if (windowCount < capacity) {
        windowCount += 1;
        tokensNow = Math.max(0, capacity - windowCount);
        return true;
      }
      return false;
    }
    slidingLog = slidingLog.filter((t) => now - t < 3000);
    if (slidingLog.length < capacity) {
      slidingLog.push(now);
      tokensNow = Math.max(0, capacity - slidingLog.length);
      return true;
    }
    return false;
  }

  function firePackets(count: number) {
    const now = performance.now();
    for (let i = 0; i < count; i++) {
      const ok = evaluateRequest(now + i * 25);
      if (ok) accepted += 1;
      else dropped += 1;
      packets.push({
        x: 24 - i * 16,
        y: 34 + Math.random() * 112,
        vx: 2.8 + Math.random() * 1.1,
        ok,
        born: now,
      });
    }
  }

  function switchAlgo(next: Algo) {
    algo = next;
    tokenCount = capacity;
    windowCount = 0;
    windowStart = performance.now();
    slidingLog = [];
    tokensNow = capacity;
  }

  function resetStats() {
    accepted = 0;
    dropped = 0;
    switchAlgo(algo);
    packets = [];
  }

  onMount(() => {
    const cv = canvasEl;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;

    let W = 680;
    let H = 180;
    const dpr = Math.min(2, window.devicePixelRatio || 1);

    const resize = () => {
      const r = cv.getBoundingClientRect();
      W = Math.max(280, Math.round(r.width));
      H = Math.max(160, Math.round(r.height));
      cv.width = W * dpr;
      cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(cv);

    // Pre-seed 5 crisp packets so canvas is alive immediately on frame 1
    const t0 = performance.now();
    windowStart = t0;
    packets = [
      { x: W * 0.22, y: 52, vx: 2.4, ok: true, born: t0 },
      { x: W * 0.38, y: 92, vx: 2.6, ok: true, born: t0 },
      { x: W * 0.56, y: 124, vx: 2.5, ok: true, born: t0 },
      { x: W * 0.72, y: 66, vx: 2.7, ok: true, born: t0 },
      { x: W * 0.85, y: 108, vx: 2.4, ok: true, born: t0 },
    ];

    let alive = true;
    let raf = 0;
    let lastTs = t0;

    const render = (now: number) => {
      if (!alive) return;
      const dt = Math.min(0.08, (now - lastTs) / 1000);
      lastTs = now;

      if (algo === "token") {
        tokenCount = Math.min(capacity, tokenCount + refillRate * dt);
        tokensNow = Math.floor(tokenCount);
      } else if (algo === "fixed" && now - windowStart >= 3000) {
        windowStart = now;
        windowCount = 0;
        tokensNow = capacity;
      } else if (algo === "sliding") {
        slidingLog = slidingLog.filter((t) => now - t < 3000);
        tokensNow = Math.max(0, capacity - slidingLog.length);
      }

      ctx.fillStyle = "#040406";
      ctx.fillRect(0, 0, W, H);

      // Subtle oscilloscope grid
      ctx.strokeStyle = "rgba(255,255,255,0.05)";
      ctx.lineWidth = 1;
      for (let x = 40; x < W; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
        ctx.stroke();
      }
      for (let y = 36; y < H; y += 36) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }

      // Gate line in center
      const gateX = Math.round(W * 0.48);
      ctx.strokeStyle = "rgba(96, 165, 250, 0.55)";
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(gateX, 14);
      ctx.lineTo(gateX, H - 14);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = "#60a5fa";
      ctx.font = "600 10px 'JetBrains Mono', monospace";
      ctx.fillText("LIMITER GATE", gateX + 8, 22);

      // Budget gauge bar on left
      const pct = Math.max(0, Math.min(1, tokensNow / Math.max(1, capacity)));
      ctx.fillStyle = "rgba(255,255,255,0.06)";
      ctx.fillRect(14, 16, 10, H - 32);
      ctx.fillStyle = pct > 0.25 ? "#4ade80" : "#f87171";
      const barH = Math.round((H - 32) * pct);
      ctx.fillRect(14, H - 16 - barH, 10, barH);

      // Update & draw packets
      const next: Packet[] = [];
      for (const p of packets) {
        p.x += p.vx;
        if (!p.ok && p.x > gateX - 8) {
          p.x = gateX - 8;
          p.y += 4.2;
        }
        if (p.x > W + 24 || p.y > H + 24) continue;
        next.push(p);

        const color = p.ok ? "#4ade80" : "#f87171";
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = p.ok ? "rgba(74,222,128,0.8)" : "rgba(248,113,113,0.9)";
        ctx.font = "600 9px 'JetBrains Mono', monospace";
        ctx.fillText(p.ok ? "200" : "429", p.x + 7, p.y + 3);
      }
      packets = next;

      raf = requestAnimationFrame(render);
    };

    render(t0);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  });
</script>

<section class="rl-shell" aria-label="Interactive 3-Algorithm Rate Limiter Lab">
  <div class="rl-head">
    <div>
      <span class="rl-kicker">INTERACTIVE SYSTEMS LAB · GO CONCURRENCY</span>
      <h2 class="rl-title">Rate Limiter Playground</h2>
    </div>
    <div class="rl-stats">
      <span><b style="color: #4ade80;">{accepted}</b> 200 OK</span>
      <span><b style="color: #f87171;">{dropped}</b> 429 DROP</span>
      <span><b style="color: #60a5fa;">{tokensNow}/{capacity}</b> BUDGET</span>
    </div>
  </div>

  <div class="rl-controls">
    <div class="rl-tabs" role="tablist">
      <button type="button" class={`rl-tab ${algo === "token" ? "on" : ""}`} onclick={() => switchAlgo("token")}>
        Token Bucket
      </button>
      <button type="button" class={`rl-tab ${algo === "fixed" ? "on" : ""}`} onclick={() => switchAlgo("fixed")}>
        Fixed Window
      </button>
      <button type="button" class={`rl-tab ${algo === "sliding" ? "on" : ""}`} onclick={() => switchAlgo("sliding")}>
        Sliding Log
      </button>
    </div>

    <div class="rl-actions">
      <button type="button" class="rl-btn" onclick={() => firePackets(1)}>+1 Req</button>
      <button type="button" class="rl-btn burst" onclick={() => firePackets(12)}>⚡ Burst +12</button>
      <button type="button" class="rl-btn subtle" onclick={resetStats}>↺ Reset</button>
    </div>
  </div>

  <div class="rl-canvas-wrap">
    <canvas bind:this={canvasEl}></canvas>
  </div>

  <div class="rl-sliders">
    <label>
      Capacity: <b style="color: #60a5fa;">{capacity} req</b>
      <input type="range" min="4" max="24" bind:value={capacity} />
    </label>
    <label>
      Refill rate: <b style="color: #4ade80;">{refillRate} tok/s</b>
      <input type="range" min="1" max="10" bind:value={refillRate} disabled={algo !== "token"} />
    </label>
  </div>
</section>

<style>
  .rl-shell {
    margin: 28px 0 44px;
    padding: 20px;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: 14px;
  }
  .rl-head {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: 12px;
    flex-wrap: wrap;
    margin-bottom: 14px;
  }
  .rl-kicker {
    display: block;
    font-family: var(--font-mono);
    font-size: 0.7rem;
    letter-spacing: 0.12em;
    color: #c084fc;
    margin-bottom: 4px;
  }
  .rl-title {
    margin: 0;
    font-size: 1.08rem;
    font-weight: 600;
    color: var(--ink);
  }
  .rl-stats {
    display: flex;
    gap: 14px;
    font-family: var(--font-mono);
    font-size: 0.76rem;
    color: var(--muted);
    font-variant-numeric: tabular-nums;
  }
  .rl-controls {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
    margin-bottom: 12px;
  }
  .rl-tabs,
  .rl-actions {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
  }
  .rl-tab,
  .rl-btn {
    appearance: none;
    background: #050507;
    border: 1px solid var(--line-strong);
    border-radius: 8px;
    padding: 6px 11px;
    color: var(--muted);
    font-family: var(--font-mono);
    font-size: 0.74rem;
    cursor: pointer;
    transition: border-color 0.14s ease, color 0.14s ease, background 0.14s ease;
  }
  .rl-tab.on {
    color: #c084fc;
    border-color: rgba(192, 132, 252, 0.55);
    background: rgba(192, 132, 252, 0.1);
  }
  .rl-btn {
    color: var(--ink);
  }
  .rl-btn.burst {
    border-color: rgba(74, 222, 128, 0.45);
    background: rgba(74, 222, 128, 0.1);
    color: #4ade80;
  }
  .rl-btn.burst:hover {
    background: #4ade80;
    color: #000000;
  }
  .rl-btn.subtle {
    color: var(--muted);
  }
  .rl-canvas-wrap {
    width: 100%;
    height: 180px;
    border-radius: 10px;
    border: 1px solid var(--line);
    background: #040406;
    overflow: hidden;
    margin-bottom: 14px;
  }
  .rl-canvas-wrap canvas {
    width: 100%;
    height: 100%;
    display: block;
  }
  .rl-sliders {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 16px;
  }
  .rl-sliders label {
    display: flex;
    flex-direction: column;
    gap: 6px;
    font-family: var(--font-mono);
    font-size: 0.74rem;
    color: var(--muted);
  }
  .rl-sliders input[type="range"] {
    width: 100%;
    accent-color: #c084fc;
  }
  @media (max-width: 640px) {
    .rl-sliders {
      grid-template-columns: 1fr;
    }
  }
</style>
