<script lang="ts">
  import { onMount } from "svelte";

  let visible = $state(false);
  let pct = $state(0);

  const R = 9;
  const CIRC = 2 * Math.PI * R;
  const dashOffset = $derived(CIRC * (1 - pct / 100));

  function scrollToTop() {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  onMount(() => {
    let ticking = false;
    const update = () => {
      ticking = false;
      const y = window.scrollY;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      pct = Math.min(100, Math.max(0, Math.round((y / max) * 100)));
      visible = y > 260 && max > 320;
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  });
</script>

{#if visible}
  <button
    type="button"
    class="top-pill no-print"
    onclick={scrollToTop}
    aria-label={`Scroll to top (${pct}% read)`}
  >
    <svg class="top-pill-ring" width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
      <circle cx="11" cy="11" r={R} fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="1.8" />
      <circle
        cx="11"
        cy="11"
        r={R}
        fill="none"
        stroke="#4ade80"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-dasharray={CIRC}
        stroke-dashoffset={dashOffset}
        transform="rotate(-90 11 11)"
      />
    </svg>
    <span class="top-pill-pct">{pct}%</span>
    <span class="top-pill-sep" aria-hidden="true">·</span>
    <span class="top-pill-up">↑ Top</span>
  </button>
{/if}
