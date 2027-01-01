import type { APIRoute } from "astro";
import { getAllPosts } from "@/lib/posts";
import { db, ensureSchema } from "@/lib/db";
import { isAdmin } from "@/lib/auth";
import { normalizePostSlug } from "@/lib/post-slugs";
import { invalidateTag } from "@/lib/core/ttl-cache";

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}

export const GET: APIRoute = async () => {
  const posts = await getAllPosts();
  return json(posts);
};

export const POST: APIRoute = async ({ request }) => {
  if (!(await isAdmin(request))) {
    return json({ error: "Unauthorized" }, 401);
  }

  const body = (await request.json()) as Record<string, unknown>;
  const { slug, title, date, tags, summary, content, reading_time, isUnlisted } = body;
  const normalizedSlug = normalizePostSlug(String(slug ?? ""));

  if (!normalizedSlug) {
    return json({ error: "Slug is required" }, 400);
  }

  await ensureSchema();
  await db.execute({
    sql: `INSERT INTO posts (slug, title, date, tags, summary, content, reading_time, is_unlisted)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      normalizedSlug,
      String(title ?? ""),
      String(date ?? ""),
      JSON.stringify(tags ?? []),
      String(summary ?? ""),
      String(content ?? ""),
      String(reading_time ?? ""),
      isUnlisted ? 1 : 0,
    ],
  });

  invalidateTag("posts");
  return json({ ok: true });
};
