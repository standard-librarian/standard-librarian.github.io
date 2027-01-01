import { revalidatePath, revalidateTag } from "next/cache";
import { ensureDailyFoodSchema, getDb } from "@/lib/db";
import {
  dateToPath,
  loadDailyFood,
  todayCairoISO,
} from "@/lib/daily-food";
import {
  BASELINE_DAILY_FOODS,
  type DailyFoodLog,
} from "@/lib/daily-food-baseline";
import {
  validateFoodIngestInput,
  type IngestMode,
} from "@/lib/food-ingest";

export type PersistFoodIngestResult =
  | {
      ok: true;
      date: string;
      mode: IngestMode;
      addedCount: number;
      warnings: string[];
      day: DailyFoodLog | null;
    }
  | {
      ok: false;
      status: number;
      error: string;
    };

/**
 * Reusable server-side persistence handler for daily food ingestion.
 * Shared by POST /api/days, /days/ingest, and ready for future Remote MCP (/mcp) tools.
 */
export async function persistDailyFoodIngest(
  rawInput: unknown,
  opts?: { defaultMode?: IngestMode }
): Promise<PersistFoodIngestResult> {
  if (!process.env.TURSO_DATABASE_URL) {
    return {
      ok: false,
      status: 503,
      error: "TURSO_DATABASE_URL is not configured.",
    };
  }

  const parsed = validateFoodIngestInput(rawInput, {
    fallbackDate: todayCairoISO(),
    defaultMode: opts?.defaultMode ?? "append",
  });

  if (!parsed.ok) {
    return { ok: false, status: 400, error: parsed.error };
  }

  const { payload, warnings } = parsed;
  const { date, mode, items } = payload;

  await ensureDailyFoodSchema();
  const db = getDb();
  const now = new Date().toISOString();

  if (mode === "replace") {
    await db.execute({
      sql: "DELETE FROM daily_food_items WHERE date = ?",
      args: [date],
    });
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const itemId = it.id || `${date}-${Date.now()}-${i}`;
      await db.execute({
        sql: `INSERT INTO daily_food_items
          (id, date, time, title, calories, protein_g, carbs_g, fat_g, sodium_mg, potassium_mg, image_url, note, sort_order, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          itemId,
          date,
          it.time,
          it.title,
          it.calories,
          it.protein_g,
          it.carbs_g,
          it.fat_g,
          it.sodium_mg,
          it.potassium_mg,
          it.image_url,
          it.note,
          i,
          now,
        ],
      });
    }
  } else if (items.length > 0) {
    // Append mode: inspect current DB rows for this date
    const metaRes = await db.execute({
      sql: "SELECT COUNT(*) AS cnt, COALESCE(MAX(sort_order), -1) AS max_sort FROM daily_food_items WHERE date = ?",
      args: [date],
    });
    const existingCount = Number(metaRes.rows[0]?.cnt ?? 0);
    let nextSort = Number(metaRes.rows[0]?.max_sort ?? -1) + 1;

    // If this date has static baseline meals and 0 DB rows so far, seed baseline meals first
    // so appending new items does not shadow/hide the baseline meals.
    if (existingCount === 0) {
      const baselineDay = BASELINE_DAILY_FOODS.find((d) => d.date === date);
      if (baselineDay && baselineDay.items.length > 0) {
        for (let b = 0; b < baselineDay.items.length; b++) {
          const baseItem = baselineDay.items[b];
          await db.execute({
            sql: `INSERT OR IGNORE INTO daily_food_items
              (id, date, time, title, calories, protein_g, carbs_g, fat_g, sodium_mg, potassium_mg, image_url, note, sort_order, updated_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            args: [
              baseItem.id,
              date,
              baseItem.time,
              baseItem.title,
              Math.round(baseItem.calories),
              baseItem.protein_g,
              baseItem.carbs_g ?? null,
              baseItem.fat_g ?? null,
              baseItem.sodium_mg ?? null,
              baseItem.potassium_mg ?? null,
              baseItem.image_url,
              baseItem.note ?? "",
              b,
              now,
            ],
          });
        }
        nextSort = baselineDay.items.length;
      }
    }

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const itemId = it.id || `${date}-${Date.now()}-${i}`;
      await db.execute({
        sql: `INSERT INTO daily_food_items
          (id, date, time, title, calories, protein_g, carbs_g, fat_g, sodium_mg, potassium_mg, image_url, note, sort_order, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(id) DO UPDATE SET
            time = excluded.time,
            title = excluded.title,
            calories = excluded.calories,
            protein_g = excluded.protein_g,
            carbs_g = excluded.carbs_g,
            fat_g = excluded.fat_g,
            sodium_mg = excluded.sodium_mg,
            potassium_mg = excluded.potassium_mg,
            image_url = excluded.image_url,
            note = excluded.note,
            updated_at = excluded.updated_at`,
        args: [
          itemId,
          date,
          it.time,
          it.title,
          it.calories,
          it.protein_g,
          it.carbs_g,
          it.fat_g,
          it.sodium_mg,
          it.potassium_mg,
          it.image_url,
          it.note,
          nextSort + i,
          now,
        ],
      });
    }
  }

  // Recompute day summary row cleanly from persisted items + any explicit day overrides
  const existing = await loadDailyFood(date, { fresh: true });
  const itemSumCal = existing
    ? existing.items.reduce((acc, x) => acc + x.calories, 0)
    : 0;
  const itemSumProt = existing
    ? Math.round(existing.items.reduce((acc, x) => acc + x.protein_g, 0))
    : 0;

  const totalCalories =
    payload.total_calories !== undefined
      ? payload.total_calories
      : mode === "replace"
        ? itemSumCal
        : itemSumCal || existing?.total_calories || 0;

  const totalProtein =
    payload.total_protein !== undefined
      ? payload.total_protein
      : mode === "replace"
        ? itemSumProt
        : itemSumProt || existing?.total_protein || 0;

  const waterLiters =
    payload.water_liters !== undefined
      ? payload.water_liters
      : existing?.water_liters ?? 0;

  const walkMinutes =
    payload.walk_minutes !== undefined
      ? payload.walk_minutes
      : existing?.walk_minutes ?? 0;

  const status = payload.status ?? existing?.status ?? "in_progress";
  const notes =
    payload.notes !== undefined ? payload.notes : existing?.notes ?? "";

  await db.execute({
    sql: `INSERT INTO daily_food_logs (date, total_calories, total_protein, water_liters, walk_minutes, status, notes, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(date) DO UPDATE SET
            total_calories = excluded.total_calories,
            total_protein = excluded.total_protein,
            water_liters = excluded.water_liters,
            walk_minutes = excluded.walk_minutes,
            status = excluded.status,
            notes = excluded.notes,
            updated_at = excluded.updated_at`,
    args: [date, totalCalories, totalProtein, waterLiters, walkMinutes, status, notes, now],
  });

  const saved = await loadDailyFood(date, { fresh: true });
  revalidateTag("daily-food");
  revalidatePath(dateToPath(date));
  revalidatePath("/foods");
  revalidatePath("/foods/latest");
  revalidatePath("/days");
  revalidatePath("/this-week");
  revalidatePath("/last-week");

  return {
    ok: true,
    date,
    mode,
    addedCount: items.length,
    warnings,
    day: saved,
  };
}
