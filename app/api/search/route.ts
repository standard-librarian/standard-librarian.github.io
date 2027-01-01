import { NextRequest } from "next/server";
import { getSearchItems } from "@/lib/search";
import { jsonWithEtag } from "@/lib/http-cache";

export const revalidate = 300;

export async function GET(req: NextRequest) {
  const items = await getSearchItems();
  return jsonWithEtag(
    req,
    { ok: true, items },
    { cacheControl: "public, s-maxage=300, stale-while-revalidate=3600", cors: false }
  );
}
