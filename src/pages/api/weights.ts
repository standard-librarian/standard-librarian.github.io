import type { APIRoute } from "astro";
import { isAuthorizedApiRequest } from "@/lib/auth";
import { todayCairoISO } from "@/lib/daily-food";
import { ensureWeightsSchema, getDb } from "@/lib/db";
import { buildPublicWeightProgress, loadMergedWeights } from "@/lib/weights";
import { jsonWithEtag } from "@/lib/http-cache";
import { invalidateTag } from "@/lib/core/ttl-cache";

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function json(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...headers },
  });
}

export const GET: APIRoute = async ({ request, url }) => {
  const wantsFull = url.searchParams.get("full") === "1";
  if (wantsFull && (await isAuthorizedApiRequest(request))) {
    const freshEntries = await loadMergedWeights({ fresh: true });
    const freshProgress = buildPublicWeightProgress(freshEntries);
    const latest = freshEntries[freshEntries.length - 1] ?? null;
    const start = freshEntries[0] ?? null;
    return json(
      {
        ok: true,
        count: freshEntries.length,
        start,
        latest,
        total_change_kg: freshProgress.total_delta_kg,
        entries: freshEntries,
        progress: freshProgress,
      },
      200,
      { "Cache-Control": "no-store, max-age=0", "Access-Control-Allow-Origin": "*" }
    );
  }

  const entries = await loadMergedWeights();
  const progress = buildPublicWeightProgress(entries);
  return jsonWithEtag(
    request,
    { ok: true, mode: "progress_only", ...progress },
    { cacheControl: "public, s-maxage=60, stale-while-revalidate=300" }
  );
};

export const POST: APIRoute = async ({ request }) => {
  if (!(await isAuthorizedApiRequest(request))) {
    return json(
      { ok: false, error: "Unauthorized. Provide Authorization: Bearer <WEIGHT_API_KEY or ADMIN_PASSWORD>." },
      401
    );
  }

  if (!process.env.TURSO_DATABASE_URL) {
    return json({ ok: false, error: "TURSO_DATABASE_URL is not configured on this deployment." }, 503);
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return json({ ok: false, error: "Invalid JSON body." }, 400);
  }

  const rawWeight = body.weight_kg ?? body.kg ?? body.weight;
  const weightKg = typeof rawWeight === "string" ? Number(rawWeight) : Number(rawWeight);
  if (!Number.isFinite(weightKg) || weightKg < 35 || weightKg > 300) {
    return json({ ok: false, error: "Provide a valid weight_kg (or kg) between 35 and 300." }, 400);
  }

  const date = typeof body.date === "string" && body.date.trim() ? body.date.trim() : todayCairoISO();
  if (!ISO_DATE_RE.test(date)) {
    return json({ ok: false, error: "Invalid date format; expected YYYY-MM-DD." }, 400);
  }

  const roundedKg = Math.round(weightKg * 10) / 10;
  const source = typeof body.source === "string" && body.source.trim() ? body.source.trim().slice(0, 48) : "curl";
  const notes =
    typeof body.notes === "string"
      ? body.notes.trim().slice(0, 240)
      : typeof body.note === "string"
        ? body.note.trim().slice(0, 240)
        : "";

  await ensureWeightsSchema();
  const now = new Date().toISOString();
  await getDb().execute({
    sql: `INSERT INTO weights (date, weight_kg, source, notes, updated_at)
          VALUES (?, ?, ?, ?, ?)
          ON CONFLICT(date) DO UPDATE SET
            weight_kg = excluded.weight_kg,
            source = excluded.source,
            notes = excluded.notes,
            updated_at = excluded.updated_at`,
    args: [date, roundedKg, source, notes, now],
  });

  invalidateTag("weights");
  const entries = await loadMergedWeights({ fresh: true });
  const progress = buildPublicWeightProgress(entries);

  return json(
    {
      ok: true,
      saved_date: date,
      total_entries: entries.length,
      total_delta_kg: progress.total_delta_kg,
      latest_step_kg: progress.latest_step_kg,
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
  if (!ISO_DATE_RE.test(date)) {
    return json({ ok: false, error: "Pass ?date=YYYY-MM-DD." }, 400);
  }

  await ensureWeightsSchema();
  await getDb().execute({ sql: "DELETE FROM weights WHERE date = ?", args: [date] });
  invalidateTag("weights");
  const entries = await loadMergedWeights({ fresh: true });
  return json({ ok: true, deleted: date, total_entries: entries.length });
};
