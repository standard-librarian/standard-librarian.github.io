import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { APIContext } from "astro";
import { ensureSchema, getDb } from "@/lib/db";
import { getSearchItems } from "@/lib/search";
import { GET as getSitemap } from "@/src/pages/sitemap.xml";
import { GET as getRss } from "@/src/pages/rss.xml";
import { GET as getLlmsTxt } from "@/src/pages/llms.txt";
import { GET as getLlmsFullTxt } from "@/src/pages/llms-full.txt";
import { GET as listPosts, POST as createPost } from "@/src/pages/api/posts/index";
import { GET as getPostRoute, PUT as updatePostRoute } from "@/src/pages/api/posts/[slug]";
import { getPostBySlug } from "@/lib/posts";
import { createAdminSessionToken } from "@/lib/auth";
import { invalidateTag } from "@/lib/core/ttl-cache";

const cleanupSlugs = new Set<string>();
const adminPassword = "test-admin-password";

function ctx(request: Request, params: Record<string, string> = {}): APIContext {
  return {
    request,
    url: new URL(request.url),
    params,
  } as unknown as APIContext;
}

function uniqueSlug(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function makeFixture(
  overrides: Partial<{
    slug: string;
    title: string;
    summary: string;
    content: string;
    is_unlisted: number;
  }> = {}
) {
  const slug = overrides.slug ?? uniqueSlug("surface-post");
  cleanupSlugs.add(slug);

  return {
    slug,
    title: overrides.title ?? "Surface Test Post",
    date: "2026-02-10",
    tags: ["tests", "visibility"],
    summary: overrides.summary ?? "Testing public surfaces.",
    content: overrides.content ?? "## Surface Test\n\nThis post checks public outputs.",
    reading_time: "1 min read",
    is_unlisted: overrides.is_unlisted ?? 0,
  };
}

async function insertFixture(fixture: ReturnType<typeof makeFixture>) {
  await ensureSchema();
  await getDb().execute({
    sql: `INSERT INTO posts (slug, title, date, tags, summary, content, reading_time, is_unlisted)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      fixture.slug,
      fixture.title,
      fixture.date,
      JSON.stringify(fixture.tags),
      fixture.summary,
      fixture.content,
      fixture.reading_time,
      fixture.is_unlisted,
    ],
  });
  invalidateTag("posts");
}

beforeEach(() => {
  process.env.ADMIN_PASSWORD = adminPassword;
  invalidateTag("posts");
});

afterEach(async () => {
  if (cleanupSlugs.size === 0) return;
  await ensureSchema();
  const db = getDb();
  for (const slug of cleanupSlugs) {
    await db.execute({ sql: "DELETE FROM posts WHERE slug = ?", args: [slug] });
  }
  cleanupSlugs.clear();
  invalidateTag("posts");
});

describe("public surfaces", () => {
  it("keeps unlisted posts out of search, sitemap, RSS, and llms outputs", async () => {
    const publicPost = makeFixture({ title: "Public Surface Post" });
    const unlistedPost = makeFixture({
      slug: uniqueSlug("client-brief"),
      title: "Hidden Client Flow",
      summary: "Private brief",
      content: "This should only work by direct URL.",
      is_unlisted: 1,
    });

    await insertFixture(publicPost);
    await insertFixture(unlistedPost);

    const searchItems = await getSearchItems();
    expect(searchItems.some((item) => item.url === `/posts/${publicPost.slug}`)).toBe(true);
    expect(searchItems.some((item) => item.url === `/posts/${unlistedPost.slug}`)).toBe(false);

    const sitemapXml = await (await getSitemap(ctx(new Request("http://localhost/sitemap.xml")))).text();
    expect(sitemapXml).toContain(`/posts/${publicPost.slug}`);
    expect(sitemapXml).not.toContain(`/posts/${unlistedPost.slug}`);

    const rssXml = await (await getRss(ctx(new Request("http://localhost/rss.xml")))).text();
    expect(rssXml).toContain(`/posts/${publicPost.slug}`);
    expect(rssXml).not.toContain(`/posts/${unlistedPost.slug}`);

    const llmsTxt = await (await getLlmsTxt(ctx(new Request("http://localhost/llms.txt")))).text();
    expect(llmsTxt).toContain(`/posts/${publicPost.slug}`);
    expect(llmsTxt).not.toContain(`/posts/${unlistedPost.slug}`);

    const llmsFullTxt = await (await getLlmsFullTxt(ctx(new Request("http://localhost/llms-full.txt")))).text();
    expect(llmsFullTxt).toContain(`/posts/${publicPost.slug}`);
    expect(llmsFullTxt).not.toContain(`/posts/${unlistedPost.slug}`);
  });

  it("excludes unlisted posts from the public posts API but still serves them by slug", async () => {
    const publicPost = makeFixture({ title: "API Public Post" });
    const unlistedPost = makeFixture({
      slug: uniqueSlug("stealth-post"),
      title: "API Hidden Post",
      is_unlisted: 1,
    });

    await insertFixture(publicPost);
    await insertFixture(unlistedPost);

    const listResponse = await listPosts(ctx(new Request("http://localhost/api/posts")));
    const listedPosts = await listResponse.json();
    expect(listedPosts.some((post: { slug: string }) => post.slug === publicPost.slug)).toBe(true);
    expect(listedPosts.some((post: { slug: string }) => post.slug === unlistedPost.slug)).toBe(false);

    const slugResponse = await getPostRoute(
      ctx(new Request(`http://localhost/api/posts/${unlistedPost.slug}`), {
        slug: unlistedPost.slug,
      })
    );
    const body = await slugResponse.json();
    expect(body.slug).toBe(unlistedPost.slug);
    expect(body.isUnlisted).toBe(true);
  });
});

describe("post routes", () => {
  it("creates an unlisted post through POST payloads", async () => {
    const slug = uniqueSlug("brief-7k2m");
    cleanupSlugs.add(slug);
    const sessionToken = await createAdminSessionToken(adminPassword);

    const response = await createPost(
      ctx(
        new Request("http://localhost/api/posts", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            cookie: `admin-session=${sessionToken}`,
          },
          body: JSON.stringify({
            slug,
            title: "Client Delivery Walkthrough",
            date: "2026-03-01",
            tags: ["client", "process"],
            summary: "A private workflow explainer.",
            content: "## Discovery\n\nWe turn rough ideas into implementable scope.",
            reading_time: "1 min read",
            isUnlisted: true,
          }),
        })
      )
    );

    expect(response.status).toBe(200);
    const post = await getPostBySlug(slug);
    expect(post).not.toBeNull();
    expect(post!.isUnlisted).toBe(true);
  });

  it("updates slug and unlisted state through PUT payloads", async () => {
    const original = makeFixture({ slug: uniqueSlug("edit-source") });
    await insertFixture(original);

    const updatedSlug = uniqueSlug("edit-target");
    cleanupSlugs.add(updatedSlug);
    const sessionToken = await createAdminSessionToken(adminPassword);

    const response = await updatePostRoute(
      ctx(
        new Request(`http://localhost/api/posts/${original.slug}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            cookie: `admin-session=${sessionToken}`,
          },
          body: JSON.stringify({
            slug: updatedSlug,
            title: "Updated Client Flow",
            date: original.date,
            tags: original.tags,
            summary: original.summary,
            content: original.content,
            reading_time: original.reading_time,
            isUnlisted: true,
          }),
        }),
        { slug: original.slug }
      )
    );

    expect(response.status).toBe(200);

    const oldPost = await getPostBySlug(original.slug);
    const updatedPost = await getPostBySlug(updatedSlug);
    expect(oldPost).toBeNull();
    expect(updatedPost?.title).toBe("Updated Client Flow");
    expect(updatedPost?.isUnlisted).toBe(true);
  });
});
