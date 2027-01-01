<script lang="ts">
  import { onMount } from "svelte";

  interface Props {
    pathname: string;
  }

  let { pathname }: Props = $props();
  let open = $state(false);
  let cairoTime = $state("--:--");

  const ROUTES = [
    { num: "01", label: "Home", href: "/", note: "Blueprint sheet · Dual-persona hero" },
    { num: "02", label: "Writing", href: "/posts", note: "Technical essays & interactive explainers" },
    { num: "03", label: "Foods", href: "/foods", note: "7-day macro ledger · synth sequencer · pantry" },
    { num: "04", label: "Days", href: "/days", note: "Chronological daily archive & meal notes" },
    { num: "05", label: "Weight", href: "/weight", note: "Relative progress trajectory (shift-invariant)" },
    { num: "06", label: "Open Source", href: "/oss", note: "Go packages, MCP servers & GitHub proof" },
    { num: "07", label: "About", href: "/about", note: "Story, portrait, logic & engineering philosophy" },
    { num: "08", label: "Now", href: "/now", note: "Current focus, books & Cairo sprints" },
    { num: "09", label: "Resume", href: "/resume", note: "Print-ready CV & experience timeline" },
    { num: "10", label: "Hire", href: "/hire", note: "Go backends, AI agents & MCP consulting" },
  ];

  function updateClock() {
    try {
      cairoTime = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Africa/Cairo",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).format(new Date());
    } catch {
      // ignore
    }
  }

  function close() {
    open = false;
  }

  function openSearch() {
    open = false;
    window.dispatchEvent(new Event("cmdk:open"));
  }

  onMount(() => {
    updateClock();
    const clockTimer = setInterval(updateClock, 30000);

    const onToggle = () => {
      open = !open;
    };
    const onOpen = () => {
      open = true;
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) {
        open = false;
        return;
      }
      const target = e.target as HTMLElement | null;
      const inField =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);
      if (inField) return;
      if ((e.key === "m" || e.key === "M") && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        open = !open;
      }
    };

    window.addEventListener("swiss-index:toggle", onToggle);
    window.addEventListener("swiss-index:open", onOpen);
    window.addEventListener("keydown", onKey);
    return () => {
      clearInterval(clockTimer);
      window.removeEventListener("swiss-index:toggle", onToggle);
      window.removeEventListener("swiss-index:open", onOpen);
      window.removeEventListener("keydown", onKey);
    };
  });
</script>

{#if open}
  <div
    class="swx-overlay"
    role="dialog"
    aria-modal="true"
    aria-label="Full-Screen Swiss Index"
    tabindex="-1"
    onclick={(e) => {
      if (e.target === e.currentTarget) close();
    }}
    onkeydown={(e) => {
      if (e.key === "Escape") close();
    }}
  >
    <div class="swx-sheet">
      <div class="swx-top">
        <div class="swx-brand">
          <span class="swx-code">INDEX // MDHT.ME</span>
          <span class="swx-clock">CAIRO {cairoTime} EET</span>
        </div>
        <div class="swx-top-actions">
          <button type="button" class="swx-act-btn" onclick={openSearch}>
            Search ⌘K
          </button>
          <button type="button" class="swx-act-btn swx-close" onclick={close} aria-label="Close Swiss Index">
            ESC ✕
          </button>
        </div>
      </div>

      <nav class="swx-grid" aria-label="Complete site index">
        {#each ROUTES as route (route.href)}
          {@const active =
            pathname === route.href ||
            (route.href !== "/" && pathname.startsWith(`${route.href}/`))}
          <a
            href={route.href}
            class={`swx-row ${active ? "is-active" : ""}`}
            onclick={close}
          >
            <span class="swx-num">{route.num}</span>
            <span class="swx-label">{route.label}</span>
            <span class="swx-note">{route.note}</span>
            <span class="swx-arrow" aria-hidden="true">{active ? "●" : "↗"}</span>
          </a>
        {/each}
      </nav>

      <div class="swx-foot">
        <span>Press <kbd>M</kbd> to toggle index · <kbd>/</kbd> or <kbd>⌘K</kbd> to search</span>
        <div class="swx-ext">
          <a href="/api/mcp" onclick={close}>MCP</a>
          <a href="/llms.txt" onclick={close}>llms.txt</a>
          <a href="/rss.xml" onclick={close}>RSS</a>
          <a href="https://github.com/standard-librarian" target="_blank" rel="noopener noreferrer">GitHub ↗</a>
        </div>
      </div>
    </div>
  </div>
{/if}
