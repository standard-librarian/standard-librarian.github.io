import type { APIRoute } from "astro";
import { isAuthorizedApiRequest } from "@/lib/auth";
import { ensureDailyFoodSchema, getDb } from "@/lib/db";
import {
  getCurrentWeekEndingSaturday,
  getWeekEndingSaturday,
  isValidIsoDate,
  loadAllDailyFoods,
  loadDailyFood,
} from "@/lib/daily-food";
import { persistDailyFoodIngest } from "@/lib/food-ingest-server";
import { jsonWithEtag } from "@/lib/http-cache";
import { invalidateTag } from "@/lib/core/ttl-cache";

function json(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...headers },
  });
}

export const GET: APIRoute = async ({ request, url }) => {
  const authCheck = url.searchParams.get("auth");
  if (authCheck === "1" || authCheck === "true") {
    return json(
      { ok: true, authenticated: await isAuthorizedApiRequest(request) },
      200,
      { "Cache-Control": "no-store" }
    );
  }

  const dateParam = (url.searchParams.get("date") || "").trim();
  const weekParam = (url.searchParams.get("week") || "").trim();
  const endParam = (url.searchParams.get("end") || "").trim();
  const fresh = url.searchParams.get("fresh") === "1";

  const respond = (payload: unknown) =>
    fresh
      ? json(payload, 200, { "Cache-Control": "no-store" })
      : jsonWithEtag(request, payload, {
          cacheControl: "public, s-maxage=60, stale-while-revalidate=300",
        });

  if (dateParam) {
    if (!isValidIsoDate(dateParam)) {
      return json({ ok: false, error: "Invalid date format; expected YYYY-MM-DD." }, 400);
    }
    const day = await loadDailyFood(dateParam, { fresh });
    return respond({ ok: true, date: dateParam, day });
  }

  const allDays = await loadAllDailyFoods({ fresh });

  if (weekParam === "this" || weekParam === "current") {
    const wk = getCurrentWeekEndingSaturday(endParam || undefined);
    const byDate = new Map(allDays.map((d) => [d.date, d]));
    const days = wk.dates.map((dt) => ({ date: dt, log: byDate.get(dt) ?? null }));
    return respond({ ok: true, start: wk.startIso, end: wk.endIso, days });
  }

  if (weekParam === "last" || endParam) {
    const wk = getWeekEndingSaturday(endParam || undefined);
    const byDate = new Map(allDays.map((d) => [d.date, d]));
    const days = wk.dates.map((dt) => ({ date: dt, log: byDate.get(dt) ?? null }));
    return respond({ ok: true, start: wk.startIso, end: wk.endIso, days });
  }

  return respond({ ok: true, count: allDays.length, days: allDays });
};

export const POST: APIRoute = async ({ request }) => {
  if (!(await isAuthorizedApiRequest(request))) {
    return json(
      {
        ok: false,
        error: "Unauthorized. Sign in as owner or provide Authorization: Bearer <ADMIN_PASSWORD or WEIGHT_API_KEY>.",
      },
      401
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: "Invalid JSON body." }, 400);
  }

  const result = await persistDailyFoodIngest(body, { defaultMode: "append" });
  if (!result.ok) {
    return json({ ok: false, error: result.error }, result.status);
  }

  return json(
    {
      ok: true,
      date: result.date,
      mode: result.mode,
      addedCount: result.addedCount,
      warnings: result.warnings,
      day: result.day,
    },
    201
  );
};

export const DELETE: APIRoute = async ({ request, url }) => {
  if (!(await isAuthorizedApiRequest(request))) {
    return json({ ok: false, error: "Unauthorized." }, 401);
  }
  if (!process.env.TURSO_DATABASE_URL) {
    return json({ ok: false, error: "TURSO_DATABASE_URL not configured." }, 503);
  }

  const date = (url.searchParams.get("date") || "").trim();
  const itemId = (url.searchParams.get("itemId") || "").trim();
  if (!isValidIsoDate(date)) {
    return json({ ok: false, error: "Pass ?date=YYYY-MM-DD." }, 400);
  }

  await ensureDailyFoodSchema();
  const db = getDb();
  if (itemId) {
    await db.execute({ sql: "DELETE FROM daily_food_items WHERE date = ? AND id = ?", args: [date, itemId] });
    invalidateTag("daily-food");
    return json({ ok: true, date, deletedItemId: itemId });
  }
  await db.execute({ sql: "DELETE FROM daily_food_items WHERE date = ?", args: [date] });
  await db.execute({ sql: "DELETE FROM daily_food_logs WHERE date = ?", args: [date] });
  invalidateTag("daily-food");
  return json({ ok: true, deletedDate: date });
};
