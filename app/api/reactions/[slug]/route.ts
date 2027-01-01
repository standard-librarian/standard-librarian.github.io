import { NextRequest, NextResponse } from "next/server";
import { getDb, ensureReactionsSchema, ensureSchema, getReactionsForPost } from "@/lib/db";

const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,120}$/;

function isValidEmoji(input: unknown): input is string {
  if (typeof input !== "string") return false;
  const trimmed = input.trim();
  if (!trimmed || trimmed.length > 16) return false;
  // Reject ASCII-only text/HTML/control chars; allow standard Unicode emoji / pictographs
  if (/[<>&"'`\s\x00-\x1f]/.test(trimmed)) return false;
  return /\p{Extended_Pictographic}/u.test(trimmed);
}

export async function GET(
  _req: NextRequest,
  { params }: { params: { slug: string } }
) {
  if (!SLUG_RE.test(params.slug)) {
    return NextResponse.json([]);
  }
  try {
    const reactions = await getReactionsForPost(params.slug);
    return NextResponse.json(reactions);
  } catch {
    return NextResponse.json([]);
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { slug: string } }
) {
  if (!SLUG_RE.test(params.slug)) {
    return NextResponse.json({ error: "Invalid slug" }, { status: 400 });
  }

  let body: { emoji?: unknown; delta?: unknown };
  try {
    body = (await request.json()) as { emoji?: unknown; delta?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { emoji, delta } = body;
  if (!isValidEmoji(emoji) || (delta !== 1 && delta !== -1)) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  await ensureSchema();
  const db = getDb();
  const postCheck = await db.execute({
    sql: "SELECT 1 FROM posts WHERE slug = ? LIMIT 1",
    args: [params.slug],
  });
  if (postCheck.rows.length === 0) {
    return NextResponse.json({ error: "Post not found" }, { status: 404 });
  }

  await ensureReactionsSchema();
  await db.execute({
    sql: `INSERT INTO reactions (post_slug, emoji, count) VALUES (?, ?, MAX(0, ?))
          ON CONFLICT(post_slug, emoji) DO UPDATE SET count = MAX(0, count + ?)`,
    args: [params.slug, emoji.trim(), delta, delta],
  });

  const result = await db.execute({
    sql: "SELECT count FROM reactions WHERE post_slug = ? AND emoji = ?",
    args: [params.slug, emoji.trim()],
  });

  const count = Number(result.rows[0]?.count ?? 0);
  return NextResponse.json({ emoji: emoji.trim(), count });
}
