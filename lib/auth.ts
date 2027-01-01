const SESSION_CONTEXT = "mdht-admin-session:v1";

export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function parseCookieHeader(cookieHeader: string | null): Map<string, string> {
  const map = new Map<string, string>();
  if (!cookieHeader) return map;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) {
      try {
        map.set(k, decodeURIComponent(v));
      } catch {
        map.set(k, v);
      }
    }
  }
  return map;
}

export function buildSessionCookieHeader(token: string, maxAgeSeconds = 60 * 60 * 24 * 7): string {
  const parts = [
    `admin-session=${encodeURIComponent(token)}`,
    "HttpOnly",
    "SameSite=Lax",
    "Path=/",
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (process.env.NODE_ENV === "production") {
    parts.push("Secure");
  }
  return parts.join("; ");
}

export async function createAdminSessionToken(password: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(password),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(SESSION_CONTEXT));
  const hex = Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return `v1.${hex}`;
}

export async function verifyAdminSessionToken(
  token: string | undefined,
  password: string | undefined
): Promise<boolean> {
  if (!token || !password) return false;
  const expected = await createAdminSessionToken(password);
  return safeEqual(token, expected);
}

export async function isAdmin(request: Request): Promise<boolean> {
  const password = process.env.ADMIN_PASSWORD;
  const cookies = parseCookieHeader(request.headers.get("cookie"));
  return verifyAdminSessionToken(cookies.get("admin-session"), password);
}

export async function isAuthorizedApiRequest(request: Request): Promise<boolean> {
  if (await isAdmin(request)) return true;
  const auth = request.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ")
    ? auth.slice(7).trim()
    : (request.headers.get("x-api-key") || "").trim();
  if (!token) return false;

  const candidates = [process.env.WEIGHT_API_KEY, process.env.ADMIN_PASSWORD].filter(
    (v): v is string => typeof v === "string" && v.length > 0
  );
  return candidates.some((secret) => safeEqual(token, secret));
}
