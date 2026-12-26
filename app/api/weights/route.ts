import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { ensureWeightsSchema, getDb } from "@/lib/db";
import { BASELINE_WEIGHTS, type WeightEntry } from "@/lib/weights-baseline";

export const dynamic = "force-dynamic";

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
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
  const y = parts.find((p) => p.type === "year")?.value ?? "2026";
  const m = parts.find((p) => p.type === "month")?.value ?? "01";
  const d = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${y}-${m}-${d}`;
}

async function loadMergedWeights(): Promise<WeightEntry[]> {
  const byDate = new Map<string, WeightEntry>();
  for (const row of BASELINE_WEIGHTS) {
    byDate.set(row.date, { ...row });
  }

  if (process.env.TURSO_DATABASE_URL) {
    try {
      await ensureWeightsSchema();
      const res = await getDb().execute(
        "SELECT date, weight_kg, source, notes FROM weights ORDER BY date ASC"
      );
      for (const r of res.rows) {
        const date = String(r.date);
        const weight_kg = Math.round(Number(r.weight_kg) * 10) / 10;
        if (ISO_DATE_RE.test(date) && Number.isFinite(weight_kg)) {
          byDate.set(date, {
            date,
            weight_kg,
            source: String(r.source || "curl"),
            notes: String(r.notes || ""),
          });
        }
      }
    } catch (err) {
      console.error("[api/weights] Turso read failed; serving baseline:", err);
    }
  }

  return Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
}

export async function GET() {
  const entries = await loadMergedWeights();
  const latest = entries[entries.length - 1] ?? null;
  const start = entries[0] ?? null;
  return NextResponse.json(
    {
      ok: true,
      count: entries.length,
      start,
      latest,
      total_change_kg:
        start && latest ? Math.round((latest.weight_kg - start.weight_kg) * 10) / 10 : 0,
      entries,
    },
    {
      headers: {
        "Cache-Control": "no-store, max-age=0",
        "Access-Control-Allow-Origin": "*",
      },
    }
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

  const entries = await loadMergedWeights();
  const latest = entries[entries.length - 1] ?? null;

  return NextResponse.json(
    {
      ok: true,
      saved: { date, weight_kg: roundedKg, source, notes },
      total_entries: entries.length,
      latest,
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
  const entries = await loadMergedWeights();
  return NextResponse.json({ ok: true, deleted: date, total_entries: entries.length });
}
