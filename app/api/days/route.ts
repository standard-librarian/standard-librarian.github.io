import { revalidatePath, revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { isAuthorizedApiRequest } from "@/lib/auth";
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
import { jsonWithEtag } from "@/lib/http-cache";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const authCheck = req.nextUrl.searchParams.get("auth");
  if (authCheck === "1" || authCheck === "true") {
    return NextResponse.json(
      { ok: true, authenticated: await isAuthorizedApiRequest(req) },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const dateParam = (req.nextUrl.searchParams.get("date") || "").trim();
  const weekParam = (req.nextUrl.searchParams.get("week") || "").trim();
  const endParam = (req.nextUrl.searchParams.get("end") || "").trim();
  const fresh = req.nextUrl.searchParams.get("fresh") === "1";

  const respond = (payload: unknown) =>
    fresh
      ? NextResponse.json(payload, { headers: { "Cache-Control": "no-store" } })
      : jsonWithEtag(req, payload, {
          cacheControl: "public, s-maxage=60, stale-while-revalidate=300",
        });

  if (dateParam) {
    if (!isValidIsoDate(dateParam)) {
      return NextResponse.json(
        { ok: false, error: "Invalid date format; expected YYYY-MM-DD." },
        { status: 400 }
      );
    }
    const day = await loadDailyFood(dateParam, { fresh });
    return respond({ ok: true, date: dateParam, day });
  }

  const allDays = await loadAllDailyFoods({ fresh });

  if (weekParam === "this" || weekParam === "current") {
    const wk = getCurrentWeekEndingSaturday(endParam || undefined);
    const byDate = new Map(allDays.map((d) => [d.date, d]));
    const days = wk.dates.map((dt) => ({
      date: dt,
      log: byDate.get(dt) ?? null,
    }));
    return respond({ ok: true, start: wk.startIso, end: wk.endIso, days });
  }

  if (weekParam === "last" || endParam) {
    const wk = getWeekEndingSaturday(endParam || undefined);
    const byDate = new Map(allDays.map((d) => [d.date, d]));
    const days = wk.dates.map((dt) => ({
      date: dt,
      log: byDate.get(dt) ?? null,
    }));
    return respond({ ok: true, start: wk.startIso, end: wk.endIso, days });
  }

  return respond({ ok: true, count: allDays.length, days: allDays });
}

export async function POST(req: NextRequest) {
  if (!(await isAuthorizedApiRequest(req))) {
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
  if (!(await isAuthorizedApiRequest(req))) {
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
