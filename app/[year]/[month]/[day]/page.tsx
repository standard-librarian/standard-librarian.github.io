/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DAILY_TARGETS } from "@/lib/daily-food-baseline";
import {
  dateToPath,
  formatLongDate,
  formatShortDate,
  loadAllDailyFoods,
  loadDailyFood,
  parseDateParams,
  shiftIsoDate,
} from "@/lib/daily-food";
import { CopyLinkButton, DateJumpInput } from "@/components/FoodLogClient";
import "@/components/food-log.css";

export const dynamic = "force-dynamic";

interface PageProps {
  params: { year: string; month: string; day: string };
}

function statusBadge(status: string): { label: string; tone: string } {
  if (status === "on_track") return { label: "Complete", tone: "green" };
  if (status === "maintenance") return { label: "Maintenance", tone: "yellow" };
  if (status === "partial") return { label: "Partial", tone: "orange" };
  if (status === "in_progress") return { label: "In progress", tone: "blue" };
  return { label: "Not logged", tone: "gray" };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const iso = parseDateParams(params.year, params.month, params.day);
  if (!iso) return { title: "Not Found" };
  const log = await loadDailyFood(iso);
  const label = formatLongDate(iso);
  const desc = log
    ? `${log.total_calories} kcal, ${log.total_protein}g protein, ${log.items.length} meal item(s) logged on ${label}.`
    : `Daily food log for ${label}.`;
  const ogImage = log?.items[0]?.image_url;

  return {
    title: `${label} · Daily Food Log`,
    description: desc,
    openGraph: {
      title: `${label} · Daily Food Log`,
      description: desc,
      images: ogImage ? [ogImage] : undefined,
    },
  };
}

export default async function DayFoodLogPage({ params }: PageProps) {
  const iso = parseDateParams(params.year, params.month, params.day);
  if (!iso) notFound();

  const [log, allDays] = await Promise.all([loadDailyFood(iso), loadAllDailyFoods()]);
  const prevIso = shiftIsoDate(iso, -1);
  const nextIso = shiftIsoDate(iso, 1);
  const [y, m, d] = iso.split("-");
  const badge = statusBadge(log?.status ?? "empty");
  const path = dateToPath(iso);

  const kcalDelta = log ? log.total_calories - DAILY_TARGETS.calories_cap : 0;

  return (
    <div className="fl-page">
      <div className="fl-topbar">
        <div className="fl-crumbs">
          <Link href="/">mdht.me</Link>
          <span className="sep">/</span>
          <Link href="/days">Days</Link>
          <span className="sep">/</span>
          <span className="cur">{y}/{m}/{d}</span>
        </div>

        <div className="fl-nav-group">
          <Link className="fl-btn" href={dateToPath(prevIso)}>Prev</Link>
          <DateJumpInput currentDate={iso} />
          <Link className="fl-btn" href={dateToPath(nextIso)}>Next</Link>
          <Link className="fl-btn" href="/this-week">This week</Link>
          <Link className="fl-btn" href="/last-week">Last week</Link>
          <Link className="fl-btn" href="/foods">Foods</Link>
          <CopyLinkButton path={path} />
        </div>
      </div>

      <header className="fl-head">
        <div className="fl-title-row">
          <h1 className="fl-title">{formatLongDate(iso)}</h1>
          <span className={`fl-tag ${badge.tone}`}>{badge.label}</span>
        </div>
        <p className="fl-sub">
          Everything eaten on {iso} ({log ? `${log.items.length} logged item${log.items.length === 1 ? "" : "s"}` : "no meals logged yet"}).
        </p>
      </header>

      <section className="fl-callout">
        <div className="fl-metrics">
          <div className="fl-metric">
            <small>Calories</small>
            <strong>{log ? log.total_calories.toLocaleString() : "0"} kcal</strong>
            <span className="fl-m-sub">
              {log
                ? log.calories_min != null && log.calories_max != null && log.calories_min !== log.calories_max
                  ? `${log.calories_min}–${log.calories_max} est · ${kcalDelta <= 0 ? `${Math.abs(kcalDelta)} under` : `+${kcalDelta} over`} ${DAILY_TARGETS.calories_cap}`
                  : `${kcalDelta <= 0 ? `${Math.abs(kcalDelta)} under` : `+${kcalDelta} over`} ${DAILY_TARGETS.calories_cap} target`
                : `Target ${DAILY_TARGETS.calories_cap} kcal`}
            </span>
          </div>
          <div className="fl-metric">
            <small>Protein</small>
            <strong style={{ color: "var(--fl-green-fg)" }}>{log ? `${log.total_protein}g` : "0g"}</strong>
            <span className="fl-m-sub">
              {log && log.protein_min != null && log.protein_max != null && log.protein_min !== log.protein_max
                ? `${log.protein_min}–${log.protein_max}g est · Goal ${DAILY_TARGETS.protein_g_min}–${DAILY_TARGETS.protein_g}g`
                : `Goal ${DAILY_TARGETS.protein_g_min}–${DAILY_TARGETS.protein_g}g`}
            </span>
          </div>
          <div className="fl-metric">
            <small>Water</small>
            <strong style={{ color: "var(--fl-blue-fg)" }}>{log ? `${log.water_liters} L` : "0 L"}</strong>
            <span className="fl-m-sub">Goal {DAILY_TARGETS.water_liters} L</span>
          </div>
          <div className="fl-metric">
            <small>Walk</small>
            <strong style={{ color: "var(--fl-purple-fg)" }}>{log ? `${log.walk_minutes} min` : "0 min"}</strong>
            <span className="fl-m-sub">Goal {DAILY_TARGETS.walk_minutes} min</span>
          </div>
          <div className="fl-metric">
            <small>Items</small>
            <strong>{log ? log.items.length : 0}</strong>
            <span className="fl-m-sub">{path}</span>
          </div>
        </div>
        {log?.notes && <div className="fl-note-bar">{log.notes}</div>}
      </section>

      {log && log.items.length > 0 ? (
        <section>
          <div className="fl-section-head">
            <h2 className="fl-section-title">Meals &amp; Drinks ({log.items.length})</h2>
          </div>
          <div className="fl-grid">
            {log.items.map((item) => (
              <article key={item.id} className="fl-card">
                <div className="fl-cover">
                  <img src={item.image_url} alt={item.title} loading="lazy" />
                  {item.time && <span className="fl-time-chip">{item.time}</span>}
                  <span className="fl-kcal-chip">{item.calories} kcal</span>
                </div>
                <div className="fl-card-body">
                  <h3 className="fl-card-title">{item.title}</h3>
                  {item.note && <p className="fl-card-note">{item.note}</p>}
                  <div className="fl-props">
                    <span className="fl-tag green">
                      {item.protein_g}g protein
                      {item.protein_min != null && item.protein_max != null && item.protein_min !== item.protein_max
                        ? ` (${item.protein_min}–${item.protein_max}g)`
                        : ""}
                    </span>
                    {item.calories_min != null && item.calories_max != null && item.calories_min !== item.calories_max && (
                      <span className="fl-tag gray">{item.calories_min}–{item.calories_max} kcal</span>
                    )}
                    {item.carbs_g !== null && item.carbs_g !== undefined && (
                      <span className="fl-tag yellow">{item.carbs_g}g carbs</span>
                    )}
                    {item.fat_g !== null && item.fat_g !== undefined && (
                      <span className="fl-tag orange">{item.fat_g}g fat</span>
                    )}
                    {item.sodium_mg !== null && item.sodium_mg !== undefined && (
                      <span className="fl-tag gray">{item.sodium_mg} mg Na</span>
                    )}
                    {item.potassium_mg !== null && item.potassium_mg !== undefined && (
                      <span className="fl-tag blue">{item.potassium_mg} mg K</span>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : (
        <section className="fl-empty">
          <h2>No meals logged for {formatShortDate(iso)}</h2>
          <p>Jump to a logged day below or open the weekly summary.</p>
          <div className="fl-quick-links">
            {allDays.slice(0, 7).map((day) => (
              <Link key={day.date} className="fl-btn" href={dateToPath(day.date)}>
                {formatShortDate(day.date)} ({day.total_calories} kcal)
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
