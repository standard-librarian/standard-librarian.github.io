import type { APIRoute } from "astro";
import { site } from "@/lib/site";

export const GET: APIRoute = async () => {
  const txt = `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/admin\nDisallow: /days/ingest\n\nSitemap: ${site.url}/sitemap.xml\n`;
  return new Response(txt, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
};
