import readingTime from "reading-time";
import { db, ensureSchema } from "@/lib/db";
import { cachedByTag } from "@/lib/core/ttl-cache";

export type Post = {
  slug: string;
  title: string;
  date: string;
  tags: string[];
  summary: string;
  readingTime: string;
  content: string;
  isUnlisted: boolean;
};

export type PostSummary = Omit<Post, "content">;

type GetAllPostsOptions = {
  includeUnlisted?: boolean;
};

function rowToPost(row: Record<string, unknown>): Post {
  const content = String(row.content ?? "");
  return {
    slug: String(row.slug),
    title: String(row.title),
    date: String(row.date),
    tags: JSON.parse(String(row.tags ?? "[]")),
    summary: String(row.summary ?? ""),
    readingTime: String(row.reading_time ?? readingTime(content).text),
    content,
    isUnlisted: Boolean(Number(row.is_unlisted ?? 0)),
  };
}

function rowToPostSummary(row: Record<string, unknown>): PostSummary {
  return {
    slug: String(row.slug),
    title: String(row.title),
    date: String(row.date),
    tags: JSON.parse(String(row.tags ?? "[]")),
    summary: String(row.summary ?? ""),
    readingTime: String(row.reading_time ?? ""),
    isUnlisted: Boolean(Number(row.is_unlisted ?? 0)),
  };
}

async function fetchPublicPostSummariesUncached(): Promise<PostSummary[]> {
  if (!process.env.TURSO_DATABASE_URL) return [];
  await ensureSchema();
  const result = await db.execute(
    "SELECT slug, title, date, tags, summary, reading_time, is_unlisted FROM posts WHERE is_unlisted = 0 ORDER BY date DESC"
  );
  return result.rows.map((r) => rowToPostSummary(r as Record<string, unknown>));
}

export async function getPostSummaries(
  options: GetAllPostsOptions = {}
): Promise<PostSummary[]> {
  if (!process.env.TURSO_DATABASE_URL) return [];
  if (options.includeUnlisted) {
    await ensureSchema();
    const result = await db.execute(
      "SELECT slug, title, date, tags, summary, reading_time, is_unlisted FROM posts ORDER BY date DESC"
    );
    return result.rows.map((r) => rowToPostSummary(r as Record<string, unknown>));
  }
  return cachedByTag("public-post-summaries", fetchPublicPostSummariesUncached, {
    ttlSeconds: 300,
    tags: ["posts"],
  });
}

export async function getAllPosts(
  options: GetAllPostsOptions = {}
): Promise<Post[]> {
  if (!process.env.TURSO_DATABASE_URL) return [];
  await ensureSchema();
  const result = await db.execute(
    options.includeUnlisted
      ? "SELECT * FROM posts ORDER BY date DESC"
      : "SELECT * FROM posts WHERE is_unlisted = 0 ORDER BY date DESC"
  );
  return result.rows.map((r) => rowToPost(r as Record<string, unknown>));
}

export async function getPostSlugs(
  options: GetAllPostsOptions = {}
): Promise<string[]> {
  if (!process.env.TURSO_DATABASE_URL) return [];
  await ensureSchema();
  const result = await db.execute(
    options.includeUnlisted
      ? "SELECT slug FROM posts"
      : "SELECT slug FROM posts WHERE is_unlisted = 0"
  );
  return result.rows.map((r) => String(r.slug));
}

export async function getPostBySlug(slug: string): Promise<Post | null> {
  if (!process.env.TURSO_DATABASE_URL) return null;
  await ensureSchema();
  const result = await db.execute({
    sql: "SELECT * FROM posts WHERE slug = ?",
    args: [slug],
  });
  if (result.rows.length === 0) return null;
  return rowToPost(result.rows[0] as Record<string, unknown>);
}
