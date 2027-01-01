import type { Metadata } from "next";
import Link from "next/link";
import { DAILY_TARGETS } from "@/lib/daily-food-baseline";
import {
  dateToPath,
  formatLongDate,
  formatShortDate,
  getLatestNDays,
  isValidIsoDate,
  loadAllDailyFoods,
  shiftIsoDate,
  todayCairoISO,
} from "@/lib/daily-food";
import { CopyLinkButton, DateJumpInput } from "@/components/FoodLogClient";
import "@/components/food-log.css";

export const dynamic = "force-dynamic";

function statusBadge(status: string): { label: string; tone: string } {
  if (status === "on_track") return { label: "Complete", tone: "green" };
  if (status === "maintenance") return { label: "Maintenance", tone: "yellow" };
  if (status === "partial") return { label: "Partial", tone: "orange" };
  if (status === "in_progress") return { label: "In progress", tone: "blue" };
  return { label: "Not logged", tone: "gray" };
}

function resolveWindow(
  allDates: string[],
  endParam?: string,
  daysParam?: string
) {
  const daysNum = daysParam ? Number(daysParam) : 7;
  const count = Number.isFinite(daysNum) && daysNum >= 1 && daysNum <= 31 ? Math.round(daysNum) : 7;
  const today = todayCairoISO();
  const latestLogged = allDates[0] ?? today;
  const defaultAnchor = latestLogged > today ? latestLogged : today;
  const anchor = endParam && isValidIsoDate(endParam) ? endParam : defaultAnchor;
  return { ...getLatestNDays(count, anchor), count, isCustom: Boolean(endParam || daysParam) };
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams?: { end?: string; days?: string };
}): Promise<Metadata> {
  const allDays = await loadAllDailyFoods();
  const win = resolveWindow(
    allDays.map((d) => d.date),
    searchParams?.end,
    searchParams?.days
  );
  const byDate = new Map(allDays.map((d) => [d.date, d]));
  const complete = win.dates
    .map((d) => byDate.get(d))
    .filter((x): x is NonNullable<typeof x> => Boolean(x && (x.status === "on_track" || x.status === "maintenance")));
  const avgKcal = complete.length
    ? Math.round(complete.reduce((a, d) => a + d.total_calories, 0) / complete.length)
    : 0;
  const avgP = complete.length
    ? Math.round(complete.reduce((a, d) => a + d.total_protein, 0) / complete.length)
    : 0;
  const title = `Latest ${win.count} Days · Food Log (${formatShortDate(win.startIso)} – ${formatShortDate(win.endIso)})`;
  const description = complete.length
    ? `Complete days avg: ${avgKcal.toLocaleString()} kcal, ${avgP}g protein (${win.startIso} to ${win.endIso}).`
    : `Rolling ${win.count}-day food log from ${win.startIso} to ${win.endIso}.`;
  return {
    title,
    description,
    openGraph: { title, description },
  };
}

export default async function LatestFoodsPage({
  searchParams,
}: {
  searchParams?: { end?: string; days?: string };
}) {
  const allDays = await loadAllDailyFoods();
  const win = resolveWindow(
    allDays.map((d) => d.date),
    typeof searchParams?.end === "string" ? searchParams.end.trim() : undefined,
    typeof searchParams?.days === "string" ? searchParams.days.trim() : undefined
  );
  const byDate = new Map(allDays.map((d) => [d.date, d]));

  const rows = [...win.dates]
    .reverse()
    .map((iso) => ({ iso, log: byDate.get(iso) ?? null }));

  const loggedDays = rows
    .map((r) => r.log)
    .filter((x): x is NonNullable<typeof x> => Boolean(x && x.items.length > 0));
  const completeDays = loggedDays.filter(
    (d) => d.status === "on_track" || d.status === "maintenance"
  );
  const partialCount = loggedDays.filter((d) => d.status === "partial").length;
  const inProgressCount = loggedDays.filter((d) => d.status === "in_progress").length;
  const notLoggedCount = win.dates.length - loggedDays.length;

  const avgBasis = completeDays.length > 0 ? completeDays : loggedDays;
  const avgKcal = avgBasis.length
    ? Math.round(avgBasis.reduce((a, d) => a + d.total_calories, 0) / avgBasis.length)
    : 0;
  const avgProtein = avgBasis.length
    ? Math.round(avgBasis.reduce((a, d) => a + d.total_protein, 0) / avgBasis.length)
    : 0;
  const deltaKcal = avgKcal ? avgKcal - DAILY_TARGETS.calories_cap : 0;

  const prevEnd = shiftIsoDate(win.endIso, -win.count);
  const nextEnd = shiftIsoDate(win.endIso, win.count);
  const pinnedPath =
    win.count === 7
      ? `/foods/latest?end=${win.endIso}`
      : `/foods/latest?end=${win.endIso}&days=${win.count}`;

  return (
    <div className="fl-page">
      <div className="fl-topbar">
        <div className="fl-crumbs">
          <Link href="/">mdht.me</Link>
          <span className="sep">/</span>
          <Link href="/foods">Foods</Link>
          <span className="sep">/</span>
          <span className="cur">Latest {win.count} days</span>
        </div>

        <div className="fl-nav-group">
          <Link className="fl-btn" href={`/foods/latest?end=${prevEnd}&days=${win.count}`}>
            Prev {win.count}d
          </Link>
          <Link className={`fl-btn ${!win.isCustom ? "active" : ""}`} href="/foods/latest">
            Latest 7d
          </Link>
          <Link className="fl-btn" href={`/foods/latest?end=${nextEnd}&days=${win.count}`}>
            Next {win.count}d
          </Link>
          <DateJumpInput currentDate={win.endIso} />
          <CopyLinkButton path="/foods/latest" label="Share latest 7d" />
          <CopyLinkButton path={pinnedPath} label="Pin range" />
        </div>
      </div>

      <header className="fl-head">
        <div className="fl-title-row">
          <h1 className="fl-title">
            {formatShortDate(win.startIso)} – {formatShortDate(win.endIso)}
          </h1>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <span className="fl-tag blue">Rolling {win.count}-day food log</span>
            <Link className="fl-btn" href="/foods">
              Pantry &amp; Hub
            </Link>
            <Link className="fl-btn" href="/weight">
              Weight
            </Link>
          </div>
        </div>
        <p className="fl-sub">
          Daily targets: {DAILY_TARGETS.calories_cap.toLocaleString()} kcal ·{" "}
          {DAILY_TARGETS.protein_g_min}–{DAILY_TARGETS.protein_g}g protein (Africa/Cairo). Share{" "}
          <code style={{ color: "var(--ink)" }}>mdht.me/foods/latest</code> for an always-current 7-day link.
        </p>
      </header>

      <section className="fl-callout">
        <div className="fl-metrics">
          <div className="fl-metric">
            <small>{completeDays.length > 0 ? "Complete Days Avg" : "Logged Avg"}</small>
            <strong>{avgKcal ? `${avgKcal.toLocaleString()} kcal` : "0 kcal"}</strong>
            <span className="fl-m-sub">
              {avgKcal
                ? `${deltaKcal <= 0 ? deltaKcal : `+${deltaKcal}`} vs ${DAILY_TARGETS.calories_cap} target`
                : `Target ${DAILY_TARGETS.calories_cap} kcal`}
            </span>
          </div>
          <div className="fl-metric">
            <small>{completeDays.length > 0 ? "Complete Protein Avg" : "Protein Avg"}</small>
            <strong style={{ color: "var(--fl-good)" }}>{avgProtein}g</strong>
            <span className="fl-m-sub">
              Goal {DAILY_TARGETS.protein_g_min}–{DAILY_TARGETS.protein_g}g / day
            </span>
          </div>
          <div className="fl-metric">
            <small>Complete Days</small>
            <strong style={{ color: "var(--fl-good)" }}>{completeDays.length}</strong>
            <span className="fl-m-sub">of {win.dates.length} days</span>
          </div>
          <div className="fl-metric">
            <small>Partial / Active</small>
            <strong style={{ color: "var(--fl-orange)" }}>
              {partialCount} / {inProgressCount}
            </strong>
            <span className="fl-m-sub">
              {partialCount} partial · {inProgressCount} in progress
            </span>
          </div>
          <div className="fl-metric">
            <small>Not Logged</small>
            <strong>{notLoggedCount}</strong>
            <span className="fl-m-sub">{loggedDays.length} / {win.dates.length} days with entries</span>
          </div>
        </div>
      </section>

      <section className="fl-week-grid">
        {rows.map(({ iso, log }) => {
          const badge = statusBadge(log?.status ?? "empty");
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
                      <Link href={dateToPath(iso)}>{formatLongDate(iso)}</Link>
                    </div>
                    <div className="fl-day-url">
                      <Link href={dateToPath(iso)}>{dateToPath(iso)}</Link>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    <span className={`fl-tag ${badge.tone}`}>{badge.label}</span>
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

                {log?.notes && <div className="fl-note-bar" style={{ marginTop: "auto" }}>{log.notes}</div>}
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
