import { unstable_cache } from "next/cache";
import { ensureDailyFoodSchema, getDb } from "@/lib/db";
import {
  BASELINE_DAILY_FOODS,
  type DailyFoodLog,
  type DailyMealItem,
} from "@/lib/daily-food-baseline";

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidIsoDate(dateStr: string): boolean {
  if (!ISO_DATE_RE.test(dateStr)) return false;
  const [y, m, d] = dateStr.split("-").map(Number);
  if (y < 2020 || y > 2099 || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function dateToPath(isoDate: string): string {
  const [y, m, d] = isoDate.split("-");
  return `/${y}/${m}/${d}`;
}

export function parseDateParams(year: string, month: string, day: string): string | null {
  if (!/^\d{4}$/.test(year) || !/^\d{1,2}$/.test(month) || !/^\d{1,2}$/.test(day)) {
    return null;
  }
  const iso = `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  return isValidIsoDate(iso) ? iso : null;
}

export function shiftIsoDate(isoDate: string, deltaDays: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

export function todayCairoISO(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Cairo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === "year")?.value ?? "2026";
  const m = parts.find((p) => p.type === "month")?.value ?? "12";
  const d = parts.find((p) => p.type === "day")?.value ?? "27";
  return `${y}-${m}-${d}`;
}

/**
 * Returns the 7 ISO dates [Sun, Mon, Tue, Wed, Thu, Fri, Sat] for the week
 * ending on the Saturday on or before `anchorIso` (defaults to Cairo today).
 * Example: Sun 2026-12-27 -> Sat 2026-12-26, so range is 2026-12-20 .. 2026-12-26.
 */
export function getWeekEndingSaturday(anchorIso?: string): {
  startIso: string;
  endIso: string;
  dates: string[];
} {
  const base = anchorIso && isValidIsoDate(anchorIso) ? anchorIso : todayCairoISO();
  const [y, m, d] = base.split("-").map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0=Sun .. 6=Sat
  const daysSinceSat = (dow + 1) % 7; // Sat->0, Sun->1, Mon->2 ... Fri->6
  const endIso = shiftIsoDate(base, -daysSinceSat);
  const startIso = shiftIsoDate(endIso, -6);
  const dates: string[] = [];
  for (let i = 0; i < 7; i++) {
    dates.push(shiftIsoDate(startIso, i));
  }
  return { startIso, endIso, dates };
}

/**
 * Returns the 7 ISO dates [Sun, Mon, Tue, Wed, Thu, Fri, Sat] for the week
 * containing `anchorIso` (ending on the upcoming Saturday, or today if Saturday).
 * Example: Fri 2027-01-01 -> Sat 2027-01-02, so range is 2026-12-27 .. 2027-01-02.
 */
export function getCurrentWeekEndingSaturday(anchorIso?: string): {
  startIso: string;
  endIso: string;
  dates: string[];
} {
  const base = anchorIso && isValidIsoDate(anchorIso) ? anchorIso : todayCairoISO();
  const [y, m, d] = base.split("-").map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0=Sun .. 6=Sat
  const daysUntilSat = 6 - dow; // Sun->6 .. Fri->1, Sat->0
  const endIso = shiftIsoDate(base, daysUntilSat);
  const startIso = shiftIsoDate(endIso, -6);
  const dates: string[] = [];
  for (let i = 0; i < 7; i++) {
    dates.push(shiftIsoDate(startIso, i));
  }
  return { startIso, endIso, dates };
}

/**
 * Returns a rolling N-day window ending on `anchorIso` (defaults to Cairo today).
 * Example: n=7, anchor=2027-01-01 -> 2026-12-26 .. 2027-01-01 (7 dates).
 */
export function getLatestNDays(
  n = 7,
  anchorIso?: string
): {
  startIso: string;
  endIso: string;
  dates: string[];
} {
  const clamped = Math.max(1, Math.min(31, Math.round(n)));
  const endIso = anchorIso && isValidIsoDate(anchorIso) ? anchorIso : todayCairoISO();
  const startIso = shiftIsoDate(endIso, -(clamped - 1));
  const dates: string[] = [];
  for (let i = 0; i < clamped; i++) {
    dates.push(shiftIsoDate(startIso, i));
  }
  return { startIso, endIso, dates };
}

export function formatLongDate(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

export function formatShortDate(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

async function loadAllDailyFoodsUncached(): Promise<DailyFoodLog[]> {
  const map = new Map<string, DailyFoodLog>();
  for (const d of BASELINE_DAILY_FOODS) {
    map.set(d.date, {
      ...d,
      items: d.items.map((item) => ({ ...item })),
    });
  }

  if (process.env.TURSO_DATABASE_URL) {
    try {
      await ensureDailyFoodSchema();
      const db = getDb();
      const [logsRes, itemsRes] = await Promise.all([
        db.execute(
          "SELECT date, total_calories, total_protein, water_liters, walk_minutes, status, notes FROM daily_food_logs ORDER BY date DESC"
        ),
        db.execute(
          "SELECT id, date, time, title, calories, protein_g, carbs_g, fat_g, sodium_mg, potassium_mg, image_url, note, sort_order FROM daily_food_items ORDER BY date DESC, sort_order ASC, time ASC, id ASC"
        ),
      ]);

      const itemsByDate = new Map<string, DailyMealItem[]>();
      for (const r of itemsRes.rows) {
        const dt = String(r.date);
        if (!isValidIsoDate(dt)) continue;
        const arr = itemsByDate.get(dt) ?? [];
        arr.push({
          id: String(r.id),
          time: String(r.time || ""),
          title: String(r.title || ""),
          calories: Number(r.calories || 0),
          protein_g: Number(r.protein_g || 0),
          carbs_g: r.carbs_g === null || r.carbs_g === undefined ? null : Number(r.carbs_g),
          fat_g: r.fat_g === null || r.fat_g === undefined ? null : Number(r.fat_g),
          sodium_mg: r.sodium_mg === null || r.sodium_mg === undefined ? null : Number(r.sodium_mg),
          potassium_mg: r.potassium_mg === null || r.potassium_mg === undefined ? null : Number(r.potassium_mg),
          image_url: String(r.image_url || "/days/images/clean-cut-plate.jpg"),
          note: String(r.note || ""),
        });
        itemsByDate.set(dt, arr);
      }

      for (const r of logsRes.rows) {
        const dt = String(r.date);
        if (!isValidIsoDate(dt)) continue;
        const existing = map.get(dt);
        const dbItems = itemsByDate.get(dt);
        const items = dbItems && dbItems.length > 0 ? dbItems : existing?.items ?? [];
        const sumKcal = items.reduce((acc, it) => acc + it.calories, 0);
        const sumP = Math.round(items.reduce((acc, it) => acc + it.protein_g, 0));
        map.set(dt, {
          date: dt,
          total_calories:
            r.total_calories !== null && r.total_calories !== undefined
              ? Number(r.total_calories)
              : sumKcal,
          total_protein:
            r.total_protein !== null && r.total_protein !== undefined
              ? Number(r.total_protein)
              : sumP,
          water_liters: Number(r.water_liters || 0),
          walk_minutes: Number(r.walk_minutes || 0),
          status: String(r.status || "in_progress"),
          notes: String(r.notes || ""),
          items,
        });
      }

      // Also include any date that only has rows in daily_food_items
      for (const [dt, dbItems] of itemsByDate.entries()) {
        if (!map.has(dt)) {
          map.set(dt, {
            date: dt,
            total_calories: dbItems.reduce((acc, it) => acc + it.calories, 0),
            total_protein: Math.round(dbItems.reduce((acc, it) => acc + it.protein_g, 0)),
            water_liters: 0,
            walk_minutes: 0,
            status: "in_progress",
            notes: "",
            items: dbItems,
          });
        }
      }
    } catch (err) {
      console.error("[daily-food] Turso read failed; serving baseline:", err);
    }
  }

  return Array.from(map.values()).sort((a, b) => b.date.localeCompare(a.date));
}

const loadAllDailyFoodsCached = unstable_cache(
  loadAllDailyFoodsUncached,
  ["daily-food-all"],
  { revalidate: 300, tags: ["daily-food"] }
);

export async function loadAllDailyFoods(opts?: { fresh?: boolean }): Promise<DailyFoodLog[]> {
  if (opts?.fresh || process.env.VITEST) {
    return loadAllDailyFoodsUncached();
  }
  return loadAllDailyFoodsCached();
}

export async function loadDailyFood(isoDate: string, opts?: { fresh?: boolean }): Promise<DailyFoodLog | null> {
  const all = await loadAllDailyFoods(opts);
  return all.find((d) => d.date === isoDate) ?? null;
}
