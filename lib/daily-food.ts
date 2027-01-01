import { unstable_cache } from "next/cache";
import { ensureDailyFoodSchema, getDb } from "@/lib/db";
import {
  BASELINE_DAILY_FOODS,
  type DailyFoodLog,
  type DailyMealItem,
} from "@/lib/daily-food-baseline";
import { isValidIsoDate } from "@/lib/core/date";

export {
  dateToPath,
  formatLongDate,
  formatShortDate,
  getCurrentWeekEndingSaturday,
  getLatestNDays,
  getWeekEndingSaturday,
  isValidIsoDate,
  parseDateParams,
  shiftIsoDate,
  todayCairoISO,
} from "@/lib/core/date";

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
