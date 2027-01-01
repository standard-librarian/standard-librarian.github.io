import type { APIRoute } from "astro";
import { getPostBySlug } from "@/lib/posts";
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

export const GET: APIRoute = async ({ params }) => {
  const post = await getPostBySlug(params.slug ?? "");
  if (!post) return json({ error: "Not found" }, 404);
  return json(post);
};

export const PUT: APIRoute = async ({ request, params }) => {
  if (!(await isAdmin(request))) {
    return json({ error: "Unauthorized" }, 401);
  }

  const body = (await request.json()) as Record<string, unknown>;
  const { slug, title, date, tags, summary, content, reading_time, isUnlisted } = body;
  const normalizedSlug = normalizePostSlug(String(slug ?? params.slug ?? ""));

  if (!normalizedSlug) {
    return json({ error: "Slug is required" }, 400);
  }

  await ensureSchema();
  await db.execute({
    sql: `UPDATE posts
          SET slug = ?,
              title = ?,
              date = ?,
              tags = ?,
              summary = ?,
              content = ?,
              reading_time = ?,
              is_unlisted = ?,
              updated_at = datetime('now')
          WHERE slug = ?`,
    args: [
      normalizedSlug,
      String(title ?? ""),
      String(date ?? ""),
      JSON.stringify(tags ?? []),
      String(summary ?? ""),
      String(content ?? ""),
      String(reading_time ?? ""),
      isUnlisted ? 1 : 0,
      params.slug ?? "",
    ],
  });

  invalidateTag("posts");
  return json({ ok: true });
};

export const DELETE: APIRoute = async ({ request, params }) => {
  if (!(await isAdmin(request))) {
    return json({ error: "Unauthorized" }, 401);
  }

  await ensureSchema();
  await db.execute({
    sql: "DELETE FROM posts WHERE slug = ?",
    args: [params.slug ?? ""],
  });

  invalidateTag("posts");
  return json({ ok: true });
};
