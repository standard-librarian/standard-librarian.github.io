import type { APIRoute } from "astro";
import { getDb, ensureReactionsSchema, ensureSchema, getReactionsForPost } from "@/lib/db";

const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,120}$/;

function isValidEmoji(input: unknown): input is string {
  if (typeof input !== "string") return false;
  const trimmed = input.trim();
  if (!trimmed || trimmed.length > 16) return false;
  if (/[<>&"'`\s\x00-\x1f]/.test(trimmed)) return false;
  return /\p{Extended_Pictographic}/u.test(trimmed);
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}

export const GET: APIRoute = async ({ params }) => {
  const slug = params.slug ?? "";
  if (!SLUG_RE.test(slug)) return json([]);
  try {
    const reactions = await getReactionsForPost(slug);
    return json(reactions);
  } catch {
    return json([]);
  }
};

export const POST: APIRoute = async ({ request, params }) => {
  const slug = params.slug ?? "";
  if (!SLUG_RE.test(slug)) return json({ error: "Invalid slug" }, 400);

  let body: { emoji?: unknown; delta?: unknown };
  try {
    body = (await request.json()) as { emoji?: unknown; delta?: unknown };
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }

  const { emoji, delta } = body;
  if (!isValidEmoji(emoji) || (delta !== 1 && delta !== -1)) {
    return json({ error: "Invalid request" }, 400);
  }

  await ensureSchema();
  const db = getDb();
  const postCheck = await db.execute({
    sql: "SELECT 1 FROM posts WHERE slug = ? LIMIT 1",
    args: [slug],
  });
  if (postCheck.rows.length === 0) {
    return json({ error: "Post not found" }, 404);
  }

  await ensureReactionsSchema();
  await db.execute({
    sql: `INSERT INTO reactions (post_slug, emoji, count) VALUES (?, ?, MAX(0, ?))
          ON CONFLICT(post_slug, emoji) DO UPDATE SET count = MAX(0, count + ?)`,
    args: [slug, emoji.trim(), delta, delta],
  });

  const result = await db.execute({
    sql: "SELECT count FROM reactions WHERE post_slug = ? AND emoji = ?",
    args: [slug, emoji.trim()],
  });

  return json({ emoji: emoji.trim(), count: Number(result.rows[0]?.count ?? 0) });
};
