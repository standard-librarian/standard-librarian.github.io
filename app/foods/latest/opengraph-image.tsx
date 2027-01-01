import { ImageResponse } from "next/og";
import { getLatestNDays, loadAllDailyFoods, todayCairoISO } from "@/lib/daily-food";

export const runtime = "nodejs";
export const revalidate = 300;
export const alt = "Latest 7-Day Food Log — mdht.me/foods/latest";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function FoodsLatestOpenGraphImage() {
  const allDays = await loadAllDailyFoods().catch(() => []);
  const today = todayCairoISO();
  const latestLogged = allDays[0]?.date ?? today;
  const anchor = latestLogged > today ? latestLogged : today;
  const win = getLatestNDays(7, anchor);
  const byDate = new Map(allDays.map((d) => [d.date, d]));
  const logged = win.dates
    .map((dt) => byDate.get(dt))
    .filter((d): d is NonNullable<typeof d> => Boolean(d && d.total_calories > 0));

  const avgKcal =
    logged.length > 0
      ? Math.round(logged.reduce((s, d) => s + d.total_calories, 0) / logged.length)
      : 0;
  const avgProtein =
    logged.length > 0
      ? Math.round(logged.reduce((s, d) => s + d.total_protein, 0) / logged.length)
      : 0;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "60px 72px",
          background: "linear-gradient(145deg, #060608 0%, #111318 65%, #090c10 100%)",
          color: "#f5f5f5",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", fontSize: 22, color: "#94a3b8", letterSpacing: "0.08em" }}>
            MDHT.ME / FOODS / LATEST
          </div>
          <div style={{ display: "flex", fontSize: 22, color: "#94a3b8" }}>
            {`${win.startIso} → ${win.endIso}`}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ fontSize: 64, fontWeight: 700, letterSpacing: "-0.03em" }}>
            Rolling 7-Day Food Log
          </div>
          <div style={{ fontSize: 26, color: "#a3a3a3" }}>
            Daily meals, macros, water, and walking telemetry.
          </div>
        </div>

        <div style={{ display: "flex", gap: 24 }}>
          {[
            { label: "Avg Calories", value: `${avgKcal} kcal`, accent: "#f8fafc" },
            { label: "Avg Protein", value: `${avgProtein} g`, accent: "#34d399" },
            { label: "Logged Days", value: `${logged.length} / 7`, accent: "#fde047" },
          ].map((stat) => (
            <div
              key={stat.label}
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 8,
                flex: 1,
                padding: "24px 28px",
                borderRadius: 16,
                background: "rgba(255,255,255,0.04)",
                border: "1px solid rgba(255,255,255,0.1)",
              }}
            >
              <div style={{ fontSize: 20, color: "#94a3b8" }}>{stat.label}</div>
              <div style={{ fontSize: 44, fontWeight: 700, color: stat.accent }}>{stat.value}</div>
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size }
  );
}
