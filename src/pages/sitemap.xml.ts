import type { APIRoute } from "astro";
import { getPostSummaries } from "@/lib/posts";
import { site } from "@/lib/site";

export const GET: APIRoute = async () => {
  const posts = await getPostSummaries();
  const now = new Date().toISOString();

  const staticRoutes = [
    "",
    "/posts",
    "/hire",
    "/oss",
    "/resume",
    "/about",
    "/now",
    "/weight",
    "/weight/avg-dieter",
    "/foods",
    "/foods/latest",
    "/days",
  ];

  const urls = [
    ...staticRoutes.map(
      (route) => `  <url><loc>${site.url}${route}</loc><lastmod>${now}</lastmod></url>`
    ),
    ...posts.map(
      (post) =>
        `  <url><loc>${site.url}/posts/${post.slug}</loc><lastmod>${new Date(post.date).toISOString()}</lastmod></url>`
    ),
  ].join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
};
