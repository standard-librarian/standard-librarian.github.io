import type { APIRoute } from "astro";
import { getSearchItems } from "@/lib/search";
import { jsonWithEtag } from "@/lib/http-cache";

export const GET: APIRoute = async ({ request }) => {
  const items = await getSearchItems();
  return jsonWithEtag(
    request,
    { ok: true, items },
    { cacheControl: "public, s-maxage=300, stale-while-revalidate=3600", cors: false }
  );
};
