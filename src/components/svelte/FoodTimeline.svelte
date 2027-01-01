<script lang="ts">
  import { DAILY_TARGETS, type DailyFoodLog } from "@/lib/daily-food-baseline";
  import { DOW_SHORT, dateToPath, formatShortDate, parseIsoUtc } from "@/lib/core/date";
  import MealSankey from "./MealSankey.svelte";
  import MacroSequencer from "./MacroSequencer.svelte";

  interface Props {
    dates: string[];
    allDays: DailyFoodLog[];
    title?: string;
  }

  let { dates, allDays, title }: Props = $props();

  let selectedIso = $state<string | null>(null);

  function mealTimeSortKey(time: string, fallbackIndex: number): number {
    const t = time.trim().toLowerCase();
    const hhmm = t.match(/(\d{1,2}):(\d{2})/);
    if (hhmm) return Number(hhmm[1]) * 60 + Number(hhmm[2]);
    if (t.includes("dawn") || t.includes("فجر")) return 300;
    if (t.includes("morning") || t.includes("صبح")) return 540;
    if (t.includes("breakfast") || t.includes("فطار")) return 630;
    if (t.includes("noon")) return 720;
    if (t.includes("lunch") || t.includes("غداء")) return 870;
    if (t.includes("afternoon") || t.includes("cafe")) return 1020;
    if (t.includes("dinner") || t.includes("عشاء")) return 1170;
    if (t.includes("evening")) return 1230;
    return 1400 + fallbackIndex;
  }

  function statusInfo(status?: string): { label: string; dot: string; tag: string } {
    if (status === "on_track") return { label: "Complete", dot: "green", tag: "green" };
    if (status === "maintenance") return { label: "Maintenance", dot: "yellow", tag: "yellow" };
    if (status === "partial") return { label: "Partial", dot: "orange", tag: "orange" };
    if (status === "in_progress") return { label: "In progress", dot: "blue", tag: "blue" };
    return { label: "Not logged", dot: "gray", tag: "gray" };
  }

  const byDate = $derived(new Map(allDays.map((d) => [d.date, d])));

  const stats = $derived.by(() => {
    const logs = dates
      .map((iso) => byDate.get(iso))
      .filter((x): x is DailyFoodLog => Boolean(x && x.items.length > 0));
    const complete = logs.filter((d) => d.status === "on_track" || d.status === "maintenance");
    const basis = complete.length > 0 ? complete : logs;
    const avgKcal = basis.length
      ? Math.round(basis.reduce((a, d) => a + d.total_calories, 0) / basis.length)
      : 0;
    const avgProtein = basis.length
      ? Math.round(basis.reduce((a, d) => a + d.total_protein, 0) / basis.length)
      : 0;
    return {
      loggedCount: logs.length,
      completeCount: complete.length,
      partialCount: logs.filter((d) => d.status === "partial").length,
      inProgressCount: logs.filter((d) => d.status === "in_progress").length,
      avgKcal,
      avgProtein,
      deltaKcal: avgKcal - DAILY_TARGETS.calories_cap,
    };
  });

  const visibleDates = $derived(selectedIso ? [selectedIso] : [...dates].reverse());

  const sankeyLogs = $derived(
    visibleDates
      .map((iso) => byDate.get(iso))
      .filter((x): x is DailyFoodLog => Boolean(x && x.items.length > 0))
  );

  const sankeyScope = $derived(
    selectedIso
      ? `${formatShortDate(selectedIso)} · single-day flow from meals into protein & remaining kcal`
      : `Daily average across ${sankeyLogs.length} logged day${sankeyLogs.length === 1 ? "" : "s"} · tap a day above to inspect solo`
  );

  const sequencerLog = $derived<DailyFoodLog | null>(
    selectedIso
      ? (byDate.get(selectedIso) ?? null)
      : ([...dates]
          .reverse()
          .map((iso) => byDate.get(iso))
          .find((d): d is DailyFoodLog => Boolean(d && d.items.length > 0)) ?? null)
  );

  const maxBarKcal = $derived(
    Math.max(
      DAILY_TARGETS.calories_cap * 1.2,
      ...dates.map((iso) => byDate.get(iso)?.total_calories ?? 0)
    )
  );
  const maxBarProt = $derived(
    Math.max(
      DAILY_TARGETS.protein_g * 1.2,
      ...dates.map((iso) => byDate.get(iso)?.total_protein ?? 0)
    )
  );
</script>

<section class="fl-stat-strip">
  <div class="fl-stat-cell">
    <span class="fl-stat-label">
      {stats.completeCount > 0 ? "Complete Days Avg" : "Logged Avg"}
    </span>
    <span class="fl-stat-val">
      {stats.avgKcal ? `${stats.avgKcal.toLocaleString()} kcal` : "—"}
    </span>
    <span class="fl-stat-sub">
      {stats.avgKcal
        ? `${stats.deltaKcal <= 0 ? stats.deltaKcal : `+${stats.deltaKcal}`} vs ${DAILY_TARGETS.calories_cap.toLocaleString()} target`
        : `Target ${DAILY_TARGETS.calories_cap.toLocaleString()} kcal`}
    </span>
  </div>

  <div class="fl-stat-cell">
    <span class="fl-stat-label">
      {stats.completeCount > 0 ? "Complete Days Protein" : "Logged Protein Avg"}
    </span>
    <span class="fl-stat-val" style="color: var(--fl-good)">
      {stats.avgProtein ? `${stats.avgProtein}g` : "—"}
    </span>
    <span class="fl-stat-sub">
      Goal {DAILY_TARGETS.protein_g_min}–{DAILY_TARGETS.protein_g}g / day
    </span>
  </div>

  <div class="fl-stat-cell">
    <span class="fl-stat-label">Coverage</span>
    <span class="fl-stat-val">
      {stats.loggedCount} / {dates.length}
    </span>
    <span class="fl-stat-sub">
      {stats.completeCount} complete · {stats.partialCount} partial{stats.inProgressCount > 0 ? ` · ${stats.inProgressCount} active` : ""}
    </span>
  </div>
</section>

<section class="fl-rhythm-wrap">
  <div class="fl-rhythm-head">
    <span class="fl-rhythm-title">
      {title ?? `${dates.length}-day rhythm`} · tap a day to focus
    </span>
    {#if selectedIso}
      <button type="button" class="fl-btn subtle" onclick={() => { selectedIso = null; }}>
        Show all {dates.length} days
      </button>
    {:else}
      <span style="font-size: 0.72rem; color: var(--muted)">
        White = kcal · Green = protein · Dashed = target
      </span>
    {/if}
  </div>

  <div class={`fl-rhythm-grid ${dates.length === 8 ? "cols-8" : ""}`}>
    {#each dates as iso (iso)}
      {@const dt = new Date(parseIsoUtc(iso))}
      {@const log = byDate.get(iso) ?? null}
      {@const info = statusInfo(log?.status)}
      {@const kcal = log?.total_calories ?? 0}
      {@const prot = log?.total_protein ?? 0}
      {@const kcalH = kcal > 0 ? Math.max(8, Math.round((kcal / maxBarKcal) * 100)) : 0}
      {@const protH = prot > 0 ? Math.max(8, Math.round((prot / maxBarProt) * 100)) : 0}
      {@const isSelected = selectedIso === iso}
      {@const isPartial = log?.status === "partial" || log?.status === "in_progress"}
      {@const over = kcal > DAILY_TARGETS.calories_cap}

      <button
        type="button"
        class={`fl-rhythm-day ${isSelected ? "selected" : ""} ${!log ? "empty" : ""}`}
        onclick={() => { selectedIso = isSelected ? null : iso; }}
        aria-pressed={isSelected}
      >
        <span class="fl-rhythm-dow">{DOW_SHORT[dt.getUTCDay()]}</span>
        <span class="fl-rhythm-num">{dt.getUTCDate()}</span>

        <div class="fl-rhythm-bars">
          <span
            class="fl-rhythm-target-line"
            style={`bottom: ${Math.min(94, Math.round((DAILY_TARGETS.calories_cap / maxBarKcal) * 100))}%`}
          ></span>
          <span
            class={`fl-rhythm-col kcal ${over ? "over" : ""} ${isPartial ? "partial" : ""}`}
            style={`height: ${kcalH ? `${kcalH}%` : "3px"}`}
          ></span>
          <span
            class={`fl-rhythm-col prot ${isPartial ? "partial" : ""}`}
            style={`height: ${protH ? `${protH}%` : "3px"}`}
          ></span>
        </div>

        <span class="fl-rhythm-kcal">
          {kcal > 0 ? kcal.toLocaleString() : "—"}
        </span>
        <span class={`fl-rhythm-dot ${info.dot}`} title={info.label}></span>
      </button>
    {/each}
  </div>
</section>

<MacroSequencer log={sequencerLog} />

<MealSankey logs={sankeyLogs} scopeLabel={sankeyScope} />

<section class="fl-timeline">
  {#each visibleDates as iso (iso)}
    {@const log = byDate.get(iso) ?? null}
    {@const info = statusInfo(log?.status)}
    {@const kcal = log?.total_calories ?? 0}
    {@const prot = log?.total_protein ?? 0}
    {@const kcalPct = Math.min(100, Math.round((kcal / DAILY_TARGETS.calories_cap) * 100))}
    {@const protPct = Math.min(100, Math.round((prot / DAILY_TARGETS.protein_g) * 100))}
    {@const over = kcal > DAILY_TARGETS.calories_cap}

    <article class={`fl-tl-day ${log ? "" : "is-empty"}`}>
      <aside class="fl-tl-aside">
        <div class="fl-tl-date">
          <a href={dateToPath(iso)}>{formatShortDate(iso)}</a>
        </div>
        <div class="fl-tl-meta">
          <span class={`fl-tag ${info.tag}`}>{info.label}</span>
          {#if log?.date_confirmed === false}
            <span class="fl-tag yellow">Inferred</span>
          {/if}
        </div>

        {#if log}
          <div class="fl-tl-totals">
            <div class="fl-tl-meter">
              <div class="fl-tl-meter-row">
                <strong>{kcal.toLocaleString()} kcal</strong>
                <span>
                  {log.calories_min != null && log.calories_max != null && log.calories_min !== log.calories_max
                    ? `${log.calories_min}–${log.calories_max}`
                    : `/ ${DAILY_TARGETS.calories_cap}`}
                </span>
              </div>
              <div class="fl-track">
                <div class={`fl-fill ${over ? "over" : ""}`} style={`width: ${kcalPct}%`}></div>
              </div>
            </div>

            <div class="fl-tl-meter">
              <div class="fl-tl-meter-row">
                <strong style="color: var(--fl-good)">{prot}g protein</strong>
                <span>
                  {log.protein_min != null && log.protein_max != null && log.protein_min !== log.protein_max
                    ? `${log.protein_min}–${log.protein_max}g`
                    : `/ ${DAILY_TARGETS.protein_g}g`}
                </span>
              </div>
              <div class="fl-track">
                <div class="fl-fill good" style={`width: ${protPct}%`}></div>
              </div>
            </div>
          </div>
        {/if}
      </aside>

      <div>
        {#if log && log.items.length > 0}
          {@const sortedItems = [...log.items]
            .map((item, idx) => ({ item, idx }))
            .sort((a, b) => mealTimeSortKey(a.item.time, a.idx) - mealTimeSortKey(b.item.time, b.idx))}
          <div class="fl-tl-meals">
            {#each sortedItems as { item } (item.id)}
              <div class="fl-tl-meal">
                <span class="fl-tl-slot">{item.time || "Meal"}</span>
                <div>
                  <div class="fl-tl-item-title" dir="auto">{item.title}</div>
                  {#if item.note}
                    <div class="fl-tl-item-note" dir="auto">{item.note}</div>
                  {/if}
                </div>
                <div class="fl-tl-nums">
                  <div class="fl-tl-nums-main">
                    <span>{item.calories} kcal</span>
                    <span class="p">{item.protein_g}g P</span>
                  </div>
                  {#if item.calories_min != null && item.calories_max != null && item.calories_min !== item.calories_max}
                    <div class="fl-tl-nums-range">
                      {item.calories_min}–{item.calories_max} kcal
                    </div>
                  {/if}
                </div>
              </div>
            {/each}
          </div>
        {:else}
          <div style="font-size: 0.86rem; color: var(--muted); padding: 2px 0">
            No meals logged for this day.
          </div>
        {/if}
        {#if log?.notes}
          <p class="fl-tl-day-note">{log.notes}</p>
        {/if}
      </div>
    </article>
  {/each}
</section>
