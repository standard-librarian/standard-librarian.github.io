import { revalidatePath, revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { ensureDailyFoodSchema, getDb } from "@/lib/db";
import {
  dateToPath,
  getCurrentWeekEndingSaturday,
  getWeekEndingSaturday,
  isValidIsoDate,
  loadAllDailyFoods,
  loadDailyFood,
} from "@/lib/daily-food";
import { persistDailyFoodIngest } from "@/lib/food-ingest-server";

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
  const authCheck = req.nextUrl.searchParams.get("auth");
  if (authCheck === "1" || authCheck === "true") {
    return NextResponse.json(
      { ok: true, authenticated: isAuthorized(req) },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const dateParam = (req.nextUrl.searchParams.get("date") || "").trim();
  const weekParam = (req.nextUrl.searchParams.get("week") || "").trim();
  const endParam = (req.nextUrl.searchParams.get("end") || "").trim();
  const fresh = req.nextUrl.searchParams.get("fresh") === "1";

  const headers: Record<string, string> = fresh
    ? { "Cache-Control": "no-store" }
    : {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        "Access-Control-Allow-Origin": "*",
      };

  if (dateParam) {
    if (!isValidIsoDate(dateParam)) {
      return NextResponse.json(
        { ok: false, error: "Invalid date format; expected YYYY-MM-DD." },
        { status: 400 }
      );
    }
    const day = await loadDailyFood(dateParam, { fresh });
    return NextResponse.json({ ok: true, date: dateParam, day }, { headers });
  }

  const allDays = await loadAllDailyFoods({ fresh });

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

export async function POST(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json(
      {
        ok: false,
        error: "Unauthorized. Sign in as owner or provide Authorization: Bearer <ADMIN_PASSWORD or WEIGHT_API_KEY>.",
      },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
  }

  const result = await persistDailyFoodIngest(body, { defaultMode: "append" });
  if (!result.ok) {
    return NextResponse.json({ ok: false, error: result.error }, { status: result.status });
  }

  return NextResponse.json(
    {
      ok: true,
      date: result.date,
      mode: result.mode,
      addedCount: result.addedCount,
      warnings: result.warnings,
      day: result.day,
    },
    { status: 201 }
  );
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
    revalidatePath(dateToPath(date));
    revalidatePath("/foods");
    revalidatePath("/foods/latest");
    revalidatePath("/days");
    revalidatePath("/this-week");
    revalidatePath("/last-week");
    return NextResponse.json({ ok: true, date, deletedItemId: itemId });
  }
  await db.execute({ sql: "DELETE FROM daily_food_items WHERE date = ?", args: [date] });
  await db.execute({ sql: "DELETE FROM daily_food_logs WHERE date = ?", args: [date] });
  revalidateTag("daily-food");
  revalidatePath(dateToPath(date));
  revalidatePath("/foods");
  revalidatePath("/foods/latest");
  revalidatePath("/days");
  revalidatePath("/this-week");
  revalidatePath("/last-week");
  return NextResponse.json({ ok: true, deletedDate: date });
}
