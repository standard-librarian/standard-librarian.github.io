import type { Metadata } from "next";
import Link from "next/link";
import {
  formatShortDate,
  getLatestNDays,
  isValidIsoDate,
  loadAllDailyFoods,
  shiftIsoDate,
  todayCairoISO,
} from "@/lib/daily-food";
import { CopyLinkButton } from "@/components/FoodLogClient";
import { FoodTimelineView } from "@/components/FoodTimelineView";
import "@/components/food-log.css";

export const dynamic = "force-dynamic";

function resolveWindow(allDates: string[], endParam?: string, daysParam?: string) {
  const daysNum = daysParam ? Number(daysParam) : 7;
  const count =
    Number.isFinite(daysNum) && daysNum >= 1 && daysNum <= 31 ? Math.round(daysNum) : 7;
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
    .filter((x): x is NonNullable<typeof x> =>
      Boolean(x && (x.status === "on_track" || x.status === "maintenance"))
    );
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
  return { title, description, openGraph: { title, description } };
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
          <Link href="/foods">Foods</Link>
          <span className="sep">/</span>
          <span className="cur">Latest {win.count} days</span>
        </div>

        <div className="fl-nav-group">
          <Link className="fl-btn subtle" href={`/foods/latest?end=${prevEnd}&days=${win.count}`}>
            ← Prev
          </Link>
          {win.isCustom && (
            <Link className="fl-btn subtle" href="/foods/latest">
              Latest
            </Link>
          )}
          <Link className="fl-btn subtle" href={`/foods/latest?end=${nextEnd}&days=${win.count}`}>
            Next →
          </Link>
          <CopyLinkButton path={win.isCustom ? pinnedPath : "/foods/latest"} label="Copy link" />
        </div>
      </div>

      <header className="fl-head">
        <div className="fl-title-row">
          <div>
            <h1 className="fl-title">
              {formatShortDate(win.startIso)} – {formatShortDate(win.endIso)}
            </h1>
            <p className="fl-sub">
              Rolling {win.count}-day nutrition log · Africa/Cairo
            </p>
          </div>

          <CopyLinkButton path={pinnedPath} label="Pin exact dates" />
        </div>
      </header>

      <FoodTimelineView
        dates={win.dates}
        allDays={allDays}
        title={`${win.count}-day rhythm`}
      />
    </div>
  );
}
