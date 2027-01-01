/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { DAILY_TARGETS } from "@/lib/daily-food-baseline";
import {
  dateToPath,
  formatShortDate,
  getCurrentWeekEndingSaturday,
  loadAllDailyFoods,
  shiftIsoDate,
} from "@/lib/daily-food";
import { CopyLinkButton, DateJumpInput } from "@/components/FoodLogClient";
import "@/components/food-log.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "This Week · Food Log",
  description: "Current 7-day Sunday to Saturday food log summary with meals, calories, protein, and daily targets.",
};

function statusBadge(status: string): { label: string; tone: string } {
  if (status === "on_track") return { label: "Complete", tone: "green" };
  if (status === "maintenance") return { label: "Maintenance", tone: "yellow" };
  if (status === "partial") return { label: "Partial", tone: "orange" };
  if (status === "in_progress") return { label: "In progress", tone: "blue" };
  return { label: "No log", tone: "gray" };
}

export default async function ThisWeekPage({
  searchParams,
}: {
  searchParams?: { end?: string };
}) {
  const requestedEnd = typeof searchParams?.end === "string" ? searchParams.end.trim() : undefined;
  const week = getCurrentWeekEndingSaturday(requestedEnd);
  const allDays = await loadAllDailyFoods();
  const byDate = new Map(allDays.map((d) => [d.date, d]));

  const prevWeekEnd = shiftIsoDate(week.endIso, -7);
  const nextWeekEnd = shiftIsoDate(week.endIso, 7);

  const dayRows = week.dates.map((iso) => ({
    iso,
    log: byDate.get(iso) ?? null,
  }));

  const loggedDays = dayRows
    .map((r) => r.log)
    .filter((x): x is NonNullable<typeof x> => x !== null && x.total_calories > 0);
  const completeDays = loggedDays.filter(
    (d) => d.status === "on_track" || d.status === "maintenance"
  );
  const avgBasis = completeDays.length > 0 ? completeDays : loggedDays;

  const avgKcal = avgBasis.length
    ? Math.round(avgBasis.reduce((a, d) => a + d.total_calories, 0) / avgBasis.length)
    : 0;
  const avgProtein = avgBasis.length
    ? Math.round(avgBasis.reduce((a, d) => a + d.total_protein, 0) / avgBasis.length)
    : 0;
  const avgDelta = avgKcal ? avgKcal - DAILY_TARGETS.calories_cap : 0;
  const partialCount = loggedDays.filter((d) => d.status === "partial").length;
  const inProgressCount = loggedDays.filter((d) => d.status === "in_progress").length;

  const sharePath = requestedEnd ? `/this-week?end=${week.endIso}` : "/this-week";

  return (
    <div className="fl-page">
      <div className="fl-topbar">
        <div className="fl-crumbs">
          <Link href="/">mdht.me</Link>
          <span className="sep">/</span>
          <Link href="/foods">Foods</Link>
          <span className="sep">/</span>
          <span className="cur">This week</span>
        </div>

        <div className="fl-nav-group">
          <Link className="fl-btn" href={`/last-week?end=${prevWeekEnd}`}>Prev week</Link>
          <Link className="fl-btn active" href="/this-week">This week</Link>
          <Link className="fl-btn" href="/last-week">Last week</Link>
          <Link className="fl-btn" href={`/this-week?end=${nextWeekEnd}`}>Next week</Link>
          <DateJumpInput currentDate={week.endIso} />
          <Link className="fl-btn" href="/days">Days</Link>
          <Link className="fl-btn" href="/foods">Foods</Link>
          <Link className="fl-btn" href="/weight">Weight</Link>
          <CopyLinkButton path={sharePath} />
        </div>
      </div>

      <header className="fl-head">
        <div className="fl-title-row">
          <h1 className="fl-title">
            {formatShortDate(week.startIso)} to {formatShortDate(week.endIso)}
          </h1>
          <span className="fl-tag blue">This Week (Sun to Sat)</span>
        </div>
        <p className="fl-sub">
          Daily targets: {DAILY_TARGETS.calories_cap.toLocaleString()} kcal · {DAILY_TARGETS.protein_g_min}–{DAILY_TARGETS.protein_g}g protein. Click any day to open its full meal breakdown.
        </p>
      </header>

      <section className="fl-callout">
        <div className="fl-metrics">
          <div className="fl-metric">
            <small>{completeDays.length > 0 ? "Complete Days Avg" : "Avg Calories"}</small>
            <strong>{avgKcal ? `${avgKcal.toLocaleString()} kcal` : "0 kcal"}</strong>
            <span className="fl-m-sub">
              {avgKcal
                ? `${avgDelta <= 0 ? `${avgDelta}` : `+${avgDelta}`} vs ${DAILY_TARGETS.calories_cap} target`
                : `Target ${DAILY_TARGETS.calories_cap} kcal`}
            </span>
          </div>
          <div className="fl-metric">
            <small>{completeDays.length > 0 ? "Complete Protein Avg" : "Avg Protein"}</small>
            <strong style={{ color: "var(--fl-green-fg)" }}>{avgProtein}g</strong>
            <span className="fl-m-sub">Goal {DAILY_TARGETS.protein_g_min}–{DAILY_TARGETS.protein_g}g / day</span>
          </div>
          <div className="fl-metric">
            <small>Complete Days</small>
            <strong style={{ color: "var(--fl-green-fg)" }}>{completeDays.length}</strong>
            <span className="fl-m-sub">Full-day logs</span>
          </div>
          <div className="fl-metric">
            <small>Partial / Active</small>
            <strong style={{ color: "var(--fl-orange-fg)" }}>
              {partialCount} / {inProgressCount}
            </strong>
            <span className="fl-m-sub">{partialCount} partial · {inProgressCount} in progress</span>
          </div>
          <div className="fl-metric">
            <small>Days Logged</small>
            <strong>{loggedDays.length} / 7</strong>
            <span className="fl-m-sub">{7 - loggedDays.length} not logged</span>
          </div>
        </div>
      </section>

      <section className="fl-week-grid">
        {dayRows.map(({ iso, log }) => {
          const badge = statusBadge(log?.status ?? "empty");
          const thumbs = (log?.items ?? []).slice(0, 3);
          const stripClass =
            thumbs.length === 1 ? "single" : thumbs.length === 2 ? "double" : "";

          return (
            <Link key={iso} href={dateToPath(iso)} className={`fl-day-card ${log ? "" : "empty"}`}>
              {thumbs.length > 0 ? (
                <div className={`fl-thumb-strip ${stripClass}`}>
                  {thumbs.map((it) => (
                    <img key={it.id} src={it.image_url} alt={it.title} loading="lazy" />
                  ))}
                </div>
              ) : (
                <div className="fl-thumb-placeholder">No meal logs yet</div>
              )}

              <div className="fl-day-body">
                <div className="fl-day-head">
                  <div>
                    <div className="fl-day-name">{formatShortDate(iso)}</div>
                    <div className="fl-day-url">{dateToPath(iso)}</div>
                  </div>
                  <span className={`fl-tag ${badge.tone}`}>{badge.label}</span>
                </div>

                {log ? (
                  <>
                    <div className="fl-props" style={{ borderTop: 0, paddingTop: 0, marginTop: 0 }}>
                      <span className="fl-tag gray">
                        {log.total_calories} kcal
                        {log.calories_min != null && log.calories_max != null && log.calories_min !== log.calories_max
                          ? ` (${log.calories_min}–${log.calories_max})`
                          : ""}
                      </span>
                      <span className="fl-tag green">
                        {log.total_protein}g P
                        {log.protein_min != null && log.protein_max != null && log.protein_min !== log.protein_max
                          ? ` (${log.protein_min}–${log.protein_max})`
                          : ""}
                      </span>
                      {log.date_confirmed === false && (
                        <span className="fl-tag yellow">Date inferred</span>
                      )}
                      {log.water_liters > 0 && <span className="fl-tag blue">{log.water_liters} L</span>}
                      {log.walk_minutes > 0 && <span className="fl-tag purple">{log.walk_minutes}m walk</span>}
                    </div>
                    {log.items.length > 0 && (
                      <ul className="fl-meal-preview">
                        {log.items.slice(0, 3).map((it) => (
                          <li key={it.id}>
                            {it.time ? `${it.time} · ` : ""}
                            {it.title}
                          </li>
                        ))}
                        {log.items.length > 3 && <li>+{log.items.length - 3} more item(s)</li>}
                      </ul>
                    )}
                  </>
                ) : (
                  <p className="fl-card-note">No food or drink logs for this date.</p>
                )}
              </div>
            </Link>
          );
        })}
      </section>
    </div>
  );
}
