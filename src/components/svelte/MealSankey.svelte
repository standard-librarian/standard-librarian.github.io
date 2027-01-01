<script lang="ts">
  import type { DailyFoodLog } from "@/lib/daily-food-baseline";
  import { aggregateMealFlow, computeSankeyLayout } from "@/lib/domain/sankey";

  interface Props {
    logs: DailyFoodLog[];
    scopeLabel: string;
  }

  let { logs, scopeLabel }: Props = $props();

  let hovered = $state<string | null>(null);
  let pinned = $state<string | null>(null);

  const flow = $derived(aggregateMealFlow(logs));
  const layout = $derived(computeSankeyLayout(flow));
  const focus = $derived(pinned ?? hovered);
  const activeBucket = $derived(flow.buckets.find((b) => b.id === focus) ?? null);
  const isAvg = $derived(flow.dayCount > 1);
  const unit = $derived(isAvg ? "/day" : "");

  function togglePin(id: string) {
    pinned = pinned === id ? null : id;
  }
</script>

{#if flow.buckets.length > 0 && flow.avgKcal > 0}
  <section class="fl-sankey-shell" aria-label="Meals to Macros Flow">
    <div class="fl-sankey-head">
      <div>
        <h2 class="fl-section-title" style="margin: 0">
          Meals → Macros Flow {isAvg ? "· Daily Avg" : ""}
        </h2>
        <span class="fl-sankey-sub">{scopeLabel}</span>
      </div>
      <div class="fl-sankey-head-action">
        {#if pinned}
          <button
            type="button"
            class="fl-btn subtle"
            style="height: 26px; font-size: 0.74rem"
            onclick={() => {
              pinned = null;
              hovered = null;
            }}
          >
            Show all
          </button>
        {:else}
          <span class="fl-sankey-hint">Hover or tap a meal label</span>
        {/if}
      </div>
    </div>

    <svg
      viewBox={`0 0 ${layout.W} ${layout.H}`}
      class="fl-sankey-svg"
      role="img"
      aria-label="Sankey flow from meals to protein and carbs plus fat"
      onmouseleave={() => { hovered = null; }}
    >
      {#each layout.nodes as node (node.bucket.id)}
        {@const b = node.bucket}
        {@const dimmed = focus !== null && focus !== b.id}
        {@const isFocused = focus === b.id}
        <g opacity={dimmed ? 0.14 : 1} style="transition: opacity 0.16s ease">
          {#if node.protPath}
            <path d={node.protPath} fill="#4ade80" opacity="0.52" style="pointer-events: none" />
          {/if}
          {#if node.otherPath}
            <path d={node.otherPath} fill={b.color} opacity="0.28" style="pointer-events: none" />
          {/if}
          <rect
            x={layout.xLeft}
            y={node.srcY}
            width={layout.leftBarW}
            height={node.hL}
            rx="3"
            fill={b.color}
            style="pointer-events: none"
          />
          <text
            x={layout.xLeft - 12}
            y={node.srcY + node.hL / 2}
            dominant-baseline="central"
            text-anchor="end"
            fill={isFocused ? "#ffffff" : "#d4d4d8"}
            font-size="12.5"
            font-weight="500"
            font-family="var(--font-sans), sans-serif"
            style="pointer-events: none"
          >
            {b.name}
          </text>
          <rect
            x={0}
            y={node.hitY}
            width={layout.xLeft + layout.leftBarW + 10}
            height={node.hitH}
            fill="transparent"
            role="button"
            tabindex="0"
            aria-label={`Focus ${b.name}`}
            style="cursor: pointer"
            onmouseenter={() => { hovered = b.id; }}
            onclick={() => togglePin(b.id)}
            onkeydown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                togglePin(b.id);
              }
            }}
          />
        </g>
      {/each}

      <rect
        x={layout.xRight}
        y={layout.rightProtTop}
        width={layout.rightBarW}
        height={layout.rightProtH}
        rx="3.5"
        fill="#4ade80"
      />
      <text
        x={layout.xRight + 20}
        y={layout.rightProtTop + layout.rightProtH / 2 - 3}
        fill="#4ade80"
        font-size="13.5"
        font-weight="700"
        font-family="var(--font-sans), sans-serif"
      >
        Protein
      </text>
      <text
        x={layout.xRight + 20}
        y={layout.rightProtTop + layout.rightProtH / 2 + 15}
        fill="#a3a3a3"
        font-size="12"
        font-family="var(--font-sans), sans-serif"
      >
        {flow.avgP}g{unit} ({flow.proteinPct}%)
      </text>

      <rect
        x={layout.xRight}
        y={layout.rightOtherTop}
        width={layout.rightBarW}
        height={layout.rightOtherH}
        rx="3.5"
        fill="#737373"
      />
      <text
        x={layout.xRight + 20}
        y={layout.rightOtherTop + layout.rightOtherH / 2 - 3}
        fill="#f5f5f5"
        font-size="13.5"
        font-weight="650"
        font-family="var(--font-sans), sans-serif"
      >
        Carbs &amp; Fat
      </text>
      <text
        x={layout.xRight + 20}
        y={layout.rightOtherTop + layout.rightOtherH / 2 + 15}
        fill="#a3a3a3"
        font-size="12"
        font-family="var(--font-sans), sans-serif"
      >
        {flow.otherKcal.toLocaleString()} kcal{unit}
      </text>
    </svg>

    <div class="fl-sankey-readout">
      {#if activeBucket}
        <strong>{activeBucket.name}</strong> ·
        <span style="color: #4ade80; font-weight: 600">
          {Math.round(activeBucket.p)}g{unit} protein ({flow.avgP > 0 ? Math.round((activeBucket.p / flow.avgP) * 100) : 0}%)
        </span>
        · {activeBucket.kcal.toLocaleString()} kcal{unit} ({Math.round((activeBucket.kcal / flow.avgKcal) * 100)}%)
      {:else}
        <strong>{isAvg ? `Daily avg (${flow.dayCount}d)` : "Day total"}</strong> ·
        <span style="color: #4ade80; font-weight: 600">
          {flow.avgP}g{unit} protein ({flow.proteinPct}%)
        </span>
        · {flow.avgKcal.toLocaleString()} kcal{unit}
      {/if}
    </div>
  </section>
{/if}
