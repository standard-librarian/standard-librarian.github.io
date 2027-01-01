"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { DAILY_TARGETS, type DailyFoodLog } from "@/lib/daily-food-baseline";
import { MealSankeyRibbon } from "@/components/MealSankeyRibbon";
import { DOW_SHORT, dateToPath, formatShortDate, parseIsoUtc } from "@/lib/core/date";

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

export function FoodTimelineView({
  dates,
  allDays,
  title,
}: {
  dates: string[];
  allDays: DailyFoodLog[];
  title?: string;
}) {
  const [selectedIso, setSelectedIso] = useState<string | null>(null);
  const byDate = useMemo(() => new Map(allDays.map((d) => [d.date, d])), [allDays]);

  const stats = useMemo(() => {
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
    const partialCount = logs.filter((d) => d.status === "partial").length;
    const inProgressCount = logs.filter((d) => d.status === "in_progress").length;
    return {
      loggedCount: logs.length,
      completeCount: complete.length,
      partialCount,
      inProgressCount,
      avgKcal,
      avgProtein,
      deltaKcal: avgKcal - DAILY_TARGETS.calories_cap,
    };
  }, [dates, byDate]);

  // Show selected day alone, or full stream newest-first
  const visibleDates = useMemo(() => {
    if (selectedIso) return [selectedIso];
    return [...dates].reverse();
  }, [dates, selectedIso]);

  const sankeyLogs = useMemo(() => {
    return visibleDates
      .map((iso) => byDate.get(iso))
      .filter((x): x is DailyFoodLog => Boolean(x && x.items.length > 0));
  }, [visibleDates, byDate]);

  const sankeyScope = selectedIso
    ? `${formatShortDate(selectedIso)} · single-day flow from meals into protein & remaining kcal`
    : `Daily average across ${sankeyLogs.length} logged day${sankeyLogs.length === 1 ? "" : "s"} · tap a day above to inspect solo`;

  const maxBarKcal = Math.max(
    DAILY_TARGETS.calories_cap * 1.2,
    ...dates.map((iso) => byDate.get(iso)?.total_calories ?? 0)
  );
  const maxBarProt = Math.max(
    DAILY_TARGETS.protein_g * 1.2,
    ...dates.map((iso) => byDate.get(iso)?.total_protein ?? 0)
  );

  return (
    <>
      {/* 3 calm editorial numbers — zero boxed clutter */}
      <section className="fl-stat-strip">
        <div className="fl-stat-cell">
          <span className="fl-stat-label">
            {stats.completeCount > 0 ? "Complete Days Avg" : "Logged Avg"}
          </span>
          <span className="fl-stat-val">
            {stats.avgKcal ? `${stats.avgKcal.toLocaleString()} kcal` : "—"}
          </span>
          <span className="fl-stat-sub">
            {stats.avgKcal
              ? `${stats.deltaKcal <= 0 ? stats.deltaKcal : `+${stats.deltaKcal}`} vs ${DAILY_TARGETS.calories_cap.toLocaleString()} target`
              : `Target ${DAILY_TARGETS.calories_cap.toLocaleString()} kcal`}
          </span>
        </div>

        <div className="fl-stat-cell">
          <span className="fl-stat-label">
            {stats.completeCount > 0 ? "Complete Days Protein" : "Logged Protein Avg"}
          </span>
          <span className="fl-stat-val" style={{ color: "var(--fl-good)" }}>
            {stats.avgProtein ? `${stats.avgProtein}g` : "—"}
          </span>
          <span className="fl-stat-sub">
            Goal {DAILY_TARGETS.protein_g_min}–{DAILY_TARGETS.protein_g}g / day
          </span>
        </div>

        <div className="fl-stat-cell">
          <span className="fl-stat-label">Coverage</span>
          <span className="fl-stat-val">
            {stats.loggedCount} / {dates.length}
          </span>
          <span className="fl-stat-sub">
            {stats.completeCount} complete · {stats.partialCount} partial
            {stats.inProgressCount > 0 ? ` · ${stats.inProgressCount} active` : ""}
          </span>
        </div>
      </section>

      {/* Interactive 7-day visual rhythm strip */}
      <section className="fl-rhythm-wrap">
        <div className="fl-rhythm-head">
          <span className="fl-rhythm-title">
            {title ?? `${dates.length}-day rhythm`} · tap a day to focus
          </span>
          {selectedIso ? (
            <button
              type="button"
              className="fl-btn subtle"
              onClick={() => setSelectedIso(null)}
            >
              Show all {dates.length} days
            </button>
          ) : (
            <span style={{ fontSize: "0.72rem", color: "var(--muted)" }}>
              White = kcal · Green = protein · Dashed = target
            </span>
          )}
        </div>

        <div className={`fl-rhythm-grid ${dates.length === 8 ? "cols-8" : ""}`}>
          {dates.map((iso) => {
            const dt = new Date(parseIsoUtc(iso));
            const log = byDate.get(iso) ?? null;
            const info = statusInfo(log?.status);
            const kcal = log?.total_calories ?? 0;
            const prot = log?.total_protein ?? 0;
            const kcalH = kcal > 0 ? Math.max(8, Math.round((kcal / maxBarKcal) * 100)) : 0;
            const protH = prot > 0 ? Math.max(8, Math.round((prot / maxBarProt) * 100)) : 0;
            const isSelected = selectedIso === iso;
            const isPartial = log?.status === "partial" || log?.status === "in_progress";
            const over = kcal > DAILY_TARGETS.calories_cap;

            return (
              <button
                key={iso}
                type="button"
                className={`fl-rhythm-day ${isSelected ? "selected" : ""} ${!log ? "empty" : ""}`}
                onClick={() => setSelectedIso(isSelected ? null : iso)}
                aria-pressed={isSelected}
              >
                <span className="fl-rhythm-dow">{DOW_SHORT[dt.getUTCDay()]}</span>
                <span className="fl-rhythm-num">{dt.getUTCDate()}</span>

                <div className="fl-rhythm-bars">
                  <span
                    className="fl-rhythm-target-line"
                    style={{ bottom: `${Math.min(94, Math.round((DAILY_TARGETS.calories_cap / maxBarKcal) * 100))}%` }}
                  />
                  <span
                    className={`fl-rhythm-col kcal ${over ? "over" : ""} ${isPartial ? "partial" : ""}`}
                    style={{ height: kcalH ? `${kcalH}%` : "3px" }}
                  />
                  <span
                    className={`fl-rhythm-col prot ${isPartial ? "partial" : ""}`}
                    style={{ height: protH ? `${protH}%` : "3px" }}
                  />
                </div>

                <span className="fl-rhythm-kcal">
                  {kcal > 0 ? kcal.toLocaleString() : "—"}
                </span>
                <span className={`fl-rhythm-dot ${info.dot}`} title={info.label} />
              </button>
            );
          })}
        </div>
      </section>

      {/* Live Meals -> Macros Sankey Ribbon (adapts to focused day or full window) */}
      <MealSankeyRibbon logs={sankeyLogs} scopeLabel={sankeyScope} />

      {/* Single-column editorial timeline */}
      <section className="fl-timeline">
        {visibleDates.map((iso) => {
          const log = byDate.get(iso) ?? null;
          const info = statusInfo(log?.status);
          const kcal = log?.total_calories ?? 0;
          const prot = log?.total_protein ?? 0;
          const kcalPct = Math.min(100, Math.round((kcal / DAILY_TARGETS.calories_cap) * 100));
          const protPct = Math.min(100, Math.round((prot / DAILY_TARGETS.protein_g) * 100));
          const over = kcal > DAILY_TARGETS.calories_cap;

          return (
            <article key={iso} className={`fl-tl-day ${log ? "" : "is-empty"}`}>
              <aside className="fl-tl-aside">
                <div className="fl-tl-date">
                  <Link href={dateToPath(iso)}>{formatShortDate(iso)}</Link>
                </div>
                <div className="fl-tl-meta">
                  <span className={`fl-tag ${info.tag}`}>{info.label}</span>
                  {log?.date_confirmed === false && (
                    <span className="fl-tag yellow">Inferred</span>
                  )}
                </div>

                {log && (
                  <div className="fl-tl-totals">
                    <div className="fl-tl-meter">
                      <div className="fl-tl-meter-row">
                        <strong>{kcal.toLocaleString()} kcal</strong>
                        <span>
                          {log.calories_min != null &&
                          log.calories_max != null &&
                          log.calories_min !== log.calories_max
                            ? `${log.calories_min}–${log.calories_max}`
                            : `/ ${DAILY_TARGETS.calories_cap}`}
                        </span>
                      </div>
                      <div className="fl-track">
                        <div className={`fl-fill ${over ? "over" : ""}`} style={{ width: `${kcalPct}%` }} />
                      </div>
                    </div>

                    <div className="fl-tl-meter">
                      <div className="fl-tl-meter-row">
                        <strong style={{ color: "var(--fl-good)" }}>{prot}g protein</strong>
                        <span>
                          {log.protein_min != null &&
                          log.protein_max != null &&
                          log.protein_min !== log.protein_max
                            ? `${log.protein_min}–${log.protein_max}g`
                            : `/ ${DAILY_TARGETS.protein_g}g`}
                        </span>
                      </div>
                      <div className="fl-track">
                        <div className="fl-fill good" style={{ width: `${protPct}%` }} />
                      </div>
                    </div>
                  </div>
                )}
              </aside>

              <div>
                {log && log.items.length > 0 ? (
                  <div className="fl-tl-meals">
                    {[...log.items]
                      .map((item, idx) => ({ item, idx }))
                      .sort((a, b) => mealTimeSortKey(a.item.time, a.idx) - mealTimeSortKey(b.item.time, b.idx))
                      .map(({ item }) => (
                      <div key={item.id} className="fl-tl-meal">
                        <span className="fl-tl-slot">{item.time || "Meal"}</span>
                        <div>
                          <div className="fl-tl-item-title" dir="auto">{item.title}</div>
                          {item.note && <div className="fl-tl-item-note" dir="auto">{item.note}</div>}
                        </div>
                        <div className="fl-tl-nums">
                          <div className="fl-tl-nums-main">
                            <span>{item.calories} kcal</span>
                            <span className="p">{item.protein_g}g P</span>
                          </div>
                          {item.calories_min != null &&
                            item.calories_max != null &&
                            item.calories_min !== item.calories_max && (
                              <div className="fl-tl-nums-range">
                                {item.calories_min}–{item.calories_max} kcal
                              </div>
                            )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ fontSize: "0.86rem", color: "var(--muted)", padding: "2px 0" }}>
                    No meals logged for this day.
                  </div>
                )}
                {log?.notes && <p className="fl-tl-day-note">{log.notes}</p>}
              </div>
            </article>
          );
        })}
      </section>
    </>
  );
}
