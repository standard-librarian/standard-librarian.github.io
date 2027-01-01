<script lang="ts">
  import { onMount } from "svelte";
  import { copyTextReliably } from "@/lib/clipboard";

  interface Reaction {
    emoji: string;
    count: number;
  }

  interface Props {
    slug: string;
    title: string;
    url: string;
    initialReactions: Reaction[];
    position?: "top" | "bottom";
  }

  let { slug, title, url, initialReactions, position = "bottom" }: Props = $props();

  const PICKER_EMOJIS = ["❤️", "🔥", "👍", "💡", "🤯", "😂", "🚀", "💪", "🎯", "📚", "👀", "🙌"];

  let reactions = $state<Reaction[]>(initialReactions);
  let myReactions = $state<string[]>([]);
  let pickerOpen = $state(false);
  let copied = $state(false);

  const sorted = $derived(
    [...reactions].sort((a, b) => {
      const aMine = myReactions.includes(a.emoji) ? 1 : 0;
      const bMine = myReactions.includes(b.emoji) ? 1 : 0;
      return bMine - aMine || b.count - a.count;
    })
  );

  onMount(() => {
    try {
      const raw = localStorage.getItem(`reactions:${slug}`);
      if (raw) myReactions = JSON.parse(raw);
    } catch {
      // ignore
    }

    function onSync(e: Event) {
      const detail = (e as CustomEvent<{ slug: string; reactions: Reaction[]; mine: string[] }>).detail;
      if (detail && detail.slug === slug) {
        reactions = detail.reactions;
        myReactions = detail.mine;
      }
    }
    window.addEventListener("mdht:reactions-sync", onSync);
    return () => window.removeEventListener("mdht:reactions-sync", onSync);
  });

  async function toggle(emoji: string) {
    pickerOpen = false;
    const already = myReactions.includes(emoji);
    const delta = already ? -1 : 1;

    const existing = reactions.find((r) => r.emoji === emoji);
    const nextReactions = existing
      ? reactions
          .map((r) => (r.emoji === emoji ? { ...r, count: Math.max(0, r.count + delta) } : r))
          .filter((r) => r.count > 0)
      : delta === 1
        ? [...reactions, { emoji, count: 1 }]
        : reactions;

    const nextMine = already
      ? myReactions.filter((e) => e !== emoji)
      : [...myReactions, emoji];

    reactions = nextReactions;
    myReactions = nextMine;

    try {
      localStorage.setItem(`reactions:${slug}`, JSON.stringify(nextMine));
    } catch {
      // ignore
    }

    window.dispatchEvent(
      new CustomEvent("mdht:reactions-sync", {
        detail: { slug, reactions: nextReactions, mine: nextMine },
      })
    );

    await fetch(`/api/reactions/${encodeURIComponent(slug)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ emoji, delta }),
    }).catch(() => {});
  }

  async function handleCopy() {
    const ok = await copyTextReliably(url);
    if (ok) {
      copied = true;
      setTimeout(() => { copied = false; }, 1800);
    }
  }
</script>

<div class={`reaction-bar${position === "top" ? " reaction-bar-top" : ""}`} style="position: relative">
  {#each sorted as r (r.emoji)}
    <button
      class={`reaction-pill${myReactions.includes(r.emoji) ? " reaction-pill-active" : ""}`}
      onclick={() => toggle(r.emoji)}
      type="button"
      title={`${r.count} reaction${r.count !== 1 ? "s" : ""}`}
    >
      <span class="reaction-emoji">{r.emoji}</span>
      <span class="reaction-count">{r.count}</span>
    </button>
  {/each}

  <button
    class="reaction-add-btn"
    onclick={() => { pickerOpen = !pickerOpen; }}
    type="button"
    title="Add reaction"
    aria-expanded={pickerOpen}
  >
    +
  </button>

  {#if pickerOpen}
    <div class="emoji-picker" style="position: absolute; left: 0; bottom: 40px; z-index: 50">
      <div class="emoji-picker-grid">
        {#each PICKER_EMOJIS as emoji (emoji)}
          <button
            class={`emoji-picker-btn${myReactions.includes(emoji) ? " emoji-picker-btn-active" : ""}`}
            onclick={() => toggle(emoji)}
            type="button"
          >
            {emoji}
          </button>
        {/each}
      </div>
    </div>
  {/if}
</div>

{#if position === "bottom"}
  <div class="share-buttons" style="display: flex; gap: 8px; flex-wrap: wrap; margin-top: 16px">
    <button type="button" onclick={handleCopy} class="share-btn">
      {copied ? "Link copied ✓" : "Copy link"}
    </button>
    <a
      href={`https://x.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`}
      target="_blank"
      rel="noopener noreferrer"
      class="share-btn"
    >
      Share on X
    </a>
    <a
      href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`}
      target="_blank"
      rel="noopener noreferrer"
      class="share-btn"
    >
      LinkedIn
    </a>
  </div>
{/if}
