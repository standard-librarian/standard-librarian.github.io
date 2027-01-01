import type { NextRequest } from "next/server";

const SESSION_CONTEXT = "mdht-admin-session:v1";

export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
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

export async function isAdmin(request: NextRequest): Promise<boolean> {
  const password = process.env.ADMIN_PASSWORD;
  const session = request.cookies.get("admin-session");
  return verifyAdminSessionToken(session?.value, password);
}

export async function isAuthorizedApiRequest(request: NextRequest): Promise<boolean> {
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
