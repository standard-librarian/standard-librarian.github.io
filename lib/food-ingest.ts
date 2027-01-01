export const MAX_INGEST_BYTES = 32 * 1024;
export const MAX_INGEST_ITEMS = 25;
export const DEFAULT_MEAL_IMAGE = "/days/images/clean-cut-plate.jpg";

export const ALLOWED_DAY_STATUSES = [
  "on_track",
  "partial",
  "in_progress",
  "maintenance",
  "empty",
] as const;

export type DayStatus = (typeof ALLOWED_DAY_STATUSES)[number];
export type IngestMode = "append" | "replace";

export interface FoodIngestItem {
  id?: string;
  time: string;
  title: string;
  calories: number;
  protein_g: number;
  carbs_g: number | null;
  fat_g: number | null;
  sodium_mg: number | null;
  potassium_mg: number | null;
  image_url: string;
  note: string;
}

export interface FoodIngestPayload {
  date: string;
  mode: IngestMode;
  items: FoodIngestItem[];
  water_liters?: number;
  walk_minutes?: number;
  status?: DayStatus;
  notes?: string;
  total_calories?: number;
  total_protein?: number;
}

export type FoodIngestParseResult =
  | { ok: true; payload: FoodIngestPayload; warnings: string[] }
  | { ok: false; error: string };

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const BASE64URL_RE = /^[A-Za-z0-9\-_]+={0,2}$/;

export function isValidIsoDatePure(dateStr: string): boolean {
  if (!ISO_DATE_RE.test(dateStr)) return false;
  const [y, m, d] = dateStr.split("-").map(Number);
  if (y < 2020 || y > 2099 || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function todayCairoIsoPure(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Cairo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === "year")?.value ?? "2027";
  const m = parts.find((p) => p.type === "month")?.value ?? "01";
  const d = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${y}-${m}-${d}`;
}

export function encodeBase64UrlUtf8(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeBase64UrlUtf8(encoded: string): string {
  const trimmed = encoded.trim();
  if (!trimmed) {
    throw new Error("Empty payload.");
  }
  const maxEncodedLen = Math.ceil((MAX_INGEST_BYTES * 4) / 3) + 16;
  if (trimmed.length > maxEncodedLen) {
    throw new Error(`Payload exceeds ${MAX_INGEST_BYTES / 1024} KB limit.`);
  }
  // Allow standard base64 if a chat forgets URL-safe replacement
  const normalized = trimmed.replace(/\+/g, "-").replace(/\//g, "_");
  if (!BASE64URL_RE.test(normalized)) {
    throw new Error("Malformed Base64URL payload.");
  }
  const std = normalized.replace(/-/g, "+").replace(/_/g, "/");
  const padLen = (4 - (std.length % 4)) % 4;
  const padded = std + "=".repeat(padLen);

  let binary: string;
  try {
    binary = atob(padded);
  } catch {
    throw new Error("Could not decode Base64URL payload.");
  }
  if (binary.length > MAX_INGEST_BYTES) {
    throw new Error(`Decoded payload exceeds ${MAX_INGEST_BYTES / 1024} KB limit.`);
  }
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}

function toFiniteNumber(val: unknown): number | null {
  if (val === null || val === undefined || val === "") return null;
  const n = typeof val === "number" ? val : Number(String(val).trim());
  return Number.isFinite(n) ? n : null;
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function sanitizeImageUrl(raw: unknown): string {
  if (typeof raw !== "string") return DEFAULT_MEAL_IMAGE;
  const s = raw.trim().slice(0, 500);
  if (!s) return DEFAULT_MEAL_IMAGE;
  if (s.startsWith("/") && !s.startsWith("//")) return s;
  if (s.startsWith("https://")) return s;
  return DEFAULT_MEAL_IMAGE;
}

function normalizeItem(raw: unknown, warnings: string[], index: number): FoodIngestItem | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    warnings.push(`Skipped item #${index + 1}: expected an object.`);
    return null;
  }
  const obj = raw as Record<string, unknown>;
  const rawTitle = obj.title ?? obj.name ?? obj.meal ?? obj.food;
  const title = typeof rawTitle === "string" ? rawTitle.trim().slice(0, 240) : "";
  if (!title) {
    warnings.push(`Skipped item #${index + 1}: missing title.`);
    return null;
  }

  const rawTime = obj.time ?? obj.at ?? "";
  const time = typeof rawTime === "string" ? rawTime.trim().slice(0, 16) : "";

  const rawNote = obj.note ?? obj.portion ?? obj.details ?? "";
  const note = typeof rawNote === "string" ? rawNote.trim().slice(0, 240) : "";

  const calVal = toFiniteNumber(obj.calories ?? obj.kcal ?? obj.cal);
  const calories = calVal === null ? 0 : Math.round(clamp(calVal, 0, 20000));

  const protVal = toFiniteNumber(obj.protein_g ?? obj.protein ?? obj.p);
  const protein_g = protVal === null ? 0 : Math.round(clamp(protVal, 0, 1000) * 10) / 10;

  const carbsVal = toFiniteNumber(obj.carbs_g ?? obj.carbs ?? obj.c);
  const carbs_g = carbsVal === null ? null : Math.round(clamp(carbsVal, 0, 2000) * 10) / 10;

  const fatVal = toFiniteNumber(obj.fat_g ?? obj.fat ?? obj.f);
  const fat_g = fatVal === null ? null : Math.round(clamp(fatVal, 0, 1000) * 10) / 10;

  const naVal = toFiniteNumber(obj.sodium_mg ?? obj.sodium ?? obj.na);
  const sodium_mg = naVal === null ? null : Math.round(clamp(naVal, 0, 50000));

  const kVal = toFiniteNumber(obj.potassium_mg ?? obj.potassium ?? obj.k);
  const potassium_mg = kVal === null ? null : Math.round(clamp(kVal, 0, 50000));

  const id =
    typeof obj.id === "string" && obj.id.trim()
      ? obj.id.trim().slice(0, 120)
      : undefined;

  return {
    ...(id ? { id } : {}),
    time,
    title,
    calories,
    protein_g,
    carbs_g,
    fat_g,
    sodium_mg,
    potassium_mg,
    image_url: sanitizeImageUrl(obj.image_url),
    note,
  };
}

export function validateFoodIngestInput(
  raw: unknown,
  opts?: { fallbackDate?: string; defaultMode?: IngestMode }
): FoodIngestParseResult {
  const fallbackDate =
    opts?.fallbackDate && isValidIsoDatePure(opts.fallbackDate)
      ? opts.fallbackDate
      : todayCairoIsoPure();
  const defaultMode: IngestMode = opts?.defaultMode ?? "append";
  const warnings: string[] = [];

  // Bare array of items
  if (Array.isArray(raw)) {
    if (raw.length === 0) {
      return { ok: false, error: "Payload items array is empty." };
    }
    if (raw.length > MAX_INGEST_ITEMS) {
      return { ok: false, error: `Too many items (max ${MAX_INGEST_ITEMS} per ingest).` };
    }
    const items = raw
      .map((entry, idx) => normalizeItem(entry, warnings, idx))
      .filter((x): x is FoodIngestItem => x !== null);
    if (items.length === 0) {
      return { ok: false, error: "No valid meal items found in payload." };
    }
    return {
      ok: true,
      payload: { date: fallbackDate, mode: defaultMode, items },
      warnings,
    };
  }

  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "Payload must be a JSON object or an array of meal items." };
  }

  const obj = raw as Record<string, unknown>;

  let date = fallbackDate;
  if (typeof obj.date === "string" && obj.date.trim()) {
    const candidate = obj.date.trim();
    if (!isValidIsoDatePure(candidate)) {
      return { ok: false, error: `Invalid date "${candidate}"; expected YYYY-MM-DD.` };
    }
    date = candidate;
  }

  let mode: IngestMode = defaultMode;
  if (obj.mode === "append" || obj.mode === "replace") {
    mode = obj.mode;
  } else if (obj.mode !== undefined) {
    warnings.push(`Unknown mode "${String(obj.mode)}"; defaulted to "${defaultMode}".`);
  }

  const items: FoodIngestItem[] = [];
  if (Array.isArray(obj.items)) {
    if (obj.items.length > MAX_INGEST_ITEMS) {
      return { ok: false, error: `Too many items (max ${MAX_INGEST_ITEMS} per ingest).` };
    }
    for (let i = 0; i < obj.items.length; i++) {
      const normalized = normalizeItem(obj.items[i], warnings, i);
      if (normalized) items.push(normalized);
    }
  } else if (obj.item && typeof obj.item === "object" && !Array.isArray(obj.item)) {
    const normalized = normalizeItem(obj.item, warnings, 0);
    if (normalized) items.push(normalized);
  } else if (obj.title || obj.name || obj.meal || obj.food) {
    const normalized = normalizeItem(obj, warnings, 0);
    if (normalized) items.push(normalized);
  }

  const payload: FoodIngestPayload = { date, mode, items };

  const waterVal = toFiniteNumber(obj.water_liters ?? obj.water);
  if (waterVal !== null) {
    payload.water_liters = Math.round(clamp(waterVal, 0, 30) * 100) / 100;
  }

  const walkVal = toFiniteNumber(obj.walk_minutes ?? obj.walk);
  if (walkVal !== null) {
    payload.walk_minutes = Math.round(clamp(walkVal, 0, 1440));
  }

  const totalCalVal = toFiniteNumber(obj.total_calories);
  if (totalCalVal !== null) {
    payload.total_calories = Math.round(clamp(totalCalVal, 0, 50000));
  }

  const totalProtVal = toFiniteNumber(obj.total_protein);
  if (totalProtVal !== null) {
    payload.total_protein = Math.round(clamp(totalProtVal, 0, 2000));
  }

  if (typeof obj.status === "string" && obj.status.trim()) {
    const candidate = obj.status.trim() as DayStatus;
    if ((ALLOWED_DAY_STATUSES as readonly string[]).includes(candidate)) {
      payload.status = candidate;
    } else {
      warnings.push(`Ignored unknown status "${obj.status}".`);
    }
  }

  const rawNotes = obj.notes ?? obj.summary;
  if (typeof rawNotes === "string") {
    payload.notes = rawNotes.trim().slice(0, 600);
  }

  const hasDayFields =
    payload.water_liters !== undefined ||
    payload.walk_minutes !== undefined ||
    payload.status !== undefined ||
    payload.notes !== undefined ||
    payload.total_calories !== undefined ||
    payload.total_protein !== undefined;

  if (items.length === 0 && !hasDayFields && mode !== "replace") {
    return {
      ok: false,
      error: "Payload contains no valid meal items or day updates.",
    };
  }

  return { ok: true, payload, warnings };
}

export function parseFoodIngestJson(
  rawJson: string,
  fallbackDate?: string
): FoodIngestParseResult {
  const bytes = new TextEncoder().encode(rawJson).length;
  if (bytes > MAX_INGEST_BYTES) {
    return { ok: false, error: `JSON exceeds ${MAX_INGEST_BYTES / 1024} KB limit.` };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: "Invalid JSON syntax." };
  }
  return validateFoodIngestInput(parsed, { fallbackDate, defaultMode: "append" });
}

export function encodeFoodIngestPayload(payload: unknown): string {
  return encodeBase64UrlUtf8(JSON.stringify(payload));
}

export function decodeFoodIngestPayload(
  encoded: string,
  fallbackDate?: string
): FoodIngestParseResult {
  let jsonStr: string;
  try {
    jsonStr = decodeBase64UrlUtf8(encoded);
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to decode payload.",
    };
  }
  return parseFoodIngestJson(jsonStr, fallbackDate);
}

export function extractDataParamFromHash(hash: string): string | null {
  const stripped = hash.startsWith("#") ? hash.slice(1) : hash;
  if (!stripped.trim()) return null;
  const params = new URLSearchParams(stripped);
  const data = params.get("data");
  if (data && data.trim()) return data.trim();
  return null;
}

export function extractKeyParamFromHash(hash: string): string | null {
  const stripped = hash.startsWith("#") ? hash.slice(1) : hash;
  if (!stripped.trim()) return null;
  const params = new URLSearchParams(stripped);
  const key = params.get("key") ?? params.get("token");
  if (key && key.trim()) return key.trim();
  return null;
}

export function parseFoodIngestSearchParams(
  params: URLSearchParams,
  fallbackDate?: string
): FoodIngestParseResult | null {
  const dataParam = params.get("data");
  if (dataParam && dataParam.trim()) {
    return decodeFoodIngestPayload(dataParam.trim(), fallbackDate);
  }

  const title = params.get("title") ?? params.get("name") ?? params.get("meal");
  const water = params.get("water_liters") ?? params.get("water");
  const walk = params.get("walk_minutes") ?? params.get("walk");
  const notes = params.get("notes");
  const status = params.get("status");

  if (!title && !water && !walk && !notes && !status) {
    return null;
  }

  const raw: Record<string, unknown> = {};
  const date = params.get("date");
  if (date) raw.date = date;
  const mode = params.get("mode");
  if (mode) raw.mode = mode;
  if (water !== null) raw.water_liters = water;
  if (walk !== null) raw.walk_minutes = walk;
  if (notes !== null) raw.notes = notes;
  if (status !== null) raw.status = status;

  if (title && title.trim()) {
    raw.items = [
      {
        title: title.trim(),
        time: params.get("time") ?? "",
        calories: params.get("calories") ?? params.get("kcal") ?? 0,
        protein_g: params.get("protein_g") ?? params.get("protein") ?? params.get("p") ?? 0,
        carbs_g: params.get("carbs_g") ?? params.get("carbs") ?? undefined,
        fat_g: params.get("fat_g") ?? params.get("fat") ?? undefined,
        sodium_mg: params.get("sodium_mg") ?? undefined,
        potassium_mg: params.get("potassium_mg") ?? undefined,
        note: params.get("note") ?? "",
      },
    ];
  }

  return validateFoodIngestInput(raw, { fallbackDate, defaultMode: "append" });
}

export function buildFoodIngestUrl(
  payload: Partial<FoodIngestPayload>,
  origin = "https://mdht.me"
): string {
  const encoded = encodeFoodIngestPayload(payload);
  return `${origin.replace(/\/$/, "")}/days/ingest#data=${encoded}`;
}

/**
 * Smart parser that accepts ANY of:
 * - Raw JSON (or JSON inside ```json ... ``` fences)
 * - A direct https://mdht.me/days/ingest#data=... URL
 * - A Gemini-sanitized https://www.google.com/search?q=https://mdht.me/days/ingest%23data%3D... URL
 * - A query-param URL (?title=...&calories=...)
 * - A bare Base64URL payload (eyJ...)
 * - An entire pasted AI chat message containing any of the above
 */
export function parseSmartFoodInput(
  rawText: string,
  fallbackDate?: string
): FoodIngestParseResult {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return { ok: false, error: "Nothing to parse. Paste a link, JSON, or Gemini reply." };
  }

  // 1. Direct JSON or fenced JSON block
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    return parseFoodIngestJson(trimmed, fallbackDate);
  }
  const fencedJson = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fencedJson && fencedJson[1]) {
    const inner = fencedJson[1].trim();
    if (inner.startsWith("{") || inner.startsWith("[")) {
      const jsonRes = parseFoodIngestJson(inner, fallbackDate);
      if (jsonRes.ok) return jsonRes;
    }
  }

  // 2. Look for Google Search wrapper (?q=https://mdht.me/...) or direct #data= / %23data%3D anywhere in text
  const googleWrapped = trimmed.match(/https?:\/\/(?:www\.)?google\.com\/search\?[^\s)]+/i);
  if (googleWrapped) {
    try {
      const u = new URL(googleWrapped[0]);
      const q = u.searchParams.get("q");
      if (q) {
        const innerRes = parseSmartFoodInput(q, fallbackDate);
        if (innerRes.ok) return innerRes;
      }
    } catch {
      // fall through
    }
  }

  // Decode percent-encoded #data= if present (e.g., %23data%3D...)
  const decodedCandidates = [trimmed];
  if (/%23data%3D/i.test(trimmed) || /%3F/i.test(trimmed)) {
    try {
      decodedCandidates.push(decodeURIComponent(trimmed));
    } catch {
      // ignore malformed URI sequences
    }
  }

  for (const candidate of decodedCandidates) {
    const hashMatch = candidate.match(/#(?:[^#\s)]*&)?data=([A-Za-z0-9\-_+=]+)/);
    if (hashMatch && hashMatch[1]) {
      const res = decodeFoodIngestPayload(hashMatch[1], fallbackDate);
      if (res.ok) return res;
    }

    // Check for query-param URL (?title=... or ?data=...)
    const urlMatch = candidate.match(/https?:\/\/[^\s)]+/i);
    if (urlMatch) {
      try {
        const parsedUrl = new URL(urlMatch[0]);
        const fromHash = extractDataParamFromHash(parsedUrl.hash);
        if (fromHash) {
          const res = decodeFoodIngestPayload(fromHash, fallbackDate);
          if (res.ok) return res;
        }
        const fromQuery = parseFoodIngestSearchParams(parsedUrl.searchParams, fallbackDate);
        if (fromQuery) return fromQuery;
      } catch {
        // ignore
      }
    }
  }

  // 3. Bare Base64URL token (e.g. eyJ...)
  if (/^[A-Za-z0-9\-_+/]+={0,2}$/.test(trimmed) && trimmed.length >= 16) {
    const b64Res = decodeFoodIngestPayload(trimmed, fallbackDate);
    if (b64Res.ok) return b64Res;
  }

  // 4. Embedded JSON object inside free-form chat text
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    const slice = trimmed.slice(firstBrace, lastBrace + 1);
    const embedded = parseFoodIngestJson(slice, fallbackDate);
    if (embedded.ok) return embedded;
  }

  return {
    ok: false,
    error: "Could not find a valid mdht.me ingest link, Base64URL payload, or JSON object.",
  };
}

export const GEMINI_FOOD_INGEST_PROMPT = `When I tell you what I ate, estimate calories and macros accurately and output:
1) A short 1–3 line macro summary.
2) ONE single-line fenced code block containing ONLY the exact pre-authorized URL below (do NOT use Markdown [label](url) links, because Gemini rewrites them into Google Search links):

\`\`\`
https://mdht.me/days/ingest#key=<YOUR_WEIGHT_API_KEY>&data=<BASE64URL_UTF8_JSON>
\`\`\`

Rules:
- Keep the exact #key=<YOUR_WEIGHT_API_KEY> prefix in the hash fragment so the page opens pre-authorized.
- Encode compact UTF-8 JSON with Base64URL (replace + with -, / with _, strip trailing =).
- JSON schema:
  {"items":[{"time":"HH:MM","title":"Meal name","calories":500,"protein_g":42,"carbs_g":45,"fat_g":14,"note":"optional portion"}]}
- Optional top-level fields: "date":"YYYY-MM-DD" (omit for today Cairo time), "mode":"append" (default), "water_liters":2.5, "walk_minutes":45, "notes":"...".`;
