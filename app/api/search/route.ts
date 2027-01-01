import { NextResponse } from "next/server";
import { getSearchItems } from "@/lib/search";

export const revalidate = 300;

export async function GET() {
  const items = await getSearchItems();
  return NextResponse.json(
    { ok: true, items },
    {
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600",
      },
    }
  );
}
