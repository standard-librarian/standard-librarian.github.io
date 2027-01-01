"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { DailyFoodLog } from "@/lib/daily-food-baseline";
import { PANTRY_FOODS, type PantryFood } from "@/lib/pantry-foods";
import { CopyLinkButton } from "@/components/FoodLogClient";
import { FoodTimelineView } from "@/components/FoodTimelineView";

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
  const [tab, setTab] = useState<"log" | "pantry">(() => {
    if (initialItem && PANTRY_FOODS.some((f) => f.id === initialItem)) return "pantry";
    if (initialTab === "pantry" || initialTab === "gallery" || initialTab === "table") return "pantry";
    return "log";
  });

  const [windowMode, setWindowMode] = useState<"7d" | "8d">("7d");
  const [pantryView, setPantryView] = useState<"grid" | "table">(
    initialTab === "table" ? "table" : "grid"
  );
  const [category, setCategory] = useState<string>("All");
  const [search, setSearch] = useState<string>("");
  const [portionIdx, setPortionIdx] = useState<Record<string, number>>(() =>
    Object.fromEntries(PANTRY_FOODS.map((f) => [f.id, 0]))
  );
  const [plate, setPlate] = useState<Record<string, number>>({});
  const [activeItemId, setActiveItemId] = useState<string | null>(() =>
    initialItem && PANTRY_FOODS.some((f) => f.id === initialItem) ? initialItem : null
  );
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setActiveItemId(null);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const activeDates = windowMode === "7d" ? latest7Dates : latest8Dates;
  const startIso = activeDates[0];
  const endIso = activeDates[activeDates.length - 1];

  const filteredPantry = useMemo(() => {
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
  }, [category, search]);

  const plateTotals = useMemo(() => {
    const entries = Object.entries(plate).filter(([, q]) => q > 0);
    let kcal = 0, p = 0, c = 0, f = 0, na = 0, k = 0, qty = 0;
    for (const [id, q] of entries) {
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
  }, [plate, portionIdx]);

  const activeFood: PantryFood | null = activeItemId
    ? PANTRY_FOODS.find((f) => f.id === activeItemId) ?? null
    : null;

  async function copyItemLink(id: string) {
    const url = `https://mdht.me/foods?item=${encodeURIComponent(id)}`;
    try {
      await navigator.clipboard.writeText(url);
      setToast(`Copied ${url.replace("https://", "")}`);
    } catch {
      setToast(url);
    }
    setTimeout(() => setToast(null), 1800);
  }

  return (
    <div className="fl-page">
      {/* Calm editorial header with 1 segmented switcher + 1 primary share action */}
      <header className="fl-head">
        <div className="fl-title-row">
          <div>
            <h1 className="fl-title">Foods</h1>
            <p className="fl-sub">
              {tab === "log"
                ? `${fmtShort(startIso)} – ${fmtShort(endIso)} · Africa/Cairo`
                : `${PANTRY_FOODS.length} staple items · tap + on any item to total a plate`}
            </p>
          </div>

          <div className="fl-nav-group">
            <div className="fl-seg" role="tablist" aria-label="Foods view">
              <button
                type="button"
                role="tab"
                aria-selected={tab === "log"}
                className={`fl-seg-btn ${tab === "log" ? "active" : ""}`}
                onClick={() => setTab("log")}
              >
                Log
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === "pantry"}
                className={`fl-seg-btn ${tab === "pantry" ? "active" : ""}`}
                onClick={() => setTab("pantry")}
              >
                Pantry
              </button>
            </div>

            {tab === "log" && (
              <CopyLinkButton
                path={windowMode === "7d" ? "/foods/latest" : `/foods/latest?end=${endIso}&days=8`}
                label="Share 7d link"
              />
            )}
          </div>
        </div>
      </header>

      {tab === "log" ? (
        <>
          <FoodTimelineView
            dates={activeDates}
            allDays={allDays}
            title={windowMode === "7d" ? "Latest 7 days" : "Dec 25 – Jan 1 (8 days)"}
          />

          <div
            style={{
              marginTop: 28,
              paddingTop: 18,
              borderTop: "1px solid var(--line)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              flexWrap: "wrap",
            }}
          >
            <div className="fl-nav-group">
              <button
                type="button"
                className={`fl-btn ${windowMode === "7d" ? "active" : ""}`}
                onClick={() => setWindowMode("7d")}
              >
                Latest 7d
              </button>
              <button
                type="button"
                className={`fl-btn ${windowMode === "8d" ? "active" : ""}`}
                onClick={() => setWindowMode("8d")}
              >
                Full log (8d)
              </button>
            </div>

            <div className="fl-nav-group">
              <Link className="fl-btn subtle" href="/foods/latest">
                Shareable 7d view ↗
              </Link>
              <Link className="fl-btn subtle" href="/days">
                Archive ({allDays.length}d) ↗
              </Link>
            </div>
          </div>
        </>
      ) : (
        <>
          {/* Clean single-row pantry controls */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
              flexWrap: "wrap",
              marginBottom: 18,
            }}
          >
            <div className="fl-filter-row" style={{ marginBottom: 0 }}>
              {["All", "Dairy", "Sweets", "Coffee", "Drinks"].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`fl-pill ${category === cat ? "active" : ""}`}
                  onClick={() => setCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="fl-nav-group">
              <input
                type="search"
                className="fl-input"
                placeholder="Search pantry..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <div className="fl-seg">
                <button
                  type="button"
                  className={`fl-seg-btn ${pantryView === "grid" ? "active" : ""}`}
                  onClick={() => setPantryView("grid")}
                >
                  Cards
                </button>
                <button
                  type="button"
                  className={`fl-seg-btn ${pantryView === "table" ? "active" : ""}`}
                  onClick={() => setPantryView("table")}
                >
                  Table
                </button>
              </div>
            </div>
          </div>

          {pantryView === "grid" ? (
            <section className="fl-grid">
              {filteredPantry.map((food) => {
                const pt = food.portions[portionIdx[food.id] || 0];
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

                      <div className="fl-prop-list">
                        <div className="fl-prop-row">
                          <span className="fl-prop-key">Macros</span>
                          <span className="fl-prop-val">
                            <span style={{ color: "var(--fl-good)" }}>{fmtNum(pt.p)}g P</span> ·{" "}
                            {fmtNum(pt.c)}g C · {fmtNum(pt.f)}g F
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
                              setPlate((prev) => ({
                                ...prev,
                                [food.id]: Math.max(0, (prev[food.id] || 0) - 1),
                              }))
                            }
                            aria-label="Remove one"
                          >
                            −
                          </button>
                          <span className="fl-step-qty">{qty}</span>
                          <button
                            type="button"
                            className="fl-step-btn"
                            onClick={() =>
                              setPlate((prev) => ({ ...prev, [food.id]: (prev[food.id] || 0) + 1 }))
                            }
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
                    const pt = food.portions[portionIdx[food.id] || 0];
                    const qty = plate[food.id] || 0;
                    return (
                      <tr key={food.id}>
                        <td style={{ cursor: "pointer" }} onClick={() => setActiveItemId(food.id)}>
                          <div style={{ fontWeight: 600 }}>
                            {food.brand} · {food.name}
                          </div>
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
                                setPlate((prev) => ({
                                  ...prev,
                                  [food.id]: Math.max(0, (prev[food.id] || 0) - 1),
                                }))
                              }
                            >
                              −
                            </button>
                            <span className="fl-step-qty">{qty}</span>
                            <button
                              type="button"
                              className="fl-step-btn"
                              onClick={() =>
                                setPlate((prev) => ({ ...prev, [food.id]: (prev[food.id] || 0) + 1 }))
                              }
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

          {/* Floating Plate Dock — ONLY renders when you actually build a plate */}
          {plateTotals.qty > 0 && (
            <div className="fl-plate-dock">
              <div className="fl-plate-nums">
                <strong>
                  Plate ({plateTotals.qty} item{plateTotals.qty === 1 ? "" : "s"})
                </strong>
                <span>{Math.round(plateTotals.kcal)} kcal</span>
                <span style={{ color: "var(--fl-good)", fontWeight: 600 }}>
                  {fmtNum(plateTotals.p)}g P
                </span>
                <span style={{ color: "var(--muted)" }}>
                  {fmtNum(plateTotals.c)}g C · {fmtNum(plateTotals.f)}g F
                </span>
                <span style={{ color: "var(--muted)" }}>
                  {Math.round(plateTotals.na)} mg Na ({Math.round((plateTotals.na / DV_NA) * 100)}%) ·{" "}
                  {Math.round(plateTotals.k)} mg K
                </span>
              </div>
              <button type="button" className="fl-btn" onClick={() => setPlate({})}>
                Clear
              </button>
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
              <span style={{ fontSize: "0.74rem", color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.14em" }}>
                {activeFood.brand}
              </span>
              <button type="button" className="fl-btn" onClick={() => setActiveItemId(null)}>
                Close
              </button>
            </div>
            <div className="fl-cover contain" style={{ aspectRatio: "16 / 10" }}>
              <img src={activeFood.image} alt={`${activeFood.brand} ${activeFood.name}`} />
            </div>
            <div className="fl-card-body" style={{ padding: 20 }}>
              <h2 style={{ margin: 0, fontSize: "1.3rem" }}>{activeFood.name}</h2>
              <div className="fl-card-ar">{activeFood.ar}</div>
              {(() => {
                const pt = activeFood.portions[portionIdx[activeFood.id] || 0];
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
                      <span className="fl-prop-key">Macros</span>
                      <span className="fl-prop-val">
                        {fmtNum(pt.p)}g P · {fmtNum(pt.c)}g C · {fmtNum(pt.f)}g F
                      </span>
                    </div>
                    <div className="fl-prop-row">
                      <span className="fl-prop-key">Electrolytes</span>
                      <span className="fl-prop-val">
                        {pt.na} mg Na · {pt.k} mg K
                      </span>
                    </div>
                  </div>
                );
              })()}
              <div className="fl-props" style={{ justifyContent: "space-between", marginTop: 16 }}>
                <button
                  type="button"
                  className="fl-btn primary"
                  onClick={() => copyItemLink(activeFood.id)}
                >
                  Copy item link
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
