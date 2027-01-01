import { revalidatePath, revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { ensureDailyFoodSchema, getDb } from "@/lib/db";
import {
  getCurrentWeekEndingSaturday,
  getWeekEndingSaturday,
  isValidIsoDate,
  loadAllDailyFoods,
  loadDailyFood,
  todayCairoISO,
} from "@/lib/daily-food";

export const dynamic = "force-dynamic";

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function isAuthorized(req: NextRequest): boolean {
  if (isAdmin(req)) return true;
  const auth = req.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ")
    ? auth.slice(7).trim()
    : (req.headers.get("x-api-key") || "").trim();
  if (!token) return false;

  const candidates = [process.env.WEIGHT_API_KEY, process.env.ADMIN_PASSWORD].filter(
    (v): v is string => typeof v === "string" && v.length > 0
  );
  return candidates.some((secret) => safeEqual(token, secret));
}

export async function GET(req: NextRequest) {
  const dateParam = (req.nextUrl.searchParams.get("date") || "").trim();
  const weekParam = (req.nextUrl.searchParams.get("week") || "").trim();
  const endParam = (req.nextUrl.searchParams.get("end") || "").trim();

  const headers = {
    "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
    "Access-Control-Allow-Origin": "*",
  };

  if (dateParam) {
    if (!isValidIsoDate(dateParam)) {
      return NextResponse.json({ ok: false, error: "Invalid date format; expected YYYY-MM-DD." }, { status: 400 });
    }
    const day = await loadDailyFood(dateParam);
    return NextResponse.json({ ok: true, date: dateParam, day }, { headers });
  }

  const allDays = await loadAllDailyFoods();

  if (weekParam === "this" || weekParam === "current") {
    const wk = getCurrentWeekEndingSaturday(endParam || undefined);
    const byDate = new Map(allDays.map((d) => [d.date, d]));
    const days = wk.dates.map((dt) => ({
      date: dt,
      log: byDate.get(dt) ?? null,
    }));
    return NextResponse.json(
      { ok: true, start: wk.startIso, end: wk.endIso, days },
      { headers }
    );
  }

  if (weekParam === "last" || endParam) {
    const wk = getWeekEndingSaturday(endParam || undefined);
    const byDate = new Map(allDays.map((d) => [d.date, d]));
    const days = wk.dates.map((dt) => ({
      date: dt,
      log: byDate.get(dt) ?? null,
    }));
    return NextResponse.json(
      { ok: true, start: wk.startIso, end: wk.endIso, days },
      { headers }
    );
  }

  return NextResponse.json({ ok: true, count: allDays.length, days: allDays }, { headers });
}

interface IncomingItem {
  id?: string;
  time?: string;
  title?: string;
  calories?: number;
  protein_g?: number;
  carbs_g?: number | null;
  fat_g?: number | null;
  sodium_mg?: number | null;
  potassium_mg?: number | null;
  image_url?: string;
  note?: string;
}

export async function POST(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized. Provide Authorization: Bearer <WEIGHT_API_KEY or ADMIN_PASSWORD>." },
      { status: 401 }
    );
  }
  if (!process.env.TURSO_DATABASE_URL) {
    return NextResponse.json(
      { ok: false, error: "TURSO_DATABASE_URL is not configured." },
      { status: 503 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
  }

  const date =
    typeof body.date === "string" && body.date.trim()
      ? body.date.trim()
      : todayCairoISO();
  if (!isValidIsoDate(date)) {
    return NextResponse.json({ ok: false, error: "Invalid date; expected YYYY-MM-DD." }, { status: 400 });
  }

  await ensureDailyFoodSchema();
  const db = getDb();
  const now = new Date().toISOString();

  // If items array is passed, replace items for that date
  if (Array.isArray(body.items)) {
    await db.execute({ sql: "DELETE FROM daily_food_items WHERE date = ?", args: [date] });
    const list = body.items as IncomingItem[];
    for (let i = 0; i < list.length; i++) {
      const it = list[i];
      const title = String(it.title || "").trim();
      if (!title) continue;
      const itemId = (it.id && String(it.id).trim()) || `${date}-${Date.now()}-${i}`;
      await db.execute({
        sql: `INSERT INTO daily_food_items
          (id, date, time, title, calories, protein_g, carbs_g, fat_g, sodium_mg, potassium_mg, image_url, note, sort_order, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          itemId,
          date,
          String(it.time || "").trim().slice(0, 16),
          title.slice(0, 240),
          Math.round(Number(it.calories || 0)),
          Number(it.protein_g || 0),
          it.carbs_g === undefined || it.carbs_g === null ? null : Number(it.carbs_g),
          it.fat_g === undefined || it.fat_g === null ? null : Number(it.fat_g),
          it.sodium_mg === undefined || it.sodium_mg === null ? null : Math.round(Number(it.sodium_mg)),
          it.potassium_mg === undefined || it.potassium_mg === null ? null : Math.round(Number(it.potassium_mg)),
          String(it.image_url || "/days/images/clean-cut-plate.jpg").trim().slice(0, 500),
          String(it.note || "").trim().slice(0, 240),
          i,
          now,
        ],
      });
    }
  } else if (body.item && typeof body.item === "object") {
    // Append or upsert a single meal item
    const it = body.item as IncomingItem;
    const title = String(it.title || "").trim();
    if (!title) {
      return NextResponse.json({ ok: false, error: "item.title is required." }, { status: 400 });
    }
    const itemId = (it.id && String(it.id).trim()) || `${date}-${Date.now()}`;
    await db.execute({
      sql: `INSERT INTO daily_food_items
        (id, date, time, title, calories, protein_g, carbs_g, fat_g, sodium_mg, potassium_mg, image_url, note, sort_order, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 99, ?)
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
        String(it.time || "").trim().slice(0, 16),
        title.slice(0, 240),
        Math.round(Number(it.calories || 0)),
        Number(it.protein_g || 0),
        it.carbs_g === undefined || it.carbs_g === null ? null : Number(it.carbs_g),
        it.fat_g === undefined || it.fat_g === null ? null : Number(it.fat_g),
        it.sodium_mg === undefined || it.sodium_mg === null ? null : Math.round(Number(it.sodium_mg)),
        it.potassium_mg === undefined || it.potassium_mg === null ? null : Math.round(Number(it.potassium_mg)),
        String(it.image_url || "/days/images/clean-cut-plate.jpg").trim().slice(0, 500),
        String(it.note || "").trim().slice(0, 240),
        now,
      ],
    });
  }

  // Upsert day-level summary row if any day fields provided (or create shell row from items)
  const existing = await loadDailyFood(date, { fresh: true });
  const totalCalories =
    body.total_calories !== undefined && body.total_calories !== null
      ? Math.round(Number(body.total_calories))
      : existing
        ? existing.items.reduce((acc, x) => acc + x.calories, 0) || existing.total_calories
        : 0;
  const totalProtein =
    body.total_protein !== undefined && body.total_protein !== null
      ? Math.round(Number(body.total_protein))
      : existing
        ? Math.round(existing.items.reduce((acc, x) => acc + x.protein_g, 0)) || existing.total_protein
        : 0;
  const waterLiters =
    body.water_liters !== undefined && body.water_liters !== null
      ? Number(body.water_liters)
      : existing?.water_liters ?? 0;
  const walkMinutes =
    body.walk_minutes !== undefined && body.walk_minutes !== null
      ? Math.round(Number(body.walk_minutes))
      : existing?.walk_minutes ?? 0;
  const status =
    typeof body.status === "string" && body.status.trim()
      ? body.status.trim().slice(0, 32)
      : existing?.status ?? "in_progress";
  const notes =
    typeof body.notes === "string"
      ? body.notes.trim().slice(0, 600)
      : existing?.notes ?? "";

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
  revalidatePath("/foods");
  revalidatePath("/foods/latest");
  revalidatePath("/days");
  revalidatePath("/this-week");
  revalidatePath("/last-week");
  return NextResponse.json({ ok: true, date, day: saved }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ ok: false, error: "Unauthorized." }, { status: 401 });
  }
  if (!process.env.TURSO_DATABASE_URL) {
    return NextResponse.json({ ok: false, error: "TURSO_DATABASE_URL not configured." }, { status: 503 });
  }

  const date = (req.nextUrl.searchParams.get("date") || "").trim();
  const itemId = (req.nextUrl.searchParams.get("itemId") || "").trim();
  if (!isValidIsoDate(date)) {
    return NextResponse.json({ ok: false, error: "Pass ?date=YYYY-MM-DD." }, { status: 400 });
  }

  await ensureDailyFoodSchema();
  const db = getDb();
  if (itemId) {
    await db.execute({ sql: "DELETE FROM daily_food_items WHERE date = ? AND id = ?", args: [date, itemId] });
    revalidateTag("daily-food");
    revalidatePath("/foods");
    revalidatePath("/foods/latest");
    revalidatePath("/days");
    return NextResponse.json({ ok: true, date, deletedItemId: itemId });
  }
  await db.execute({ sql: "DELETE FROM daily_food_items WHERE date = ?", args: [date] });
  await db.execute({ sql: "DELETE FROM daily_food_logs WHERE date = ?", args: [date] });
  revalidateTag("daily-food");
  revalidatePath("/foods");
  revalidatePath("/foods/latest");
  revalidatePath("/days");
  return NextResponse.json({ ok: true, deletedDate: date });
}
