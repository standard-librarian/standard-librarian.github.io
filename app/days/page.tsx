/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import {
  dateToPath,
  formatShortDate,
  loadAllDailyFoods,
  todayCairoISO,
} from "@/lib/daily-food";
import { DateJumpInput } from "@/components/FoodLogClient";
import "@/components/food-log.css";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Daily Food Log · Archive",
  description: "Day-by-day food log with meal photos, calories, protein, water, and walking.",
};

function statusBadge(status: string): { label: string; tone: string } {
  if (status === "on_track") return { label: "Complete", tone: "green" };
  if (status === "maintenance") return { label: "Maintenance", tone: "yellow" };
  if (status === "partial") return { label: "Partial", tone: "orange" };
  if (status === "in_progress") return { label: "In progress", tone: "blue" };
  return { label: "Logged", tone: "gray" };
}

export default async function DaysIndexPage() {
  const days = await loadAllDailyFoods();
  const today = todayCairoISO();

  return (
    <div className="fl-page">
      <div className="fl-topbar">
        <div className="fl-crumbs">
          <Link href="/">mdht.me</Link>
          <span className="sep">/</span>
          <span className="cur">Days</span>
        </div>

        <div className="fl-nav-group">
          <DateJumpInput currentDate={days[0]?.date ?? today} />
          <Link className="fl-btn active" href="/days/ingest">Log / Gemini</Link>
          <Link className="fl-btn" href="/foods/latest">Latest 7d</Link>
          <Link className="fl-btn" href="/this-week">This week</Link>
          <Link className="fl-btn" href="/last-week">Last week</Link>
          <Link className="fl-btn" href="/foods">Foods</Link>
          <Link className="fl-btn" href="/weight">Weight</Link>
        </div>
      </div>

      <header className="fl-head">
        <div className="fl-title-row">
          <h1 className="fl-title">Daily Food Log</h1>
          <span className="fl-tag gray">{days.length} days logged</span>
        </div>
        <p className="fl-sub">
          Everything eaten each day with meal photos. Every day has its own permanent link like /2026/12/15 or /2026/12/18.
        </p>
      </header>

      <section className="fl-week-grid">
        {days.map((day) => {
          const badge = statusBadge(day.status);
          const thumbs = day.items.slice(0, 3);
          const stripClass =
            thumbs.length === 1 ? "single" : thumbs.length === 2 ? "double" : "";

          return (
            <Link key={day.date} href={dateToPath(day.date)} className="fl-day-card">
              {thumbs.length > 0 ? (
                <div className={`fl-thumb-strip ${stripClass}`}>
                  {thumbs.map((it) => (
                    <img key={it.id} src={it.image_url} alt={it.title} loading="lazy" />
                  ))}
                </div>
              ) : (
                <div className="fl-thumb-placeholder">No meal photos</div>
              )}

              <div className="fl-day-body">
                <div className="fl-day-head">
                  <div>
                    <div className="fl-day-name">{formatShortDate(day.date)}</div>
                    <div className="fl-day-url">{dateToPath(day.date)}</div>
                  </div>
                  <span className={`fl-tag ${badge.tone}`}>{badge.label}</span>
                </div>

                <div className="fl-props" style={{ borderTop: 0, paddingTop: 0, marginTop: 0 }}>
                  <span className="fl-tag gray">{day.total_calories} kcal</span>
                  <span className="fl-tag green">{day.total_protein}g P</span>
                  {day.water_liters > 0 && <span className="fl-tag blue">{day.water_liters} L</span>}
                  {day.walk_minutes > 0 && <span className="fl-tag purple">{day.walk_minutes}m walk</span>}
                </div>

                {day.items.length > 0 && (
                  <ul className="fl-meal-preview">
                    {day.items.slice(0, 3).map((it) => (
                      <li key={it.id} dir="auto">
                        {it.time ? `${it.time} · ` : ""}
                        {it.title}
                      </li>
                    ))}
                    {day.items.length > 3 && <li>+{day.items.length - 3} more item(s)</li>}
                  </ul>
                )}
              </div>
            </Link>
          );
        })}
      </section>
    </div>
  );
}
