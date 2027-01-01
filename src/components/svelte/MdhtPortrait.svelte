<script lang="ts">
  import { onDestroy } from "svelte";

  let isWink = $state(false);
  let timer: ReturnType<typeof setTimeout> | null = null;
  let lastTrigger = 0;

  function triggerWink() {
    const now = Date.now();
    if (now - lastTrigger < 800) return;
    lastTrigger = now;
    isWink = true;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => { isWink = false; }, 1200);
  }

  onDestroy(() => {
    if (timer) clearTimeout(timer);
  });
</script>

<button
  type="button"
  class={`mdht-portrait${isWink ? " is-wink" : ""}`}
  onclick={triggerWink}
  aria-label="Mdht portrait"
>
  <span class="mdht-portrait-stack">
    <img
      src="/mdht.webp"
      alt="Mdht"
      width="220"
      height="220"
      decoding="async"
      fetchpriority="high"
      class="mdht-portrait-img mdht-portrait-base"
    />
    <img
      src="/mdht-wink.webp"
      alt="Mdht winking"
      width="220"
      height="220"
      decoding="async"
      class="mdht-portrait-img mdht-portrait-wink"
    />
  </span>
</button>
