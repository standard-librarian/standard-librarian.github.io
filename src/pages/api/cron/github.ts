import type { APIRoute } from "astro";
import { setCacheEntry } from "@/lib/db";
import { fetchGitHubCache } from "@/lib/github";
import { isAdmin, safeEqual } from "@/lib/auth";

export const GET: APIRoute = async ({ request }) => {
  const auth = request.headers.get("authorization") || "";
  const secret = process.env.CRON_SECRET;

  const bearer = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  const hasValidSecret = Boolean(secret && bearer && safeEqual(bearer, secret));
  const hasAdmin = await isAdmin(request);

  if (!hasValidSecret && !hasAdmin) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  try {
    const cache = await fetchGitHubCache();
    await setCacheEntry("github:data", cache);
    return new Response(
      JSON.stringify({
        ok: true,
        updated: cache.last_updated,
        repos: cache.repos.length,
        prs: cache.prs.length,
      }),
      { headers: { "Content-Type": "application/json" } }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
};
