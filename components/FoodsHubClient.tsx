"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { DAILY_TARGETS, type DailyFoodLog } from "@/lib/daily-food-baseline";
import { PANTRY_FOODS, type PantryFood } from "@/lib/pantry-foods";
import { CopyLinkButton } from "@/components/FoodLogClient";

const DV_NA = 2300;
const DV_K = 3400;

function fmtNum(v: number, decimals = 1): string {
  return Number.isInteger(v) ? String(v) : v.toFixed(decimals);
}

function fmtLongDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

function fmtShortDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

function dateToPath(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `/${y}/${m}/${d}`;
}

function statusMeta(status?: string): { id: string; label: string; tone: string } {
  if (status === "on_track") return { id: "complete", label: "Complete", tone: "green" };
  if (status === "maintenance") return { id: "complete", label: "Maintenance", tone: "yellow" };
  if (status === "partial") return { id: "partial", label: "Partial", tone: "orange" };
  if (status === "in_progress") return { id: "in_progress", label: "In progress", tone: "blue" };
  return { id: "not_logged", label: "Not logged", tone: "gray" };
}

interface FoodsHubClientProps {
  allDays: DailyFoodLog[];
  latest7Dates: string[];
  latest8Dates: string[];
  initialTab?: string;
  initialItem?: string;
}

export function FoodsHubClient({
  allDays,
  latest7Dates,
  latest8Dates,
  initialTab,
  initialItem,
}: FoodsHubClientProps) {
  const [tab, setTab] = useState<"week" | "pantry-grid" | "pantry-table">(() => {
    if (initialItem && PANTRY_FOODS.some((f) => f.id === initialItem)) return "pantry-grid";
    if (initialTab === "pantry" || initialTab === "gallery") return "pantry-grid";
    if (initialTab === "table") return "pantry-table";
    return "week";
  });

  // Week view state
  const [windowMode, setWindowMode] = useState<"7d" | "8d">("7d");
  const [weekFilter, setWeekFilter] = useState<"all" | "complete" | "partial" | "in_progress" | "not_logged">("all");
  const [weekOrder, setWeekOrder] = useState<"desc" | "asc">("desc");

  // Pantry view state
  const [category, setCategory] = useState<string>("All");
  const [search, setSearch] = useState<string>("");
  const [sort, setSort] = useState<string>("default");
  const [portionIdx, setPortionIdx] = useState<Record<string, number>>(() =>
    Object.fromEntries(PANTRY_FOODS.map((f) => [f.id, 0]))
  );
  const [plate, setPlate] = useState<Record<string, number>>({});
  const [activeItemId, setActiveItemId] = useState<string | null>(() =>
    initialItem && PANTRY_FOODS.some((f) => f.id === initialItem) ? initialItem : null
  );
  const [toast, setToast] = useState<string | null>(null);

  const byDate = useMemo(() => new Map(allDays.map((d) => [d.date, d])), [allDays]);
  const activeDates = windowMode === "7d" ? latest7Dates : latest8Dates;

  const weekRows = useMemo(() => {
    const base = activeDates.map((iso) => {
      const log = byDate.get(iso) ?? null;
      const meta = statusMeta(log?.status);
      return { iso, log, meta };
    });
    const filtered = base.filter((r) => weekFilter === "all" || r.meta.id === weekFilter);
    return weekOrder === "desc" ? [...filtered].reverse() : filtered;
  }, [activeDates, byDate, weekFilter, weekOrder]);

  const weekCounts = useMemo(() => {
    const counts = { all: activeDates.length, complete: 0, partial: 0, in_progress: 0, not_logged: 0 };
    for (const iso of activeDates) {
      const m = statusMeta(byDate.get(iso)?.status);
      counts[m.id as keyof typeof counts] += 1;
    }
    return counts;
  }, [activeDates, byDate]);

  const weekStats = useMemo(() => {
    const logs = activeDates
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
      avgKcal,
      avgProtein,
      deltaKcal: avgKcal - DAILY_TARGETS.calories_cap,
    };
  }, [activeDates, byDate]);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2000);
  }

  async function copyItemLink(id: string) {
    const url = `https://mdht.me/foods?item=${encodeURIComponent(id)}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast(`Copied ${url.replace("https://", "")}`);
    } catch {
      showToast(url);
    }
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setActiveItemId(null);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const getPortion = (food: PantryFood) => food.portions[portionIdx[food.id] || 0];

  const filteredPantry = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = PANTRY_FOODS.filter((f) => {
      if (category !== "All" && f.category !== category) return false;
      if (!q) return true;
      return (
        f.name.toLowerCase().includes(q) ||
        f.brand.toLowerCase().includes(q) ||
        f.ar.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q)
      );
    });
    if (sort !== "default") {
      list = [...list].sort((a, b) => {
        const pa = a.portions[portionIdx[a.id] || 0];
        const pb = b.portions[portionIdx[b.id] || 0];
        if (sort === "kcal-asc") return pa.kcal - pb.kcal;
        if (sort === "kcal-desc") return pb.kcal - pa.kcal;
        if (sort === "protein-desc") return pb.p - pa.p;
        if (sort === "na-asc") return pa.na - pb.na;
        if (sort === "k-desc") return pb.k - pa.k;
        return 0;
      });
    }
    return list;
  }, [category, search, sort, portionIdx]);

  const pantrySummary = useMemo(() => {
    const plateEntries = Object.entries(plate).filter(([, q]) => q > 0);
    const usingPlate = plateEntries.length > 0;
    const list = usingPlate
      ? plateEntries
          .map(([id, qty]) => ({ food: PANTRY_FOODS.find((f) => f.id === id)!, qty }))
          .filter((x) => Boolean(x.food))
      : filteredPantry.map((food) => ({ food, qty: 1 }));

    let kcal = 0, p = 0, c = 0, sugar = 0, fiber = 0, f = 0, na = 0, k = 0, totalQty = 0;
    for (const { food, qty } of list) {
      const pt = food.portions[portionIdx[food.id] || 0];
      kcal += pt.kcal * qty;
      p += pt.p * qty;
      c += pt.c * qty;
      sugar += pt.sugar * qty;
      fiber += pt.fiber * qty;
      f += pt.f * qty;
      na += pt.na * qty;
      k += pt.k * qty;
      totalQty += qty;
    }
    return { usingPlate, totalQty, kcal, p, c, sugar, fiber, f, na, k };
  }, [plate, filteredPantry, portionIdx]);

  const activeFood = activeItemId ? PANTRY_FOODS.find((f) => f.id === activeItemId) ?? null : null;
  const startIso = activeDates[0];
  const endIso = activeDates[activeDates.length - 1];
  const shareWeekPath = windowMode === "7d" ? "/foods/latest" : `/foods/latest?end=${endIso}&days=8`;

  return (
    <div className="fl-page">
      <div className="fl-topbar">
        <div className="fl-crumbs">
          <Link href="/">mdht.me</Link>
          <span className="sep">/</span>
          <span className="cur">Foods</span>
        </div>

        <div className="fl-nav-group">
          <CopyLinkButton path="/foods/latest" label="Share latest 7 days" />
          <Link className="fl-btn" href="/foods/latest">Latest 7d page</Link>
          <Link className="fl-btn" href="/this-week">This week</Link>
          <Link className="fl-btn" href="/days">All days</Link>
          <Link className="fl-btn" href="/weight">Weight</Link>
        </div>
      </div>

      <header className="fl-head">
        <div className="fl-title-row">
          <h1 className="fl-title">Foods</h1>
          <span className="fl-tag gray">
            {fmtShortDate(startIso)} – {fmtShortDate(endIso)}
          </span>
        </div>
        <p className="fl-sub">
          Daily food tracking ({DAILY_TARGETS.calories_cap.toLocaleString()} kcal ·{" "}
          {DAILY_TARGETS.protein_g_min}–{DAILY_TARGETS.protein_g}g protein) and personal pantry macros.
          Share <Link href="/foods/latest" style={{ color: "var(--ink)", textDecoration: "underline" }}>mdht.me/foods/latest</Link> for the rolling 7-day log.
        </p>
      </header>

      {tab === "week" ? (
        <section className="fl-callout">
          <div className="fl-callout-head">
            <div className="fl-callout-title">
              <strong>{windowMode === "7d" ? "Latest 7 days" : "Full log window (8 days)"}</strong> ·{" "}
              {fmtShortDate(startIso)} – {fmtShortDate(endIso)} (Africa/Cairo)
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              <button
                type="button"
                className={`fl-btn ${windowMode === "7d" ? "active" : ""}`}
                onClick={() => setWindowMode("7d")}
              >
                Latest 7 days
              </button>
              <button
                type="button"
                className={`fl-btn ${windowMode === "8d" ? "active" : ""}`}
                onClick={() => setWindowMode("8d")}
              >
                Dec 25 – Jan 1 (8d)
              </button>
              <CopyLinkButton path={shareWeekPath} label="Copy share link" />
            </div>
          </div>

          <div className="fl-metrics">
            <div className="fl-metric">
              <small>{weekStats.completeCount > 0 ? "Complete Days Avg" : "Logged Avg"}</small>
              <strong>{weekStats.avgKcal.toLocaleString()} kcal</strong>
              <span className="fl-m-sub">
                {weekStats.avgKcal
                  ? `${weekStats.deltaKcal <= 0 ? weekStats.deltaKcal : `+${weekStats.deltaKcal}`} vs ${DAILY_TARGETS.calories_cap} target`
                  : `Target ${DAILY_TARGETS.calories_cap} kcal`}
              </span>
            </div>
            <div className="fl-metric">
              <small>{weekStats.completeCount > 0 ? "Complete Protein Avg" : "Protein Avg"}</small>
              <strong style={{ color: "var(--fl-good)" }}>{weekStats.avgProtein}g</strong>
              <span className="fl-m-sub">
                Goal {DAILY_TARGETS.protein_g_min}–{DAILY_TARGETS.protein_g}g
              </span>
            </div>
            <div className="fl-metric">
              <small>Complete Days</small>
              <strong style={{ color: "var(--fl-good)" }}>{weekCounts.complete}</strong>
              <span className="fl-m-sub">Full-day logs</span>
            </div>
            <div className="fl-metric">
              <small>Partial / Active</small>
              <strong style={{ color: "var(--fl-orange)" }}>
                {weekCounts.partial} / {weekCounts.in_progress}
              </strong>
              <span className="fl-m-sub">
                {weekCounts.partial} partial · {weekCounts.in_progress} today
              </span>
            </div>
            <div className="fl-metric">
              <small>Not Logged</small>
              <strong>{weekCounts.not_logged}</strong>
              <span className="fl-m-sub">
                {weekStats.loggedCount} / {activeDates.length} logged
              </span>
            </div>
          </div>
        </section>
      ) : (
        <section className="fl-callout">
          <div className="fl-callout-head">
            <div className="fl-callout-title">
              {pantrySummary.usingPlate ? (
                <>
                  Plate total (<strong>{pantrySummary.totalQty}</strong> item
                  {pantrySummary.totalQty === 1 ? "" : "s"})
                </>
              ) : (
                <>
                  Showing <strong>{filteredPantry.length}</strong> pantry staples · click{" "}
                  <strong>+</strong> to total a plate
                </>
              )}
            </div>
            {pantrySummary.usingPlate && (
              <button type="button" className="fl-btn" onClick={() => setPlate({})}>
                Clear plate
              </button>
            )}
          </div>
          <div className="fl-metrics cols-6">
            <div className="fl-metric">
              <small>Calories</small>
              <strong>{Math.round(pantrySummary.kcal).toLocaleString()}</strong>
              <span className="fl-m-sub">kcal</span>
            </div>
            <div className="fl-metric">
              <small>Protein</small>
              <strong style={{ color: "var(--fl-good)" }}>{fmtNum(pantrySummary.p)}g</strong>
              <span className="fl-m-sub">
                {pantrySummary.kcal > 0 ? Math.round(((pantrySummary.p * 4) / pantrySummary.kcal) * 100) : 0}% kcal
              </span>
            </div>
            <div className="fl-metric">
              <small>Carbs</small>
              <strong style={{ color: "var(--fl-warn)" }}>{fmtNum(pantrySummary.c)}g</strong>
              <span className="fl-m-sub">{fmtNum(pantrySummary.sugar)}g sugar</span>
            </div>
            <div className="fl-metric">
              <small>Fat</small>
              <strong style={{ color: "var(--fl-orange)" }}>{fmtNum(pantrySummary.f)}g</strong>
              <span className="fl-m-sub">{fmtNum(pantrySummary.fiber)}g fiber</span>
            </div>
            <div className="fl-metric">
              <small>Sodium</small>
              <strong style={{ color: "var(--fl-orange)" }}>{Math.round(pantrySummary.na)} mg</strong>
              <span className="fl-m-sub">{Math.round((pantrySummary.na / DV_NA) * 100)}% DV</span>
            </div>
            <div className="fl-metric">
              <small>Potassium</small>
              <strong style={{ color: "var(--fl-blue)" }}>{Math.round(pantrySummary.k)} mg</strong>
              <span className="fl-m-sub">
                K:Na {pantrySummary.na > 0 ? `${(pantrySummary.k / pantrySummary.na).toFixed(1)}:1` : "—"}
              </span>
            </div>
          </div>
        </section>
      )}

      <section className="fl-tabs-bar">
        <div className="fl-tabs">
          <button
            type="button"
            className={`fl-tab ${tab === "week" ? "active" : ""}`}
            onClick={() => setTab("week")}
          >
            This Week
          </button>
          <button
            type="button"
            className={`fl-tab ${tab === "pantry-grid" ? "active" : ""}`}
            onClick={() => setTab("pantry-grid")}
          >
            Pantry Gallery
          </button>
          <button
            type="button"
            className={`fl-tab ${tab === "pantry-table" ? "active" : ""}`}
            onClick={() => setTab("pantry-table")}
          >
            Pantry Table
          </button>
        </div>

        {tab === "week" ? (
          <div className="fl-tools">
            <select
              className="fl-select"
              value={weekOrder}
              onChange={(e) => setWeekOrder(e.target.value as "desc" | "asc")}
              aria-label="Order days"
            >
              <option value="desc">Newest first</option>
              <option value="asc">Chronological</option>
            </select>
          </div>
        ) : (
          <div className="fl-tools">
            <input
              type="search"
              className="fl-input"
              placeholder="Filter name, brand, Arabic..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              className="fl-select"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label="Sort pantry"
            >
              <option value="default">Sort: Added</option>
              <option value="kcal-asc">Calories: Low to High</option>
              <option value="kcal-desc">Calories: High to Low</option>
              <option value="protein-desc">Protein: High to Low</option>
              <option value="na-asc">Sodium: Low to High</option>
              <option value="k-desc">Potassium: High to Low</option>
            </select>
          </div>
        )}
      </section>

      {tab === "week" ? (
        <>
          <div className="fl-filter-row">
            {(
              [
                ["all", "All days"],
                ["complete", "Complete"],
                ["partial", "Partial"],
                ["in_progress", "In progress"],
                ["not_logged", "Not logged"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={`fl-pill ${weekFilter === id ? "active" : ""}`}
                onClick={() => setWeekFilter(id)}
              >
                {label} <span className="cnt">{weekCounts[id]}</span>
              </button>
            ))}
          </div>

          <section className="fl-week-grid">
            {weekRows.map(({ iso, log, meta }) => {
              const kcal = log?.total_calories ?? 0;
              const prot = log?.total_protein ?? 0;
              const kcalPct = Math.min(100, Math.round((kcal / DAILY_TARGETS.calories_cap) * 100));
              const protPct = Math.min(100, Math.round((prot / DAILY_TARGETS.protein_g) * 100));
              const overCap = kcal > DAILY_TARGETS.calories_cap;

              return (
                <article key={iso} className={`fl-day-card ${log ? "" : "empty"}`}>
                  <div className="fl-day-body">
                    <div className="fl-day-head">
                      <div>
                        <div className="fl-day-name">
                          <Link href={dateToPath(iso)}>{fmtLongDate(iso)}</Link>
                        </div>
                        <div className="fl-day-url">
                          <Link href={dateToPath(iso)}>{dateToPath(iso)}</Link>
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        <span className={`fl-tag ${meta.tone}`}>{meta.label}</span>
                        {log?.date_confirmed === false && (
                          <span className="fl-tag yellow">Date inferred</span>
                        )}
                      </div>
                    </div>

                    <div className="fl-bars">
                      <div className="fl-bar-box">
                        <div className="fl-bar-top">
                          <span>Calories</span>
                          <strong>
                            {kcal.toLocaleString()}{" "}
                            <span style={{ fontSize: "0.72rem", fontWeight: 400, color: "var(--muted)" }}>
                              / {DAILY_TARGETS.calories_cap.toLocaleString()}
                            </span>
                          </strong>
                        </div>
                        <div className="fl-track">
                          <div className={`fl-fill ${overCap ? "over" : ""}`} style={{ width: `${kcalPct}%` }} />
                        </div>
                        <div className="fl-bar-range">
                          {log?.calories_min != null &&
                          log?.calories_max != null &&
                          log.calories_min !== log.calories_max
                            ? `Range ${log.calories_min.toLocaleString()}–${log.calories_max.toLocaleString()} kcal`
                            : `${kcalPct}% of target`}
                        </div>
                      </div>

                      <div className="fl-bar-box">
                        <div className="fl-bar-top">
                          <span>Protein</span>
                          <strong style={{ color: "var(--fl-good)" }}>
                            {prot}g{" "}
                            <span style={{ fontSize: "0.72rem", fontWeight: 400, color: "var(--muted)" }}>
                              / {DAILY_TARGETS.protein_g}g
                            </span>
                          </strong>
                        </div>
                        <div className="fl-track">
                          <div className="fl-fill good" style={{ width: `${protPct}%` }} />
                        </div>
                        <div className="fl-bar-range">
                          {log?.protein_min != null &&
                          log?.protein_max != null &&
                          log.protein_min !== log.protein_max
                            ? `Range ${log.protein_min}–${log.protein_max}g`
                            : `Min ${DAILY_TARGETS.protein_g_min}g`}
                        </div>
                      </div>
                    </div>

                    {log && log.items.length > 0 ? (
                      <div className="fl-meal-list">
                        {log.items.map((item) => (
                          <div key={item.id} className="fl-meal-row">
                            <div className="fl-meal-left">
                              {item.time && <div className="fl-meal-slot">{item.time}</div>}
                              <div className="fl-meal-title">{item.title}</div>
                              {item.note && <div className="fl-meal-note">{item.note}</div>}
                            </div>
                            <div className="fl-meal-nums">
                              <div className="fl-meal-kcal">{item.calories} kcal</div>
                              <div className="fl-meal-prot">{item.protein_g}g P</div>
                              {item.calories_min != null &&
                                item.calories_max != null &&
                                item.calories_min !== item.calories_max && (
                                  <div className="fl-meal-range">
                                    {item.calories_min}–{item.calories_max}
                                  </div>
                                )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="fl-card-note" style={{ padding: "12px 0", textAlign: "center" }}>
                        No food or drink logs recorded for this date.
                      </p>
                    )}

                    {log?.notes && (
                      <div className="fl-note-bar" style={{ marginTop: "auto" }}>
                        {log.notes}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </section>
        </>
      ) : (
        <>
          <div className="fl-filter-row">
            {["All", "Dairy", "Sweets", "Coffee", "Drinks"].map((cat) => {
              const cnt =
                cat === "All"
                  ? PANTRY_FOODS.length
                  : PANTRY_FOODS.filter((f) => f.category === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  className={`fl-pill ${category === cat ? "active" : ""}`}
                  onClick={() => setCategory(cat)}
                >
                  {cat} <span className="cnt">{cnt}</span>
                </button>
              );
            })}
          </div>

          {tab === "pantry-grid" ? (
            <section className="fl-grid">
              {filteredPantry.map((food) => {
                const pt = getPortion(food);
                const qty = plate[food.id] || 0;
                return (
                  <article key={food.id} className={`fl-card ${qty > 0 ? "in-plate" : ""}`}>
                    <div
                      className="fl-cover contain"
                      style={{ cursor: "pointer" }}
                      onClick={() => setActiveItemId(food.id)}
                    >
                      <img src={food.image} alt={`${food.brand} ${food.name}`} loading="lazy" />
                      <span className="fl-kcal-chip">{pt.kcal} kcal</span>
                    </div>
                    <div className="fl-card-body">
                      <div style={{ cursor: "pointer" }} onClick={() => setActiveItemId(food.id)}>
                        <div className="fl-card-brand">{food.brand}</div>
                        <h2 className="fl-card-title">{food.name}</h2>
                        <div className="fl-card-ar">{food.ar}</div>
                      </div>

                      <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                        <span className="fl-tag gray">{food.category}</span>
                        {food.badges.map((b) => (
                          <span key={b.text} className={`fl-tag ${b.tone}`}>
                            {b.text}
                          </span>
                        ))}
                      </div>

                      <div className="fl-prop-list">
                        <div className="fl-prop-row">
                          <span className="fl-prop-key">Macros</span>
                          <span className="fl-prop-val">
                            <span style={{ color: "var(--fl-good)" }}>{fmtNum(pt.p)}g P</span> ·{" "}
                            <span style={{ color: "var(--fl-warn)" }}>{fmtNum(pt.c)}g C</span> ·{" "}
                            <span style={{ color: "var(--fl-orange)" }}>{fmtNum(pt.f)}g F</span>
                          </span>
                        </div>
                        <div className="fl-prop-row">
                          <span className="fl-prop-key">Na / K</span>
                          <span className="fl-prop-val">
                            {pt.na} mg · <span style={{ color: "var(--fl-blue)" }}>{pt.k} mg K</span>
                          </span>
                        </div>
                      </div>

                      <div className="fl-props" style={{ justifyContent: "space-between" }}>
                        {food.portions.length > 1 ? (
                          <div style={{ display: "flex", gap: 4 }}>
                            {food.portions.map((po, idx) => (
                              <button
                                key={po.label}
                                type="button"
                                className={`fl-btn ${(portionIdx[food.id] || 0) === idx ? "active" : ""}`}
                                style={{ height: 24, padding: "0 7px", fontSize: "0.7rem" }}
                                onClick={() => setPortionIdx((prev) => ({ ...prev, [food.id]: idx }))}
                              >
                                {po.label.split(" (")[0]}
                              </button>
                            ))}
                          </div>
                        ) : (
                          <span style={{ fontSize: "0.72rem", color: "var(--muted)" }}>{pt.label}</span>
                        )}

                        <div className="fl-stepper">
                          <button
                            type="button"
                            className="fl-step-btn"
                            onClick={() =>
                              setPlate((prev) => ({ ...prev, [food.id]: Math.max(0, (prev[food.id] || 0) - 1) }))
                            }
                            aria-label="Remove one"
                          >
                            −
                          </button>
                          <span className="fl-step-qty">{qty}</span>
                          <button
                            type="button"
                            className="fl-step-btn"
                            onClick={() => setPlate((prev) => ({ ...prev, [food.id]: (prev[food.id] || 0) + 1 }))}
                            aria-label="Add one"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </section>
          ) : (
            <div className="fl-table-wrap">
              <table className="fl-table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Category</th>
                    <th>Serving</th>
                    <th className="num">kcal</th>
                    <th className="num">Protein</th>
                    <th className="num">Carbs</th>
                    <th className="num">Fat</th>
                    <th className="num">Na</th>
                    <th className="num">K</th>
                    <th className="num">Plate</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPantry.map((food) => {
                    const pt = getPortion(food);
                    const qty = plate[food.id] || 0;
                    return (
                      <tr key={food.id}>
                        <td style={{ cursor: "pointer" }} onClick={() => setActiveItemId(food.id)}>
                          <div style={{ fontWeight: 600 }}>
                            {food.brand} · {food.name}
                          </div>
                          <div style={{ fontSize: "0.72rem", color: "var(--muted)" }}>{food.ar}</div>
                        </td>
                        <td>
                          <span className="fl-tag gray">{food.category}</span>
                        </td>
                        <td style={{ color: "var(--muted)" }}>{pt.label}</td>
                        <td className="num" style={{ fontWeight: 600 }}>{pt.kcal}</td>
                        <td className="num" style={{ color: "var(--fl-good)", fontWeight: 600 }}>{fmtNum(pt.p)}g</td>
                        <td className="num">{fmtNum(pt.c)}g</td>
                        <td className="num">{fmtNum(pt.f)}g</td>
                        <td className="num">{pt.na} mg</td>
                        <td className="num" style={{ color: "var(--fl-blue)" }}>{pt.k} mg</td>
                        <td className="num">
                          <div className="fl-stepper">
                            <button
                              type="button"
                              className="fl-step-btn"
                              onClick={() =>
                                setPlate((prev) => ({ ...prev, [food.id]: Math.max(0, (prev[food.id] || 0) - 1) }))
                              }
                            >
                              −
                            </button>
                            <span className="fl-step-qty">{qty}</span>
                            <button
                              type="button"
                              className="fl-step-btn"
                              onClick={() => setPlate((prev) => ({ ...prev, [food.id]: (prev[food.id] || 0) + 1 }))}
                            >
                              +
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {activeFood && (
        <div
          className="fl-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveItemId(null);
          }}
        >
          <div className="fl-modal-card">
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "12px 16px",
                borderBottom: "1px solid var(--line)",
              }}
            >
              <span style={{ fontSize: "0.78rem", color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.1em" }}>
                Foods / {activeFood.brand}
              </span>
              <button type="button" className="fl-btn" onClick={() => setActiveItemId(null)}>
                Close
              </button>
            </div>
            <div className="fl-cover contain" style={{ aspectRatio: "16 / 10" }}>
              <img src={activeFood.image} alt={`${activeFood.brand} ${activeFood.name}`} />
            </div>
            <div className="fl-card-body" style={{ padding: 20 }}>
              <h2 style={{ margin: 0, fontSize: "1.35rem" }}>{activeFood.name}</h2>
              <div className="fl-card-ar">{activeFood.ar}</div>
              {(() => {
                const pt = getPortion(activeFood);
                return (
                  <div className="fl-prop-list" style={{ marginTop: 12 }}>
                    <div className="fl-prop-row">
                      <span className="fl-prop-key">Serving</span>
                      <span className="fl-prop-val">{pt.label}</span>
                    </div>
                    <div className="fl-prop-row">
                      <span className="fl-prop-key">Calories</span>
                      <span className="fl-prop-val">{pt.kcal} kcal</span>
                    </div>
                    <div className="fl-prop-row">
                      <span className="fl-prop-key">Protein / Carbs / Fat</span>
                      <span className="fl-prop-val">
                        {fmtNum(pt.p)}g P · {fmtNum(pt.c)}g C · {fmtNum(pt.f)}g F
                      </span>
                    </div>
                    <div className="fl-prop-row">
                      <span className="fl-prop-key">Sodium / Potassium</span>
                      <span className="fl-prop-val">
                        {pt.na} mg Na · {pt.k} mg K
                      </span>
                    </div>
                    <div className="fl-prop-row">
                      <span className="fl-prop-key">Notes</span>
                      <span className="fl-prop-val" style={{ color: "var(--muted)", fontWeight: 400 }}>
                        {activeFood.note}
                      </span>
                    </div>
                  </div>
                );
              })()}
              <div className="fl-props" style={{ justifyContent: "space-between", marginTop: 16 }}>
                <button type="button" className="fl-btn active" onClick={() => copyItemLink(activeFood.id)}>
                  Copy share link
                </button>
                <div className="fl-stepper">
                  <button
                    type="button"
                    className="fl-step-btn"
                    onClick={() =>
                      setPlate((prev) => ({
                        ...prev,
                        [activeFood.id]: Math.max(0, (prev[activeFood.id] || 0) - 1),
                      }))
                    }
                  >
                    −
                  </button>
                  <span className="fl-step-qty">{plate[activeFood.id] || 0}</span>
                  <button
                    type="button"
                    className="fl-step-btn"
                    onClick={() =>
                      setPlate((prev) => ({ ...prev, [activeFood.id]: (prev[activeFood.id] || 0) + 1 }))
                    }
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="fl-toast">{toast}</div>}
    </div>
  );
}
