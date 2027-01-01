<script lang="ts">
  import { onMount } from "svelte";
  import type { DailyFoodLog } from "@/lib/daily-food-baseline";
  import { PANTRY_FOODS, type PantryFood } from "@/lib/pantry-foods";
  import { copyTextReliably } from "@/lib/clipboard";
  import CopyLinkButton from "./CopyLinkButton.svelte";
  import FoodTimeline from "./FoodTimeline.svelte";

  interface Props {
    allDays: DailyFoodLog[];
    latest7Dates: string[];
    latest8Dates: string[];
    initialTab?: string;
    initialItem?: string;
  }

  let { allDays, latest7Dates, latest8Dates, initialTab, initialItem }: Props = $props();

  const DV_NA = 2300;

  function fmtNum(v: number, decimals = 1): string {
    return Number.isInteger(v) ? String(v) : v.toFixed(decimals);
  }

  function fmtShort(iso: string): string {
    const [y, m, d] = iso.split("-").map(Number);
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    }).format(new Date(Date.UTC(y, m - 1, d)));
  }

  let tab = $state<"log" | "pantry">(
    initialItem && PANTRY_FOODS.some((f) => f.id === initialItem)
      ? "pantry"
      : initialTab === "pantry" || initialTab === "gallery" || initialTab === "table"
        ? "pantry"
        : "log"
  );
  let windowMode = $state<"7d" | "8d">("7d");
  let pantryView = $state<"grid" | "table">(initialTab === "table" ? "table" : "grid");
  let category = $state("All");
  let search = $state("");
  let portionIdx = $state<Record<string, number>>(
    Object.fromEntries(PANTRY_FOODS.map((f) => [f.id, 0]))
  );
  let plate = $state<Record<string, number>>({});
  let activeItemId = $state<string | null>(
    initialItem && PANTRY_FOODS.some((f) => f.id === initialItem) ? initialItem : null
  );
  let toast = $state<string | null>(null);

  onMount(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") activeItemId = null;
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const activeDates = $derived(windowMode === "7d" ? latest7Dates : latest8Dates);
  const startIso = $derived(activeDates[0]);
  const endIso = $derived(activeDates[activeDates.length - 1]);

  const filteredPantry = $derived.by(() => {
    const q = search.trim().toLowerCase();
    return PANTRY_FOODS.filter((f) => {
      if (category !== "All" && f.category !== category) return false;
      if (!q) return true;
      return (
        f.name.toLowerCase().includes(q) ||
        f.brand.toLowerCase().includes(q) ||
        f.ar.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q)
      );
    });
  });

  const plateTotals = $derived.by(() => {
    let kcal = 0, p = 0, c = 0, f = 0, na = 0, k = 0, qty = 0;
    for (const [id, q] of Object.entries(plate)) {
      if (q <= 0) continue;
      const food = PANTRY_FOODS.find((item) => item.id === id);
      if (!food) continue;
      const pt = food.portions[portionIdx[id] || 0];
      kcal += pt.kcal * q;
      p += pt.p * q;
      c += pt.c * q;
      f += pt.f * q;
      na += pt.na * q;
      k += pt.k * q;
      qty += q;
    }
    return { qty, kcal, p, c, f, na, k };
  });

  const activeFood = $derived<PantryFood | null>(
    activeItemId ? (PANTRY_FOODS.find((f) => f.id === activeItemId) ?? null) : null
  );

  function addPlate(id: string, delta: number) {
    plate = { ...plate, [id]: Math.max(0, (plate[id] || 0) + delta) };
  }

  function setPortion(id: string, idx: number) {
    portionIdx = { ...portionIdx, [id]: idx };
  }

  async function copyItemLink(id: string) {
    const url = `https://mdht.me/foods?item=${encodeURIComponent(id)}`;
    await copyTextReliably(url);
    toast = `Copied ${url.replace("https://", "")}`;
    setTimeout(() => { toast = null; }, 1800);
  }
</script>

<div class="fl-page">
  <header class="fl-head">
    <div class="fl-title-row">
      <div>
        <h1 class="fl-title">Foods</h1>
        <p class="fl-sub">
          {tab === "log"
            ? `${fmtShort(startIso)} – ${fmtShort(endIso)} · Africa/Cairo`
            : `${PANTRY_FOODS.length} staple items · tap + on any item to total a plate`}
        </p>
      </div>

      <div class="fl-nav-group">
        <div class="fl-seg" role="tablist" aria-label="Foods view">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "log"}
            class={`fl-seg-btn ${tab === "log" ? "active" : ""}`}
            onclick={() => { tab = "log"; }}
          >
            Log
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "pantry"}
            class={`fl-seg-btn ${tab === "pantry" ? "active" : ""}`}
            onclick={() => { tab = "pantry"; }}
          >
            Pantry
          </button>
        </div>

        {#if tab === "log"}
          <CopyLinkButton
            path={windowMode === "7d" ? "/foods/latest" : `/foods/latest?end=${endIso}&days=8`}
            label="Share 7d link"
          />
        {/if}
      </div>
    </div>
  </header>

  {#if tab === "log"}
    <FoodTimeline
      dates={activeDates}
      {allDays}
      title={windowMode === "7d" ? "Latest 7 days" : "Dec 25 – Jan 1 (8 days)"}
    />

    <div
      style="margin-top: 28px; padding-top: 18px; border-top: 1px solid var(--line); display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap"
    >
      <div class="fl-nav-group">
        <button
          type="button"
          class={`fl-btn ${windowMode === "7d" ? "active" : ""}`}
          onclick={() => { windowMode = "7d"; }}
        >
          Latest 7d
        </button>
        <button
          type="button"
          class={`fl-btn ${windowMode === "8d" ? "active" : ""}`}
          onclick={() => { windowMode = "8d"; }}
        >
          Full log (8d)
        </button>
      </div>

      <div class="fl-nav-group">
        <a class="fl-btn subtle" href="/foods/latest">Shareable 7d view ↗</a>
        <a class="fl-btn subtle" href="/days">Archive ({allDays.length}d) ↗</a>
      </div>
    </div>
  {:else}
    <div
      style="display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin-bottom: 18px"
    >
      <div class="fl-filter-row" style="margin-bottom: 0">
        {#each ["All", "Dairy", "Sweets", "Coffee", "Drinks"] as cat (cat)}
          <button
            type="button"
            class={`fl-pill ${category === cat ? "active" : ""}`}
            onclick={() => { category = cat; }}
          >
            {cat}
          </button>
        {/each}
      </div>

      <div class="fl-nav-group">
        <input
          type="search"
          class="fl-input"
          placeholder="Search pantry..."
          bind:value={search}
        />
        <div class="fl-seg">
          <button
            type="button"
            class={`fl-seg-btn ${pantryView === "grid" ? "active" : ""}`}
            onclick={() => { pantryView = "grid"; }}
          >
            Cards
          </button>
          <button
            type="button"
            class={`fl-seg-btn ${pantryView === "table" ? "active" : ""}`}
            onclick={() => { pantryView = "table"; }}
          >
            Table
          </button>
        </div>
      </div>
    </div>

    {#if pantryView === "grid"}
      <section class="fl-grid">
        {#each filteredPantry as food (food.id)}
          {@const pt = food.portions[portionIdx[food.id] || 0]}
          {@const qty = plate[food.id] || 0}
          <article class={`fl-card ${qty > 0 ? "in-plate" : ""}`}>
            <button
              type="button"
              class="fl-cover contain"
              style="cursor: pointer; border: 0; padding: 0; width: 100%; background: transparent"
              onclick={() => { activeItemId = food.id; }}
              aria-label={`Inspect ${food.brand} ${food.name}`}
            >
              <img src={food.image} alt={`${food.brand} ${food.name}`} loading="lazy" />
              <span class="fl-kcal-chip">{pt.kcal} kcal</span>
            </button>
            <div class="fl-card-body">
              <div
                role="button"
                tabindex="0"
                style="cursor: pointer"
                onclick={() => { activeItemId = food.id; }}
                onkeydown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    activeItemId = food.id;
                  }
                }}
              >
                <div class="fl-card-brand">{food.brand}</div>
                <h2 class="fl-card-title">{food.name}</h2>
                <div class="fl-card-ar">{food.ar}</div>
              </div>

              <div class="fl-prop-list">
                <div class="fl-prop-row">
                  <span class="fl-prop-key">Macros</span>
                  <span class="fl-prop-val">
                    <span style="color: var(--fl-good)">{fmtNum(pt.p)}g P</span> ·
                    {fmtNum(pt.c)}g C · {fmtNum(pt.f)}g F
                  </span>
                </div>
                <div class="fl-prop-row">
                  <span class="fl-prop-key">Na / K</span>
                  <span class="fl-prop-val">
                    {pt.na} mg · <span style="color: var(--fl-blue)">{pt.k} mg K</span>
                  </span>
                </div>
              </div>

              <div class="fl-props" style="justify-content: space-between">
                {#if food.portions.length > 1}
                  <div style="display: flex; gap: 4px">
                    {#each food.portions as po, idx (po.label)}
                      <button
                        type="button"
                        class={`fl-btn ${(portionIdx[food.id] || 0) === idx ? "active" : ""}`}
                        style="height: 24px; padding: 0 7px; font-size: 0.7rem"
                        onclick={() => setPortion(food.id, idx)}
                      >
                        {po.label.split(" (")[0]}
                      </button>
                    {/each}
                  </div>
                {:else}
                  <span style="font-size: 0.72rem; color: var(--muted)">{pt.label}</span>
                {/if}

                <div class="fl-stepper">
                  <button type="button" class="fl-step-btn" onclick={() => addPlate(food.id, -1)} aria-label="Remove one">
                    −
                  </button>
                  <span class="fl-step-qty">{qty}</span>
                  <button type="button" class="fl-step-btn" onclick={() => addPlate(food.id, 1)} aria-label="Add one">
                    +
                  </button>
                </div>
              </div>
            </div>
          </article>
        {/each}
      </section>
    {:else}
      <div class="fl-table-wrap">
        <table class="fl-table">
          <thead>
            <tr>
              <th>Item</th>
              <th>Serving</th>
              <th class="num">kcal</th>
              <th class="num">Protein</th>
              <th class="num">Carbs</th>
              <th class="num">Fat</th>
              <th class="num">Na</th>
              <th class="num">K</th>
              <th class="num">Plate</th>
            </tr>
          </thead>
          <tbody>
            {#each filteredPantry as food (food.id)}
              {@const pt = food.portions[portionIdx[food.id] || 0]}
              {@const qty = plate[food.id] || 0}
              <tr>
                <td style="cursor: pointer" onclick={() => { activeItemId = food.id; }}>
                  <div style="font-weight: 600">{food.brand} · {food.name}</div>
                </td>
                <td style="color: var(--muted)">{pt.label}</td>
                <td class="num" style="font-weight: 600">{pt.kcal}</td>
                <td class="num" style="color: var(--fl-good); font-weight: 600">{fmtNum(pt.p)}g</td>
                <td class="num">{fmtNum(pt.c)}g</td>
                <td class="num">{fmtNum(pt.f)}g</td>
                <td class="num">{pt.na} mg</td>
                <td class="num" style="color: var(--fl-blue)">{pt.k} mg</td>
                <td class="num">
                  <div class="fl-stepper">
                    <button type="button" class="fl-step-btn" onclick={() => addPlate(food.id, -1)}>−</button>
                    <span class="fl-step-qty">{qty}</span>
                    <button type="button" class="fl-step-btn" onclick={() => addPlate(food.id, 1)}>+</button>
                  </div>
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}

    {#if plateTotals.qty > 0}
      <div class="fl-plate-dock">
        <div class="fl-plate-nums">
          <strong>Plate ({plateTotals.qty} item{plateTotals.qty === 1 ? "" : "s"})</strong>
          <span>{Math.round(plateTotals.kcal)} kcal</span>
          <span style="color: var(--fl-good); font-weight: 600">{fmtNum(plateTotals.p)}g P</span>
          <span style="color: var(--muted)">{fmtNum(plateTotals.c)}g C · {fmtNum(plateTotals.f)}g F</span>
          <span style="color: var(--muted)">
            {Math.round(plateTotals.na)} mg Na ({Math.round((plateTotals.na / DV_NA) * 100)}%) ·
            {Math.round(plateTotals.k)} mg K
          </span>
        </div>
        <button type="button" class="fl-btn" onclick={() => { plate = {}; }}>Clear</button>
      </div>
    {/if}
  {/if}

  {#if activeFood}
    {@const pt = activeFood.portions[portionIdx[activeFood.id] || 0]}
    <div
      class="fl-modal-backdrop"
      role="dialog"
      aria-modal="true"
      tabindex="-1"
      onclick={(e) => {
        if (e.target === e.currentTarget) activeItemId = null;
      }}
      onkeydown={(e) => {
        if (e.key === "Escape") activeItemId = null;
      }}
    >
      <div class="fl-modal-card">
        <div
          style="display: flex; align-items: center; justify-content: space-between; padding: 12px 16px; border-bottom: 1px solid var(--line)"
        >
          <span style="font-size: 0.74rem; color: var(--muted); text-transform: uppercase; letter-spacing: 0.14em">
            {activeFood.brand}
          </span>
          <button type="button" class="fl-btn" onclick={() => { activeItemId = null; }}>Close</button>
        </div>
        <div class="fl-cover contain" style="aspect-ratio: 16 / 10">
          <img src={activeFood.image} alt={`${activeFood.brand} ${activeFood.name}`} />
        </div>
        <div class="fl-card-body" style="padding: 20px">
          <h2 style="margin: 0; font-size: 1.3rem">{activeFood.name}</h2>
          <div class="fl-card-ar">{activeFood.ar}</div>
          <div class="fl-prop-list" style="margin-top: 12px">
            <div class="fl-prop-row">
              <span class="fl-prop-key">Serving</span>
              <span class="fl-prop-val">{pt.label}</span>
            </div>
            <div class="fl-prop-row">
              <span class="fl-prop-key">Calories</span>
              <span class="fl-prop-val">{pt.kcal} kcal</span>
            </div>
            <div class="fl-prop-row">
              <span class="fl-prop-key">Macros</span>
              <span class="fl-prop-val">{fmtNum(pt.p)}g P · {fmtNum(pt.c)}g C · {fmtNum(pt.f)}g F</span>
            </div>
            <div class="fl-prop-row">
              <span class="fl-prop-key">Electrolytes</span>
              <span class="fl-prop-val">{pt.na} mg Na · {pt.k} mg K</span>
            </div>
          </div>
          <div class="fl-props" style="justify-content: space-between; margin-top: 16px">
            <button type="button" class="fl-btn primary" onclick={() => copyItemLink(activeFood.id)}>
              Copy item link
            </button>
            <div class="fl-stepper">
              <button type="button" class="fl-step-btn" onclick={() => addPlate(activeFood.id, -1)}>−</button>
              <span class="fl-step-qty">{plate[activeFood.id] || 0}</span>
              <button type="button" class="fl-step-btn" onclick={() => addPlate(activeFood.id, 1)}>+</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  {/if}

  {#if toast}
    <div class="fl-toast">{toast}</div>
  {/if}
</div>
