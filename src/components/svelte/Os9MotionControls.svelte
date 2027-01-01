<script lang="ts">
  import { onMount } from "svelte";

  let paused = $state(false);
  let footerCv = $state<HTMLCanvasElement | null>(null);

  function toggleMotion() {
    paused = !paused;
    document.documentElement.dataset.motion = paused ? "paused" : "running";
    try {
      localStorage.setItem("mdht_motion", paused ? "paused" : "running");
    } catch {
      // ignore
    }
  }

  onMount(() => {
    try {
      if (localStorage.getItem("mdht_motion") === "paused") {
        paused = true;
        document.documentElement.dataset.motion = "paused";
      }
    } catch {
      // ignore
    }

    // Crisp scroll-reveal for OS 9 sections/cards
    const revealTargets = Array.from(
      document.querySelectorAll<HTMLElement>(
        ".ch-divider, .post-list-item, .spotlight-card, .cost-cmp, .edge-proof, .lib-shell, .seq-shell"
      )
    );
    revealTargets.forEach((el) => el.classList.add("os9-reveal"));

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("is-shown");
          }
        }
      },
      { threshold: 0.05, rootMargin: "0px 0px -20px 0px" }
    );
    for (const el of revealTargets) io.observe(el);

    // Monumental Bottom Pixelated ASCII Voxel Wave inside OS 9 footer
    const mountFooterCanvas = () => {
      const host = document.getElementById("mdht-os9-footer-voxel");
      if (!host) return null;
      const cv = host.querySelector("canvas");
      return cv as HTMLCanvasElement | null;
    };

    let t = 0;
    let rafId = 0;
    const CHARS = " ·:+*#@";

    const tickFooter = () => {
      const cv = footerCv || (footerCv = mountFooterCanvas());
      const active =
        document.documentElement.dataset.theme === "platinum" &&
        document.documentElement.dataset.motion !== "paused";
      if (cv && active) {
        const ctx = cv.getContext("2d");
        if (ctx) {
          t += 0.03;
          const w = cv.width;
          const h = cv.height;
          ctx.clearRect(0, 0, w, h);
          ctx.font = '700 11px "JetBrains Mono", monospace';
          ctx.textAlign = "center";
          const cols = 52;
          const rows = 10;
          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              const v =
                Math.sin(c * 0.25 + t) * Math.cos(r * 0.45 - t * 0.7) +
                Math.sin((c - r) * 0.18 + t * 0.6);
              const idx = Math.max(0, Math.min(CHARS.length - 1, Math.floor(((v + 2) / 4) * CHARS.length)));
              if (idx < 2) continue;
              ctx.fillStyle =
                idx >= 5
                  ? "rgba(114, 245, 216, 0.42)"
                  : idx >= 3
                    ? "rgba(255, 240, 108, 0.26)"
                    : "rgba(173, 172, 166, 0.16)";
              ctx.fillText(CHARS[idx], (c + 0.5) * (w / cols), (r + 0.7) * (h / rows));
            }
          }
        }
      }
      rafId = requestAnimationFrame(tickFooter);
    };

    rafId = requestAnimationFrame(tickFooter);

    return () => {
      cancelAnimationFrame(rafId);
      io.disconnect();
    };
  });
</script>

<button
  type="button"
  class="os9-motion-btn only-os9 no-print"
  onclick={toggleMotion}
  aria-pressed={paused}
>
  <span aria-hidden="true">{paused ? "▶" : "❚❚"}</span>
  <span>{paused ? "Resume motion" : "Pause motion"}</span>
</button>
