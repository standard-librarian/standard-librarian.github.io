import type { MetadataRoute } from "next";
import { getPostSummaries } from "@/lib/posts";
import { site } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await getPostSummaries();
  const now = new Date();

  const staticRoutes = [
    "",
    "/posts",
    "/hire",
    "/oss",
    "/resume",
    "/about",
    "/now",
    "/weight",
    "/foods",
    "/foods/latest",
    "/days",
  ];

  return [
    ...staticRoutes.map((route) => ({
      url: `${site.url}${route}`,
      lastModified: now,
    })),
    ...posts.map((post) => ({
      url: `${site.url}/posts/${post.slug}`,
      lastModified: new Date(post.date),
    })),
  ];
}
