/**
 * Fast, deterministic FNV-1a weak ETag generator + standard Web Response helper.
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

export function jsonResponse(
  data: unknown,
  init?: { status?: number; headers?: Record<string, string> }
): Response {
  return new Response(JSON.stringify(data), {
    status: init?.status ?? 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...(init?.headers ?? {}),
    },
  });
}

export function jsonWithEtag(
  req: Request,
  data: unknown,
  opts: { cacheControl: string; cors?: boolean }
): Response {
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
    return new Response(null, { status: 304, headers });
  }

  return new Response(body, { status: 200, headers });
}
