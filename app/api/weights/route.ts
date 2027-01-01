import { revalidatePath, revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { ensureWeightsSchema, getDb } from "@/lib/db";
import { buildPublicWeightProgress, loadMergedWeights } from "@/lib/weights";

export const dynamic = "force-dynamic";

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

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

function todayCairoISO(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Cairo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === "year")?.value ?? "2027";
  const m = parts.find((p) => p.type === "month")?.value ?? "01";
  const d = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${y}-${m}-${d}`;
}

export async function GET(req: NextRequest) {
  const entries = await loadMergedWeights({ fresh: true });
  const progress = buildPublicWeightProgress(entries);
  revalidateTag("weights");
  revalidatePath("/weight");
  const headers = {
    "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
    "Access-Control-Allow-Origin": "*",
  };

  // Absolute weights are only returned to authenticated requests with ?full=1
  const wantsFull = req.nextUrl.searchParams.get("full") === "1";
  if (wantsFull && isAuthorized(req)) {
    const freshEntries = await loadMergedWeights({ fresh: true });
    const freshProgress = buildPublicWeightProgress(freshEntries);
    const latest = freshEntries[freshEntries.length - 1] ?? null;
    const start = freshEntries[0] ?? null;
    return NextResponse.json(
      {
        ok: true,
        count: freshEntries.length,
        start,
        latest,
        total_change_kg: freshProgress.total_delta_kg,
        entries: freshEntries,
        progress: freshProgress,
      },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
          "Access-Control-Allow-Origin": "*",
        },
      }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      mode: "progress_only",
      ...progress,
    },
    { headers }
  );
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
      { ok: false, error: "TURSO_DATABASE_URL is not configured on this deployment." },
      { status: 503 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
  }

  const rawWeight = body.weight_kg ?? body.kg ?? body.weight;
  const weightKg = typeof rawWeight === "string" ? Number(rawWeight) : Number(rawWeight);
  if (!Number.isFinite(weightKg) || weightKg < 35 || weightKg > 300) {
    return NextResponse.json(
      { ok: false, error: "Provide a valid weight_kg (or kg) between 35 and 300." },
      { status: 400 }
    );
  }

  const date = typeof body.date === "string" && body.date.trim() ? body.date.trim() : todayCairoISO();
  if (!ISO_DATE_RE.test(date)) {
    return NextResponse.json(
      { ok: false, error: "Invalid date format; expected YYYY-MM-DD." },
      { status: 400 }
    );
  }

  const roundedKg = Math.round(weightKg * 10) / 10;
  const source = typeof body.source === "string" && body.source.trim() ? body.source.trim().slice(0, 48) : "curl";
  const notes = typeof body.notes === "string"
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

  const entries = await loadMergedWeights({ fresh: true });
  const progress = buildPublicWeightProgress(entries);
  revalidateTag("weights");
  revalidatePath("/weight");

  return NextResponse.json(
    {
      ok: true,
      saved_date: date,
      total_entries: entries.length,
      total_delta_kg: progress.total_delta_kg,
      latest_step_kg: progress.latest_step_kg,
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
  if (!ISO_DATE_RE.test(date)) {
    return NextResponse.json({ ok: false, error: "Pass ?date=YYYY-MM-DD." }, { status: 400 });
  }

  await ensureWeightsSchema();
  await getDb().execute({ sql: "DELETE FROM weights WHERE date = ?", args: [date] });
  const entries = await loadMergedWeights({ fresh: true });
  revalidateTag("weights");
  revalidatePath("/weight");
  return NextResponse.json({ ok: true, deleted: date, total_entries: entries.length });
}
