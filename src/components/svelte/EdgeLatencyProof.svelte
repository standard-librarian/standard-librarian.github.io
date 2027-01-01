<script lang="ts">
  import { onMount } from "svelte";

  interface ProbeResult {
    ttfbMs: number | null;
    domInteractiveMs: number | null;
    swVersion: string | null;
    cachedCount: number;
    liveRttMs: number | null;
    cacheRttMs: number | null;
    probing: boolean;
  }

  let state = $state<ProbeResult>({
    ttfbMs: null,
    domInteractiveMs: null,
    swVersion: null,
    cachedCount: 0,
    liveRttMs: null,
    cacheRttMs: null,
    probing: false,
  });

  async function measure(runNetwork = false) {
    state.probing = true;
    try {
      const nav = performance.getEntriesByType("navigation")[0] as
        | PerformanceNavigationTiming
        | undefined;
      if (nav) {
        state.ttfbMs = Math.max(0, Math.round(nav.responseStart - nav.requestStart));
        state.domInteractiveMs = Math.max(0, Math.round(nav.domInteractive));
      }

      const perfFn = (
        window as unknown as {
          __mdhtPerf?: () => Promise<{
            sw?: { version?: string; caches?: Record<string, number> } | null;
          }>;
        }
      ).__mdhtPerf;

      if (perfFn) {
        const res = await perfFn();
        if (res?.sw) {
          state.swVersion = res.sw.version ?? null;
          const counts = Object.values(res.sw.caches ?? {});
          state.cachedCount = counts.reduce((a, b) => a + b, 0);
        }
      }

      if (runNetwork) {
        // Measure SW-cached API read vs fresh uncached edge RTT
        const t0 = performance.now();
        await fetch("/api/weights", { credentials: "same-origin" });
        state.cacheRttMs = Math.max(1, Math.round(performance.now() - t0));

        const t1 = performance.now();
        await fetch(`/api/weights?fresh=1&_=${Date.now()}`, {
          credentials: "same-origin",
          cache: "no-store",
        });
        state.liveRttMs = Math.max(1, Math.round(performance.now() - t1));
      }
    } catch {
      // keep existing values if offline
    } finally {
      state.probing = false;
    }
  }

  onMount(() => {
    const timer = setTimeout(() => {
      measure(false);
    }, 350);
    return () => clearTimeout(timer);
  });
</script>

<div class="edge-proof spotlight-card">
  <div class="ep-head">
    <div>
      <span class="ep-eyebrow">02B // LIVE EDGE &amp; CACHE TELEMETRY</span>
      <h3 class="ep-title">Zero-React Astro 5 + SW SWR Proof</h3>
    </div>
    <button
      type="button"
      class="ep-btn"
      disabled={state.probing}
      onclick={() => measure(true)}
    >
      {state.probing ? "Probing…" : "Run live probe"}
    </button>
  </div>

  <div class="ep-grid">
    <div class="ep-cell">
      <span class="ep-label">Page TTFB</span>
      <strong class="ep-val ep-good">
        {state.ttfbMs !== null ? `${state.ttfbMs} ms` : "—"}
      </strong>
      <span class="ep-hint">Navigation Timing</span>
    </div>

    <div class="ep-cell">
      <span class="ep-label">DOM Interactive</span>
      <strong class="ep-val">
        {state.domInteractiveMs !== null ? `${state.domInteractiveMs} ms` : "—"}
      </strong>
      <span class="ep-hint">Pure HTML + islands</span>
    </div>

    <div class="ep-cell">
      <span class="ep-label">Offline Cache</span>
      <strong class="ep-val">
        {state.swVersion ? `SW ${state.swVersion}` : "Warming"}
      </strong>
      <span class="ep-hint">
        {state.cachedCount > 0 ? `${state.cachedCount} routes & assets` : "Prewarming core"}
      </span>
    </div>

    <div class="ep-cell">
      <span class="ep-label">API Cache vs Edge</span>
      <strong class="ep-val">
        {#if state.cacheRttMs !== null && state.liveRttMs !== null}
          <span class="ep-good">{state.cacheRttMs}ms</span> / {state.liveRttMs}ms
        {:else}
          Click probe
        {/if}
      </strong>
      <span class="ep-hint">SW hit vs live Vercel</span>
    </div>
  </div>
</div>
