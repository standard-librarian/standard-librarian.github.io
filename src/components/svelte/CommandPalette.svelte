<script lang="ts">
  import { onMount } from "svelte";
  import type FuseType from "fuse.js";
  import type { SearchItem } from "@/lib/search";

  const MAX_RESULTS = 8;
  const STATIC_PAGES: SearchItem[] = [
    { id: "page:hire", title: "Hire Me — Consulting", summary: "Go backends, AI agents, custom MCP servers & SFTPGo.", type: "page", url: "/hire" },
    { id: "page:resume", title: "Resume", summary: "Experience, projects, and print-ready PDF view.", type: "page", url: "/resume" },
    { id: "page:oss", title: "Open Source (OSS)", summary: "Featured GitHub repos and PR activity.", type: "page", url: "/oss" },
    { id: "page:mcp", title: "MCP Server (/api/mcp)", summary: "Live Streamable HTTP MCP endpoint for agents.", type: "page", url: "/api/mcp" },
    { id: "page:posts", title: "All posts", summary: "Browse every blog post.", type: "page", url: "/posts" },
    { id: "page:foods", title: "Foods", summary: "Latest 7 days of food logs and pantry macros.", type: "page", url: "/foods" },
    { id: "page:foods-latest", title: "Latest 7 days (Food log)", summary: "Shareable rolling 7-day nutrition log.", type: "page", url: "/foods/latest" },
    { id: "page:weight", title: "Weight progress", summary: "Relative weight-loss progress and pace.", type: "page", url: "/weight" },
    { id: "page:days", title: "Daily food archive", summary: "Day-by-day food log archive.", type: "page", url: "/days" },
    { id: "page:ingest", title: "Log Food (Gemini Ingest)", summary: "Review and save meals from Gemini links.", type: "page", url: "/days/ingest" },
    { id: "page:about", title: "About", summary: "Background and focus areas.", type: "page", url: "/about" },
    { id: "page:now", title: "Now", summary: "Current focus and priorities.", type: "page", url: "/now" },
  ];

  let open = $state(false);
  let query = $state("");
  let activeIndex = $state(0);
  let items = $state<SearchItem[]>(STATIC_PAGES);
  let fuse = $state<FuseType<SearchItem> | null>(null);
  let hydrated = false;
  let inputEl = $state<HTMLInputElement | null>(null);

  let results = $derived.by(() => {
    const q = query.trim();
    if (!q) return items.slice(0, MAX_RESULTS);
    if (fuse) return fuse.search(q).map((r) => r.item).slice(0, MAX_RESULTS);
    const low = q.toLowerCase();
    return items
      .filter(
        (it) =>
          it.title.toLowerCase().includes(low) ||
          (it.summary && it.summary.toLowerCase().includes(low)) ||
          (it.tags && it.tags.some((t) => t.toLowerCase().includes(low)))
      )
      .slice(0, MAX_RESULTS);
  });

  async function ensureHydrated() {
    if (hydrated) return;
    hydrated = true;
    let latest = items;
    try {
      const res = await fetch("/api/search");
      if (res.ok) {
        const data = (await res.json()) as { items?: SearchItem[] };
        if (Array.isArray(data.items) && data.items.length > 0) {
          latest = data.items;
          items = data.items;
        }
      }
    } catch {
      // keep static fallback
    }
    const { default: Fuse } = await import("fuse.js");
    fuse = new Fuse(latest, {
      keys: ["title", "summary", "tags"],
      includeScore: true,
      threshold: 0.35,
    });
  }

  function openPalette() {
    open = true;
    activeIndex = 0;
    ensureHydrated();
    queueMicrotask(() => inputEl?.focus());
  }

  function goTo(url: string) {
    open = false;
    query = "";
    window.location.assign(url);
  }

  onMount(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (open) open = false;
        else openPalette();
        return;
      }
      if (!open && e.key === "/" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "SELECT" && !(e.target as HTMLElement | null)?.isContentEditable) {
          e.preventDefault();
          openPalette();
          return;
        }
      }
      if (!open) return;
      if (e.key === "Escape") {
        open = false;
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        if (results.length > 0) activeIndex = Math.min(activeIndex + 1, results.length - 1);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (results.length > 0) activeIndex = Math.max(activeIndex - 1, 0);
      } else if (e.key === "Enter" && results[activeIndex]) {
        e.preventDefault();
        goTo(results[activeIndex].url);
      }
    };
    const onOpenEvt = () => openPalette();
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("cmdk:open", onOpenEvt);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("cmdk:open", onOpenEvt);
    };
  });
</script>

{#if open}
  <div
    class="cmdk-backdrop"
    role="dialog"
    aria-modal="true"
    aria-label="Search site"
    onclick={(e) => { if (e.target === e.currentTarget) open = false; }}
  >
    <div class="cmdk-modal">
      <div class="cmdk-input-wrap">
        <input
          bind:this={inputEl}
          class="cmdk-input"
          type="text"
          placeholder="Search posts, pages, foods, weight..."
          bind:value={query}
          oninput={() => { activeIndex = 0; }}
        />
        <button type="button" class="cmdk-esc" onclick={() => { open = false; }}>ESC</button>
      </div>
      <div class="cmdk-list">
        {#if results.length === 0}
          <div class="cmdk-empty">No matches for &ldquo;{query}&rdquo;.</div>
        {:else}
          {#each results as item, i (item.id)}
            <button
              type="button"
              class={`cmdk-item ${i === activeIndex ? "is-active" : ""}`}
              onclick={() => goTo(item.url)}
              onmouseenter={() => { activeIndex = i; }}
            >
              <div class="cmdk-item-top">
                <span class="cmdk-item-title">{item.title}</span>
                <span class="cmdk-item-type">{item.type}</span>
              </div>
              {#if item.summary}
                <div class="cmdk-item-summary">{item.summary}</div>
              {/if}
            </button>
          {/each}
        {/if}
      </div>
      <div class="cmdk-footer" aria-hidden="true">
        <span>↑↓ navigate · ↵ open</span>
        <span>/ or ⌘K toggle · esc close</span>
      </div>
    </div>
  </div>
{/if}
