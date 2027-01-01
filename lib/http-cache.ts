import { NextRequest, NextResponse } from "next/server";

/**
 * Fast, deterministic FNV-1a 32-bit weak ETag generator (microseconds, zero crypto overhead).
 */
export function computeWeakEtag(payload: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < payload.length; i++) {
    const c = payload.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c ^ (i & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const hex = `${(h1 >>> 0).toString(16).padStart(8, "0")}${(h2 >>> 0).toString(16).padStart(8, "0")}`;
  return `W/"${payload.length.toString(16)}-${hex}"`;
}

/**
 * Returns 304 Not Modified (0 bytes) when the client's If-None-Match matches the payload ETag,
 * otherwise returns 200 OK with ETag + Cache-Control + CORS headers.
 */
export function jsonWithEtag(
  req: NextRequest,
  data: unknown,
  opts: { cacheControl: string; cors?: boolean }
): NextResponse {
  const body = JSON.stringify(data);
  const etag = computeWeakEtag(body);

  const headers: Record<string, string> = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": opts.cacheControl,
    ETag: etag,
  };
  if (opts.cors !== false) {
    headers["Access-Control-Allow-Origin"] = "*";
  }

  const inm = req.headers.get("if-none-match");
  if (inm && inm.split(",").some((tag) => tag.trim() === etag)) {
    return new NextResponse(null, { status: 304, headers });
  }

  return new NextResponse(body, { status: 200, headers });
}
