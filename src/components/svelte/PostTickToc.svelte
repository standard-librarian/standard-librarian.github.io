<script lang="ts">
  import { onMount } from "svelte";

  export interface TocHeading {
    id: string;
    text: string;
    level: number;
  }

  interface Props {
    initialHeadings?: TocHeading[];
  }

  let { initialHeadings = [] }: Props = $props();

  let headings = $state<TocHeading[]>(initialHeadings);
  let activeId = $state<string>(initialHeadings[0]?.id ?? "");
  let expanded = $state(false);

  onMount(() => {
    const nodes = Array.from(
      document.querySelectorAll<HTMLElement>("article h2[id], article h3[id]")
    );
    if (nodes.length > 0) {
      headings = nodes
        .map((el) => ({
          id: el.id,
          text: (el.textContent || "").replace(/^#+\s*/, "").trim(),
          level: el.tagName === "H3" ? 3 : 2,
        }))
        .filter((h) => h.id && h.text.length > 0);
    }

    if (headings.length === 0) return;
    if (!activeId) activeId = headings[0].id;

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            activeId = (entry.target as HTMLElement).id;
          }
        }
      },
      { rootMargin: "-14% 0px -70% 0px", threshold: 0.01 }
    );

    for (const el of nodes) io.observe(el);
    return () => io.disconnect();
  });

  function jump(id: string) {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    activeId = id;
    expanded = false;
  }
</script>

{#if headings.length >= 2}
  <aside
    class={`toc-rail no-print ${expanded ? "is-open" : ""}`}
    aria-label="Article table of contents"
    onmouseenter={() => { expanded = true; }}
    onmouseleave={() => { expanded = false; }}
  >
    <div class="toc-ticks" aria-hidden={expanded}>
      {#each headings as h (h.id)}
        <button
          type="button"
          class={`toc-tick-btn ${h.level === 3 ? "is-sub" : ""} ${activeId === h.id ? "is-active" : ""}`}
          onclick={() => jump(h.id)}
          title={h.text}
          aria-label={`Jump to ${h.text}`}
        >
          <span class="toc-tick-line"></span>
        </button>
      {/each}
    </div>

    <div class="toc-drawer" role="navigation" aria-label="Sections">
      <div class="toc-drawer-head">CONTENTS</div>
      <div class="toc-drawer-list">
        {#each headings as h, idx (h.id)}
          <button
            type="button"
            class={`toc-link ${h.level === 3 ? "is-sub" : ""} ${activeId === h.id ? "is-active" : ""}`}
            onclick={() => jump(h.id)}
          >
            <span class="toc-idx">{String(idx + 1).padStart(2, "0")}</span>
            <span class="toc-txt">{h.text}</span>
          </button>
        {/each}
      </div>
    </div>
  </aside>
{/if}
