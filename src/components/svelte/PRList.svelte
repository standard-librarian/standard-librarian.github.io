<script lang="ts">
  import type { OSSPR } from "@/lib/github";

  interface Props {
    prs: OSSPR[];
  }

  let { prs }: Props = $props();

  const FILTERS = ["merged", "open", "closed", "all"] as const;
  type Filter = (typeof FILTERS)[number];

  let filter = $state<Filter>("merged");
  let openIds = $state<Record<number, boolean>>({});

  function matches(pr: OSSPR, f: Filter): boolean {
    if (f === "all") return true;
    if (f === "merged") return !!pr.merged_at;
    if (f === "open") return pr.state === "open" && !pr.merged_at;
    if (f === "closed") return pr.state === "closed" && !pr.merged_at;
    return true;
  }

  function formatStars(n: number): string {
    if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
    return String(n);
  }

  function formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }

  const visible = $derived(prs.filter((pr) => matches(pr, filter)));
  const counts = $derived<Record<Filter, number>>({
    merged: prs.filter((p) => p.merged_at).length,
    open: prs.filter((p) => p.state === "open" && !p.merged_at).length,
    closed: prs.filter((p) => p.state === "closed" && !p.merged_at).length,
    all: prs.length,
  });

  function toggleBody(id: number) {
    openIds = { ...openIds, [id]: !openIds[id] };
  }
</script>

<div class="oss-filter-row">
  {#each FILTERS as f (f)}
    <button
      type="button"
      class={`oss-filter-btn${filter === f ? " oss-filter-btn-active" : ""}`}
      onclick={() => { filter = f; }}
    >
      {f}
      <span class="oss-filter-count">{counts[f]}</span>
    </button>
  {/each}
</div>

{#if visible.length === 0}
  <p class="oss-empty">No {filter} PRs.</p>
{:else}
  <div class="oss-pr-list">
    {#each visible as pr (pr.id)}
      {@const isMerged = !!pr.merged_at}
      {@const statusLabel = isMerged ? "merged" : pr.state === "open" ? "open" : "closed"}
      {@const trimmedBody = pr.body?.trim() ?? ""}
      {@const open = !!openIds[pr.id]}
      <div class="oss-pr">
        <div class="oss-pr-main">
          <a href={pr.html_url} target="_blank" rel="noopener noreferrer" class="oss-pr-title">
            {pr.title}
          </a>
          <span class={`oss-pr-badge${isMerged ? " oss-pr-badge-merged" : ""}`}>
            {statusLabel}
          </span>
        </div>

        <div class="oss-pr-meta">
          <a href={pr.repo.html_url} target="_blank" rel="noopener noreferrer" class="oss-pr-repo">
            {pr.repo.full_name}
          </a>
          <span>#{pr.number}</span>
          {#if pr.repo.language}
            <span>{pr.repo.language}</span>
          {/if}
          <span>{formatStars(pr.repo.stargazers_count)} ★</span>
          <span>{formatDate(pr.created_at)}</span>
          {#if trimmedBody}
            <button class="oss-pr-toggle" onclick={() => toggleBody(pr.id)} type="button">
              <svg
                width="10"
                height="10"
                viewBox="0 0 10 10"
                fill="currentColor"
                style={`transform: ${open ? "rotate(90deg)" : "none"}; transition: transform 0.15s`}
              >
                <path d="M3 2l4 3-4 3V2z" />
              </svg>
              {open ? "hide" : "description"}
            </button>
          {/if}
        </div>

        {#if open && trimmedBody}
          <div class="oss-pr-body">{trimmedBody}</div>
        {/if}
      </div>
    {/each}
  </div>
{/if}
