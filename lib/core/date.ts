/**
 * Deep isomorphic date & progress formatting module (APOSD: single source of truth).
 * Zero server/React dependencies — safe in client components, server routes, and tests.
 */

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;
export const DOW_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
export const DAY_MS = 86_400_000;

export function isValidIsoDate(dateStr: string): boolean {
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

export function parseIsoUtc(isoDate: string): number {
  const [y, m, d] = isoDate.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

export function dateToPath(isoDate: string): string {
  const [y, m, d] = isoDate.split("-");
  return `/${y}/${m}/${d}`;
}

export function parseDateParams(year: string, month: string, day: string): string | null {
  if (!/^\d{4}$/.test(year) || !/^\d{1,2}$/.test(month) || !/^\d{1,2}$/.test(day)) {
    return null;
  }
  const iso = `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  return isValidIsoDate(iso) ? iso : null;
}

export function shiftIsoDate(isoDate: string, deltaDays: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

export function todayCairoISO(): string {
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

export function getWeekEndingSaturday(anchorIso?: string): {
  startIso: string;
  endIso: string;
  dates: string[];
} {
  const base = anchorIso && isValidIsoDate(anchorIso) ? anchorIso : todayCairoISO();
  const dow = new Date(parseIsoUtc(base)).getUTCDay();
  const daysSinceSat = (dow + 1) % 7;
  const endIso = shiftIsoDate(base, -daysSinceSat);
  const startIso = shiftIsoDate(endIso, -6);
  const dates: string[] = [];
  for (let i = 0; i < 7; i++) dates.push(shiftIsoDate(startIso, i));
  return { startIso, endIso, dates };
}

export function getCurrentWeekEndingSaturday(anchorIso?: string): {
  startIso: string;
  endIso: string;
  dates: string[];
} {
  const base = anchorIso && isValidIsoDate(anchorIso) ? anchorIso : todayCairoISO();
  const dow = new Date(parseIsoUtc(base)).getUTCDay();
  const daysUntilSat = 6 - dow;
  const endIso = shiftIsoDate(base, daysUntilSat);
  const startIso = shiftIsoDate(endIso, -6);
  const dates: string[] = [];
  for (let i = 0; i < 7; i++) dates.push(shiftIsoDate(startIso, i));
  return { startIso, endIso, dates };
}

export function getLatestNDays(
  n = 7,
  anchorIso?: string
): {
  startIso: string;
  endIso: string;
  dates: string[];
} {
  const clamped = Math.max(1, Math.min(31, Math.round(n)));
  const endIso = anchorIso && isValidIsoDate(anchorIso) ? anchorIso : todayCairoISO();
  const startIso = shiftIsoDate(endIso, -(clamped - 1));
  const dates: string[] = [];
  for (let i = 0; i < clamped; i++) dates.push(shiftIsoDate(startIso, i));
  return { startIso, endIso, dates };
}

/** e.g. "Friday, Jan 1, 2027" */
export function formatLongDate(isoDate: string): string {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(parseIsoUtc(isoDate)));
}

/** e.g. "Fri, Jan 1" */
export function formatShortDate(isoDate: string): string {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(parseIsoUtc(isoDate)));
}

/** e.g. "Dec 26, 2026" */
export function formatMediumDate(isoDate: string): string {
  const d = new Date(parseIsoUtc(isoDate));
  return `${MONTHS_SHORT[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}

/** e.g. "Dec 26" */
export function formatMonthDay(isoDate: string): string {
  const d = new Date(parseIsoUtc(isoDate));
  return `${MONTHS_SHORT[d.getUTCMonth()]} ${d.getUTCDate()}`;
}

/** Shift-invariant signed kg delta formatter: "−37.2 kg" / "+1.2 kg" / "0.0 kg" */
export function formatSignedKg(v: number): string {
  if (Math.abs(v) < 0.05) return "0.0 kg";
  return `${v > 0 ? "+" : "−"}${Math.abs(v).toFixed(1)} kg`;
}

/** Signed weekly pace formatter: "−0.77 kg/wk" */
export function formatSignedRate(v: number): string {
  if (Math.abs(v) < 0.005) return "0.00 kg/wk";
  return `${v > 0 ? "+" : "−"}${Math.abs(v).toFixed(2)} kg/wk`;
}
