<script lang="ts">
  import { onMount } from "svelte";

  onMount(async () => {
    const blocks = Array.from(document.querySelectorAll<HTMLElement>("[data-mermaid-b64]"));
    if (blocks.length === 0) return;
    try {
      const mod = await import("mermaid");
      const mermaid = mod.default;
      mermaid.initialize({
        startOnLoad: false,
        theme: "dark",
        themeVariables: {
          background: "#0a0a0c",
          primaryColor: "#141418",
          primaryTextColor: "#f5f5f5",
          primaryBorderColor: "#333338",
          lineColor: "#737373",
          secondaryColor: "#18181b",
          tertiaryColor: "#111114",
        },
      });

      for (let i = 0; i < blocks.length; i++) {
        const el = blocks[i];
        const b64 = el.getAttribute("data-mermaid-b64");
        if (!b64) continue;
        try {
          const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
          const chart = new TextDecoder().decode(bytes);
          const { svg } = await mermaid.render(`mmd-${Date.now()}-${i}`, chart);
          el.innerHTML = svg;
          el.removeAttribute("data-mermaid-b64");
        } catch {
          // leave fallback visible
        }
      }
    } catch {
      // ignore if mermaid fails
    }
  });
</script>
