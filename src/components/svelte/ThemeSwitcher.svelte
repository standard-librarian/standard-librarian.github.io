<script lang="ts">
  import { onMount } from "svelte";

  export type SiteTheme = "crimson" | "platinum" | "obsidian";

  const THEMES: { id: SiteTheme; label: string; color: string }[] = [
    { id: "crimson", label: "Swiss", color: "#d61f1f" },
    { id: "platinum", label: "OS 9", color: "#0a0a0c" },
    { id: "obsidian", label: "Dark", color: "#050507" },
  ];

  let current = $state<SiteTheme>("crimson");

  function applyTheme(next: SiteTheme) {
    current = next;
    if (typeof document !== "undefined") {
      document.documentElement.dataset.theme = next;
      const meta = document.querySelector('meta[name="theme-color"]');
      const entry = THEMES.find((t) => t.id === next);
      if (meta && entry) meta.setAttribute("content", entry.color);
    }
    try {
      localStorage.setItem("mdht_theme", next);
    } catch {
      // ignore
    }
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("mdht:theme", { detail: next }));
    }
  }

  onMount(() => {
    const domTheme = document.documentElement.dataset.theme as SiteTheme | undefined;
    if (domTheme === "crimson" || domTheme === "platinum" || domTheme === "obsidian") {
      current = domTheme;
    }
    const onSync = (e: Event) => {
      const val = (e as CustomEvent<SiteTheme>).detail;
      if (val === "crimson" || val === "platinum" || val === "obsidian") {
        current = val;
      }
    };
    window.addEventListener("mdht:theme", onSync);
    return () => window.removeEventListener("mdht:theme", onSync);
  });
</script>

<div class="theme-sw" role="group" aria-label="Site visual theme">
  {#each THEMES as t (t.id)}
    <button
      type="button"
      class={`theme-sw-btn ${current === t.id ? "is-on" : ""}`}
      aria-pressed={current === t.id}
      onclick={() => applyTheme(t.id)}
    >
      {t.label}
    </button>
  {/each}
</div>
