/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { DAILY_TARGETS } from "@/lib/daily-food-baseline";
import {
  dateToPath,
  formatShortDate,
  getWeekEndingSaturday,
  loadAllDailyFoods,
  shiftIsoDate,
} from "@/lib/daily-food";
import { CopyLinkButton, DateJumpInput } from "@/components/FoodLogClient";
import "@/components/food-log.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Last Week · Food Log (Ending Saturday)",
  description: "Seven-day Sunday to Saturday food log summary with meal photos, calories, protein, water, and walking.",
};

function statusBadge(status: string): { label: string; tone: string } {
  if (status === "on_track") return { label: "Complete", tone: "green" };
  if (status === "maintenance") return { label: "Maintenance", tone: "yellow" };
  if (status === "partial") return { label: "Partial", tone: "orange" };
  if (status === "in_progress") return { label: "In progress", tone: "blue" };
  return { label: "No log", tone: "gray" };
}

export default async function LastWeekPage({
  searchParams,
}: {
  searchParams?: { end?: string };
}) {
  const requestedEnd = typeof searchParams?.end === "string" ? searchParams.end.trim() : undefined;
  const week = getWeekEndingSaturday(requestedEnd);
  const allDays = await loadAllDailyFoods();
  const byDate = new Map(allDays.map((d) => [d.date, d]));

  const prevWeekEnd = shiftIsoDate(week.endIso, -7);
  const nextWeekEnd = shiftIsoDate(week.endIso, 7);

  const dayRows = week.dates.map((iso) => ({
    iso,
    log: byDate.get(iso) ?? null,
  }));

  const loggedDays = dayRows.map((r) => r.log).filter((x): x is NonNullable<typeof x> => x !== null && x.total_calories > 0);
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
  const totalWalk = loggedDays.reduce((a, d) => a + d.walk_minutes, 0);
  const avgWater = loggedDays.length
    ? (loggedDays.reduce((a, d) => a + d.water_liters, 0) / loggedDays.length).toFixed(1)
    : "0.0";
  const onTrackCount = completeDays.filter((d) => d.total_calories <= DAILY_TARGETS.calories_cap + 100).length;

  // Find latest week that actually has logged data if this week is empty
  const latestLoggedDate = allDays[0]?.date;
  const latestLoggedWeek = latestLoggedDate ? getWeekEndingSaturday(latestLoggedDate) : null;
  const showJumpToLatestWeek =
    loggedDays.length === 0 && latestLoggedWeek && latestLoggedWeek.endIso !== week.endIso;

  const sharePath = requestedEnd ? `/last-week?end=${week.endIso}` : "/last-week";

  return (
    <div className="fl-page">
      <div className="fl-topbar">
        <div className="fl-crumbs">
          <Link href="/">mdht.me</Link>
          <span className="sep">/</span>
          <Link href="/days">Days</Link>
          <span className="sep">/</span>
          <span className="cur">Last week</span>
        </div>

        <div className="fl-nav-group">
          <Link className="fl-btn" href={`/last-week?end=${prevWeekEnd}`}>Prev week</Link>
          <Link className="fl-btn" href="/this-week">This week</Link>
          <Link className="fl-btn active" href="/last-week">Last week</Link>
          <Link className="fl-btn" href={`/last-week?end=${nextWeekEnd}`}>Next week</Link>
          <DateJumpInput currentDate={week.endIso} />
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
          <span className="fl-tag purple">Sun to Sat (Ending Saturday)</span>
        </div>
        <p className="fl-sub">
          7-day food review ending Saturday {week.endIso}. Click any day card to open its full photo log at /YYYY/MM/DD.
        </p>
      </header>

      <section className="fl-callout">
        <div className="fl-metrics">
          <div className="fl-metric">
            <small>Avg Calories</small>
            <strong>{avgKcal ? `${avgKcal.toLocaleString()} kcal` : "0 kcal"}</strong>
            <span className="fl-m-sub">Cap {DAILY_TARGETS.calories_cap} kcal</span>
          </div>
          <div className="fl-metric">
            <small>Avg Protein</small>
            <strong style={{ color: "var(--fl-green-fg)" }}>{avgProtein}g</strong>
            <span className="fl-m-sub">Goal {DAILY_TARGETS.protein_g}g / day</span>
          </div>
          <div className="fl-metric">
            <small>Total Walk</small>
            <strong style={{ color: "var(--fl-purple-fg)" }}>{totalWalk} min</strong>
            <span className="fl-m-sub">{Math.round(totalWalk / 7)} min / day avg</span>
          </div>
          <div className="fl-metric">
            <small>Avg Water</small>
            <strong style={{ color: "var(--fl-blue-fg)" }}>{avgWater} L</strong>
            <span className="fl-m-sub">Goal {DAILY_TARGETS.water_liters} L</span>
          </div>
          <div className="fl-metric">
            <small>Days Logged</small>
            <strong>{loggedDays.length} / 7</strong>
            <span className="fl-m-sub">{onTrackCount} on track</span>
          </div>
        </div>
        {showJumpToLatestWeek && latestLoggedWeek && (
          <div className="fl-note-bar" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
            <span>No meals logged yet for {week.startIso} to {week.endIso}.</span>
            <Link className="fl-btn active" href={`/last-week?end=${latestLoggedWeek.endIso}`}>
              Open latest logged week ({formatShortDate(latestLoggedWeek.startIso)} to {formatShortDate(latestLoggedWeek.endIso)})
            </Link>
          </div>
        )}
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
                <div className="fl-thumb-placeholder">No meal photos logged</div>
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
                      <span className="fl-tag gray">{log.total_calories} kcal</span>
                      <span className="fl-tag green">{log.total_protein}g P</span>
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
                  <p className="fl-card-note">Open day to view or log meals.</p>
                )}
              </div>
            </Link>
          );
        })}
      </section>
    </div>
  );
}
