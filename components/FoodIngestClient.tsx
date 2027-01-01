"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { DAILY_TARGETS, type DailyFoodLog } from "@/lib/daily-food-baseline";
import { copyTextReliably } from "@/lib/clipboard";
import {
  ALLOWED_DAY_STATUSES,
  DEFAULT_MEAL_IMAGE,
  GEMINI_FOOD_INGEST_PROMPT,
  buildFoodIngestUrl,
  decodeFoodIngestPayload,
  extractDataParamFromHash,
  extractKeyParamFromHash,
  isValidIsoDatePure,
  parseFoodIngestSearchParams,
  parseSmartFoodInput,
  validateFoodIngestInput,
  type DayStatus,
  type FoodIngestItem,
  type FoodIngestPayload,
  type IngestMode,
} from "@/lib/food-ingest";

interface EditableRow {
  uid: string;
  id?: string;
  time: string;
  title: string;
  calories: string;
  protein_g: string;
  carbs_g: string;
  fat_g: string;
  sodium_mg: string;
  potassium_mg: string;
  image_url: string;
  note: string;
}

interface WebMcpToolDef {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  execute: (input: unknown) => Promise<Record<string, unknown>>;
}

interface NavigatorWithModelContext extends Navigator {
  modelContext?: {
    registerTool?: (tool: WebMcpToolDef) => void;
    unregisterTool?: (name: string) => void;
  };
}

const LOCAL_KEY_STORAGE = "mdht_ingest_owner_key";

let uidCounter = 0;
function nextUid(): string {
  uidCounter += 1;
  return `row-${Date.now()}-${uidCounter}`;
}

function itemToRow(it: FoodIngestItem): EditableRow {
  return {
    uid: nextUid(),
    id: it.id,
    time: it.time || "",
    title: it.title || "",
    calories: String(it.calories ?? 0),
    protein_g: String(it.protein_g ?? 0),
    carbs_g: it.carbs_g === null ? "" : String(it.carbs_g),
    fat_g: it.fat_g === null ? "" : String(it.fat_g),
    sodium_mg: it.sodium_mg === null ? "" : String(it.sodium_mg),
    potassium_mg: it.potassium_mg === null ? "" : String(it.potassium_mg),
    image_url: it.image_url || DEFAULT_MEAL_IMAGE,
    note: it.note || "",
  };
}

function emptyRow(): EditableRow {
  return {
    uid: nextUid(),
    time: "",
    title: "",
    calories: "",
    protein_g: "",
    carbs_g: "",
    fat_g: "",
    sodium_mg: "",
    potassium_mg: "",
    image_url: DEFAULT_MEAL_IMAGE,
    note: "",
  };
}

function dateToDayPath(isoDate: string): string {
  const [y, m, d] = isoDate.split("-");
  return `/${y}/${m}/${d}`;
}

function parseOptionalNumber(raw: string): number | null {
  const t = raw.trim();
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

export function FoodIngestClient({ defaultDate }: { defaultDate: string }) {
  const [date, setDate] = useState(defaultDate);
  const [mode, setMode] = useState<IngestMode>("append");
  const [rows, setRows] = useState<EditableRow[]>([]);
  const [waterLiters, setWaterLiters] = useState("");
  const [walkMinutes, setWalkMinutes] = useState("");
  const [status, setStatus] = useState<"" | DayStatus>("");
  const [notes, setNotes] = useState("");

  const [sourceLabel, setSourceLabel] = useState<string>("Ready for payload");
  const [parseError, setParseError] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);

  const [existingDay, setExistingDay] = useState<DailyFoodLog | null>(null);
  const [loadingExisting, setLoadingExisting] = useState(false);

  const [cookieAuth, setCookieAuth] = useState<boolean | null>(null);
  const [ownerKey, setOwnerKey] = useState("");
  const [keySource, setKeySource] = useState<"none" | "saved" | "link">("none");
  const [keyVerified, setKeyVerified] = useState(false);
  const [showKeyInput, setShowKeyInput] = useState(false);
  const [rememberKey, setRememberKey] = useState(true);

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedResult, setSavedResult] = useState<{
    date: string;
    mode: IngestMode;
    addedCount: number;
    day: DailyFoodLog | null;
  } | null>(null);

  const [manualJson, setManualJson] = useState("");
  const [showManualJson, setShowManualJson] = useState(false);
  const [showPrompt, setShowPrompt] = useState(false);
  const [promptCopied, setPromptCopied] = useState(false);

  const applyPayload = useCallback(
    (payload: FoodIngestPayload, nextWarnings: string[], label: string) => {
      setDate(payload.date || defaultDate);
      setMode(payload.mode);
      setRows(payload.items.map(itemToRow));
      setWaterLiters(
        payload.water_liters !== undefined ? String(payload.water_liters) : ""
      );
      setWalkMinutes(
        payload.walk_minutes !== undefined ? String(payload.walk_minutes) : ""
      );
      setStatus(payload.status ?? "");
      setNotes(payload.notes ?? "");
      setWarnings(nextWarnings);
      setParseError(null);
      setSaveError(null);
      setSavedResult(null);
      setSourceLabel(label);
    },
    [defaultDate]
  );

  const loadFromLocation = useCallback(() => {
    if (typeof window === "undefined") return;

    // Pick up optional #key=<token> (or #token=<token>) from URL hash and scrub it from the address bar
    const hashKey = extractKeyParamFromHash(window.location.hash);
    if (hashKey) {
      setOwnerKey(hashKey);
      setKeySource("link");
      setShowKeyInput(false);
      try {
        window.localStorage.setItem(LOCAL_KEY_STORAGE, hashKey);
      } catch {
        // ignore if storage blocked
      }
      // Remove key/token from visible hash while keeping #data if present
      try {
        const rawHash = window.location.hash.startsWith("#")
          ? window.location.hash.slice(1)
          : window.location.hash;
        const hp = new URLSearchParams(rawHash);
        hp.delete("key");
        hp.delete("token");
        const nextHash = hp.toString();
        const nextUrl = `${window.location.pathname}${window.location.search}${nextHash ? `#${nextHash}` : ""}`;
        window.history.replaceState(null, "", nextUrl);
      } catch {
        // ignore
      }
    }

    const hashData = extractDataParamFromHash(window.location.hash);
    if (hashData) {
      const res = decodeFoodIngestPayload(hashData, defaultDate);
      if (res.ok) {
        applyPayload(
          res.payload,
          res.warnings,
          `Decoded ${res.payload.items.length} item${res.payload.items.length === 1 ? "" : "s"} from #data link`
        );
      } else {
        setParseError(res.error);
        setShowManualJson(true);
        setSourceLabel("Could not decode #data link");
      }
      return;
    }

    const searchParams = new URLSearchParams(window.location.search);
    const queryRes = parseFoodIngestSearchParams(searchParams, defaultDate);
    if (queryRes) {
      if (queryRes.ok) {
        applyPayload(
          queryRes.payload,
          queryRes.warnings,
          `Loaded ${queryRes.payload.items.length} item${queryRes.payload.items.length === 1 ? "" : "s"} from URL params`
        );
      } else {
        setParseError(queryRes.error);
        setShowManualJson(true);
        setSourceLabel("Invalid URL parameters");
      }
      return;
    }

    // No incoming payload: start with one blank editable row
    setRows((prev) => (prev.length > 0 ? prev : [emptyRow()]));
    setSourceLabel(
      hashKey
        ? "Device unlocked from link — ready for meals"
        : "Manual entry or paste JSON / open a Gemini link"
    );
  }, [applyPayload, defaultDate]);

  // Decode #data / ?params on mount & on hashchange
  useEffect(() => {
    loadFromLocation();
    window.addEventListener("hashchange", loadFromLocation);
    return () => window.removeEventListener("hashchange", loadFromLocation);
  }, [loadFromLocation]);

  // Global Cmd+V / Ctrl+V paste support when not focused on a form field
  useEffect(() => {
    function onWindowPaste(e: ClipboardEvent) {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      const text = e.clipboardData?.getData("text/plain") || "";
      if (!text.trim()) return;
      const res = parseSmartFoodInput(text, defaultDate);
      if (res.ok) {
        e.preventDefault();
        applyPayload(
          res.payload,
          res.warnings,
          `Pasted ${res.payload.items.length} item${res.payload.items.length === 1 ? "" : "s"} from clipboard`
        );
        setShowManualJson(false);
      }
    }
    window.addEventListener("paste", onWindowPaste);
    return () => window.removeEventListener("paste", onWindowPaste);
  }, [applyPayload, defaultDate]);

  // Restore persistent device key & check cookie auth on mount
  useEffect(() => {
    try {
      const stored =
        window.localStorage.getItem(LOCAL_KEY_STORAGE) ||
        window.sessionStorage.getItem(LOCAL_KEY_STORAGE);
      if (stored) {
        setOwnerKey((prev) => prev || stored);
        setKeySource((prev) => (prev === "none" ? "saved" : prev));
      }
    } catch {
      // storage may be unavailable
    }

    let cancelled = false;
    fetch("/api/days?auth=1", { credentials: "same-origin", cache: "no-store" })
      .then((r) => r.json())
      .then((data: { ok?: boolean; authenticated?: boolean }) => {
        if (!cancelled) {
          setCookieAuth(Boolean(data.authenticated));
        }
      })
      .catch(() => {
        if (!cancelled) setCookieAuth(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Verify saved/link key automatically so the user sees a green ready state without re-typing
  useEffect(() => {
    if (cookieAuth || !ownerKey.trim()) {
      setKeyVerified(false);
      return;
    }
    let cancelled = false;
    fetch("/api/days?auth=1", {
      credentials: "same-origin",
      cache: "no-store",
      headers: { Authorization: `Bearer ${ownerKey.trim()}` },
    })
      .then((r) => r.json())
      .then((data: { ok?: boolean; authenticated?: boolean }) => {
        if (!cancelled) {
          setKeyVerified(Boolean(data.authenticated));
        }
      })
      .catch(() => {
        if (!cancelled) setKeyVerified(false);
      });
    return () => {
      cancelled = true;
    };
  }, [cookieAuth, ownerKey]);

  // Load existing logged meals for the selected date
  useEffect(() => {
    if (!isValidIsoDatePure(date)) {
      setExistingDay(null);
      return;
    }
    let cancelled = false;
    setLoadingExisting(true);
    fetch(`/api/days?date=${encodeURIComponent(date)}&fresh=1`, {
      cache: "no-store",
    })
      .then((r) => r.json())
      .then((data: { ok?: boolean; day?: DailyFoodLog | null }) => {
        if (!cancelled) {
          setExistingDay(data.ok ? data.day ?? null : null);
        }
      })
      .catch(() => {
        if (!cancelled) setExistingDay(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingExisting(false);
      });
    return () => {
      cancelled = true;
    };
  }, [date]);

  // Feature-detected WebMCP registration (stages items into preview form; user still clicks Confirm & Save)
  useEffect(() => {
    if (typeof navigator === "undefined") return;
    const mc = (navigator as NavigatorWithModelContext).modelContext;
    if (!mc || typeof mc.registerTool !== "function") return;

    try {
      mc.registerTool({
        name: "log_todays_food",
        description:
          "Stage meal items and optional day metrics into the mdht.me /days/ingest confirmation form for the owner to review and save.",
        inputSchema: {
          type: "object",
          properties: {
            date: { type: "string", description: "YYYY-MM-DD (defaults to Cairo today)" },
            mode: { type: "string", enum: ["append", "replace"] },
            items: {
              type: "array",
              items: {
                type: "object",
                required: ["title"],
                properties: {
                  time: { type: "string" },
                  title: { type: "string" },
                  calories: { type: "number" },
                  protein_g: { type: "number" },
                  carbs_g: { type: "number" },
                  fat_g: { type: "number" },
                  note: { type: "string" },
                },
              },
            },
            water_liters: { type: "number" },
            walk_minutes: { type: "number" },
            notes: { type: "string" },
          },
        },
        execute: async (input: unknown) => {
          const res = validateFoodIngestInput(input, {
            fallbackDate: defaultDate,
            defaultMode: "append",
          });
          if (!res.ok) {
            return { ok: false, error: res.error };
          }
          applyPayload(res.payload, res.warnings, "Staged via WebMCP — click Confirm & Save");
          return {
            ok: true,
            staged: true,
            requiresConfirmation: true,
            date: res.payload.date,
            itemCount: res.payload.items.length,
          };
        },
      });
    } catch {
      // Ignore if browser rejects registration
    }

    return () => {
      try {
        mc.unregisterTool?.("log_todays_food");
      } catch {
        // ignore
      }
    };
  }, [applyPayload, defaultDate]);

  const incomingTotals = useMemo(() => {
    let kcal = 0;
    let protein = 0;
    let validCount = 0;
    for (const r of rows) {
      if (!r.title.trim()) continue;
      validCount += 1;
      kcal += Math.max(0, Math.round(Number(r.calories || 0)) || 0);
      protein += Math.max(0, Number(r.protein_g || 0) || 0);
    }
    return { kcal, protein: Math.round(protein * 10) / 10, validCount };
  }, [rows]);

  const projectedTotals = useMemo(() => {
    const baseKcal = mode === "append" ? existingDay?.total_calories ?? 0 : 0;
    const baseProtein = mode === "append" ? existingDay?.total_protein ?? 0 : 0;
    return {
      kcal: baseKcal + incomingTotals.kcal,
      protein: Math.round(baseProtein + incomingTotals.protein),
    };
  }, [existingDay, incomingTotals, mode]);

  const sampleTestUrl = useMemo(() => {
    return buildFoodIngestUrl(
      {
        items: [
          {
            time: "14:00",
            title: "200g grilled chicken breast + rice",
            calories: 560,
            protein_g: 52,
            carbs_g: 48,
            fat_g: 12,
            sodium_mg: null,
            potassium_mg: null,
            image_url: DEFAULT_MEAL_IMAGE,
            note: "Lunch",
          },
        ],
      },
      typeof window !== "undefined" ? window.location.origin : "https://mdht.me"
    );
  }, []);

  function updateRow(uid: string, field: keyof EditableRow, value: string) {
    setRows((prev) =>
      prev.map((r) => (r.uid === uid ? { ...r, [field]: value } : r))
    );
  }

  function removeRow(uid: string) {
    setRows((prev) => prev.filter((r) => r.uid !== uid));
  }

  function handleParseManualJson() {
    const res = parseSmartFoodInput(manualJson, defaultDate);
    if (!res.ok) {
      setParseError(res.error);
      return;
    }
    applyPayload(
      res.payload,
      res.warnings,
      `Loaded ${res.payload.items.length} item${res.payload.items.length === 1 ? "" : "s"} from pasted input`
    );
    setShowManualJson(false);
  }

  async function handlePasteClipboard() {
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        setShowManualJson(true);
        return;
      }
      const res = parseSmartFoodInput(text, defaultDate);
      if (res.ok) {
        applyPayload(
          res.payload,
          res.warnings,
          `Loaded ${res.payload.items.length} item${res.payload.items.length === 1 ? "" : "s"} from clipboard`
        );
        setShowManualJson(false);
      } else {
        setManualJson(text);
        setShowManualJson(true);
        setParseError(res.error);
      }
    } catch {
      setShowManualJson(true);
    }
  }

  const resolvedGeminiPrompt = useMemo(() => {
    const key = ownerKey.trim();
    if (!key) return GEMINI_FOOD_INGEST_PROMPT;
    return GEMINI_FOOD_INGEST_PROMPT.replaceAll("<YOUR_WEIGHT_API_KEY>", key);
  }, [ownerKey]);

  async function handleCopyPrompt() {
    const ok = await copyTextReliably(resolvedGeminiPrompt);
    if (ok) {
      setPromptCopied(true);
      setTimeout(() => setPromptCopied(false), 1800);
    }
  }

  async function handleConfirmSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaveError(null);
    setSavedResult(null);

    if (!isValidIsoDatePure(date)) {
      setSaveError("Enter a valid date in YYYY-MM-DD format.");
      return;
    }

    const items = rows
      .filter((r) => r.title.trim().length > 0)
      .map((r) => ({
        ...(r.id ? { id: r.id } : {}),
        time: r.time.trim(),
        title: r.title.trim(),
        calories: Math.max(0, Math.round(Number(r.calories || 0)) || 0),
        protein_g: Math.max(0, Number(r.protein_g || 0) || 0),
        carbs_g: parseOptionalNumber(r.carbs_g),
        fat_g: parseOptionalNumber(r.fat_g),
        sodium_mg: parseOptionalNumber(r.sodium_mg),
        potassium_mg: parseOptionalNumber(r.potassium_mg),
        image_url: r.image_url || DEFAULT_MEAL_IMAGE,
        note: r.note.trim(),
      }));

    const waterNum = parseOptionalNumber(waterLiters);
    const walkNum = parseOptionalNumber(walkMinutes);
    const hasDayUpdates =
      waterNum !== null ||
      walkNum !== null ||
      status !== "" ||
      notes.trim() !== "";

    if (items.length === 0 && !hasDayUpdates && mode !== "replace") {
      setSaveError("Add at least one meal title (or a day update) before saving.");
      return;
    }

    if (!cookieAuth && !ownerKey.trim()) {
      setSaveError("Enter your owner password or API key below to authorize saving.");
      return;
    }

    const requestBody: Record<string, unknown> = {
      date,
      mode,
      items,
    };
    if (waterNum !== null) requestBody.water_liters = waterNum;
    if (walkNum !== null) requestBody.walk_minutes = Math.round(walkNum);
    if (status) requestBody.status = status;
    if (notes.trim()) requestBody.notes = notes.trim();

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (ownerKey.trim()) {
      headers.Authorization = `Bearer ${ownerKey.trim()}`;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/days", {
        method: "POST",
        credentials: "same-origin",
        headers,
        body: JSON.stringify(requestBody),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        date?: string;
        mode?: IngestMode;
        addedCount?: number;
        day?: DailyFoodLog | null;
      };

      if (!res.ok || !data.ok) {
        if (res.status === 401) {
          setCookieAuth(false);
          setKeyVerified(false);
          setShowKeyInput(true);
        }
        setSaveError(data.error || `Save failed (HTTP ${res.status}).`);
        return;
      }

      if (ownerKey.trim()) {
        setKeyVerified(true);
        setShowKeyInput(false);
        try {
          if (rememberKey) {
            window.localStorage.setItem(LOCAL_KEY_STORAGE, ownerKey.trim());
            setKeySource((prev) => (prev === "none" ? "saved" : prev));
          } else {
            window.localStorage.removeItem(LOCAL_KEY_STORAGE);
          }
        } catch {
          // ignore
        }
        // If they entered ADMIN_PASSWORD, also upgrade to a persistent httpOnly cookie
        if (!cookieAuth) {
          fetch("/api/admin/login", {
            method: "POST",
            credentials: "same-origin",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ password: ownerKey.trim() }),
          })
            .then((r) => {
              if (r.ok) setCookieAuth(true);
            })
            .catch(() => {
              // WEIGHT_API_KEY won't match /api/admin/login — localStorage key still works
            });
        }
      }

      const savedDate = data.date || date;
      setExistingDay(data.day ?? null);
      setSavedResult({
        date: savedDate,
        mode: data.mode || mode,
        addedCount: data.addedCount ?? items.length,
        day: data.day ?? null,
      });

      // Immediately evict & re-warm food/day pages in Service Worker + notify open tabs (0 stale flash!)
      if (typeof window !== "undefined") {
        const dayPath = dateToDayPath(savedDate);
        try {
          navigator.serviceWorker?.controller?.postMessage({
            type: "INVALIDATE_PREFIXES",
            prefixes: ["/foods", "/days", "/this-week", "/last-week", "/api/days", dayPath],
            rewarm: ["/foods", "/foods/latest", "/days", dayPath],
          });
        } catch {
          // ignore
        }
        try {
          if ("BroadcastChannel" in window) {
            const ch = new BroadcastChannel("mdht-sync");
            ch.postMessage({ type: "food-updated", date: savedDate });
            ch.close();
          }
        } catch {
          // ignore
        }
      }

      // Clear #data hash so a refresh won't accidentally re-stage the same meal
      if (typeof window !== "undefined" && (window.location.hash || window.location.search)) {
        try {
          window.history.replaceState(null, "", "/days/ingest");
        } catch {
          // ignore
        }
      }
    } catch {
      setSaveError("Network error while saving. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  const webMcpFormAttrs = {
    toolname: "log_todays_food",
    tooldescription: "Review and save today's food entries to mdht.me",
  } as Record<string, string>;

  return (
    <div className="fl-page">
      <div className="fl-topbar">
        <div className="fl-crumbs">
          <Link href="/">mdht.me</Link>
          <span className="sep">/</span>
          <Link href="/days">Days</Link>
          <span className="sep">/</span>
          <span className="cur">Ingest</span>
        </div>

        <div className="fl-nav-group">
          <button
            type="button"
            className="fl-btn"
            onClick={handlePasteClipboard}
          >
            Paste from Clipboard
          </button>
          <button
            type="button"
            className={`fl-btn ${showManualJson ? "active" : ""}`}
            onClick={() => setShowManualJson((v) => !v)}
          >
            Paste Link / JSON
          </button>
          <button
            type="button"
            className={`fl-btn ${showPrompt ? "active" : ""}`}
            onClick={() => setShowPrompt((v) => !v)}
          >
            Gemini Prompt
          </button>
          <Link className="fl-btn" href="/days">
            Days
          </Link>
          <Link className="fl-btn" href="/foods/latest">
            Latest 7d
          </Link>
        </div>
      </div>

      <header className="fl-head">
        <div className="fl-title-row">
          <h1 className="fl-title">Log Food</h1>
          <span className="fl-tag gray">{sourceLabel}</span>
        </div>
        <p className="fl-sub">
          Review, tweak, and confirm meals from Gemini links (<code>#data=&lt;base64url&gt;</code>) before anything is written.
        </p>
      </header>

      {showPrompt && (
        <section className="ing-card">
          <div className="ing-card-head">
            <div>
              <strong>Gemini Gem / Custom Instruction</strong>
              <span className="ing-muted">Paste into a Gemini Gem or any chat to generate clickable log links.</span>
            </div>
            <div className="fl-nav-group">
              <button type="button" className="fl-btn active" onClick={handleCopyPrompt}>
                {promptCopied ? "Copied" : "Copy prompt"}
              </button>
              <a className="fl-btn" href={sampleTestUrl}>
                Try sample link
              </a>
            </div>
          </div>
          <pre className="ing-pre">{resolvedGeminiPrompt}</pre>
        </section>
      )}

      {showManualJson && (
        <section className="ing-card">
          <div className="ing-card-head">
            <div>
              <strong>Smart Paste (Link, Gemini Reply, or Raw JSON)</strong>
              <span className="ing-muted">Accepts mdht.me links, Google-wrapped Gemini links, raw JSON, or a full pasted chat reply.</span>
            </div>
            <button type="button" className="fl-btn active" onClick={handleParseManualJson}>
              Load Payload
            </button>
          </div>
          <textarea
            className="ing-textarea"
            rows={5}
            value={manualJson}
            onChange={(e) => setManualJson(e.target.value)}
            placeholder='Paste https://mdht.me/days/ingest#data=..., a Gemini link, or {"items":[...]}'
          />
        </section>
      )}

      {parseError && (
        <div className="ing-alert error" role="alert">
          <strong>Payload error:</strong> {parseError}
        </div>
      )}

      {warnings.length > 0 && (
        <div className="ing-alert warn">
          <strong>Notes:</strong> {warnings.join(" · ")}
        </div>
      )}

      {savedResult && (
        <div className="ing-alert ok" role="status">
          <div className="ing-saved-row">
            <div>
              <strong>
                Saved {savedResult.addedCount} item{savedResult.addedCount === 1 ? "" : "s"} ({savedResult.mode}) to {savedResult.date}
              </strong>
              {savedResult.day && (
                <span className="ing-muted">
                  Day total: {savedResult.day.total_calories} kcal · {savedResult.day.total_protein}g P
                </span>
              )}
            </div>
            <div className="fl-nav-group">
              <Link className="fl-btn active" href={dateToDayPath(savedResult.date)}>
                View {savedResult.date} →
              </Link>
              <Link className="fl-btn" href="/foods/latest">
                Latest 7d
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Projected Totals Strip */}
      <section className="fl-stat-strip" aria-label="Projected day totals">
        <div className="fl-stat-cell">
          <span className="fl-stat-label">Incoming</span>
          <span className="fl-stat-val">+{incomingTotals.kcal} kcal</span>
          <span className="fl-stat-sub">
            +{incomingTotals.protein}g P · {incomingTotals.validCount} item{incomingTotals.validCount === 1 ? "" : "s"}
          </span>
        </div>
        <div className="fl-stat-cell">
          <span className="fl-stat-label">Projected Calories</span>
          <span
            className="fl-stat-val"
            style={{
              color:
                projectedTotals.kcal > DAILY_TARGETS.calories_cap
                  ? "#fb923c"
                  : "#4ade80",
            }}
          >
            {projectedTotals.kcal} / {DAILY_TARGETS.calories_cap}
          </span>
          <span className="fl-stat-sub">
            {projectedTotals.kcal <= DAILY_TARGETS.calories_cap
              ? `${DAILY_TARGETS.calories_cap - projectedTotals.kcal} kcal left`
              : `${projectedTotals.kcal - DAILY_TARGETS.calories_cap} kcal over cap`}
          </span>
        </div>
        <div className="fl-stat-cell">
          <span className="fl-stat-label">Projected Protein</span>
          <span
            className="fl-stat-val"
            style={{
              color:
                projectedTotals.protein >= DAILY_TARGETS.protein_g_min
                  ? "#4ade80"
                  : "var(--ink)",
            }}
          >
            {projectedTotals.protein}g / {DAILY_TARGETS.protein_g}g
          </span>
          <span className="fl-stat-sub">
            {projectedTotals.protein >= DAILY_TARGETS.protein_g_min
              ? "Target range hit"
              : `${DAILY_TARGETS.protein_g_min - projectedTotals.protein}g to min`}
          </span>
        </div>
      </section>

      <form className="ing-form" onSubmit={handleConfirmSave} {...webMcpFormAttrs}>
        {/* Target date & Write mode */}
        <section className="ing-card">
          <div className="ing-controls-grid">
            <label className="ing-field">
              <span>Date (Africa/Cairo)</span>
              <input
                type="date"
                className="ing-input"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </label>

            <div className="ing-field">
              <span>Write Mode</span>
              <div className="fl-seg" role="radiogroup" aria-label="Write mode">
                <button
                  type="button"
                  className={`fl-seg-btn ${mode === "append" ? "active" : ""}`}
                  onClick={() => setMode("append")}
                >
                  Append (keep existing)
                </button>
                <button
                  type="button"
                  className={`fl-seg-btn ${mode === "replace" ? "active" : ""}`}
                  onClick={() => setMode("replace")}
                >
                  Replace day
                </button>
              </div>
            </div>
          </div>

          {mode === "replace" && existingDay && existingDay.items.length > 0 && (
            <div className="ing-alert warn" style={{ marginTop: 12, marginBottom: 0 }}>
              Replace mode will overwrite the {existingDay.items.length} existing meal{existingDay.items.length === 1 ? "" : "s"} currently logged on {date}.
            </div>
          )}
        </section>

        {/* Existing meals on target date */}
        <section className="ing-card">
          <div className="ing-card-head">
            <div>
              <strong>Currently Logged on {date}</strong>
              <span className="ing-muted">
                {loadingExisting
                  ? "Checking existing entries…"
                  : existingDay && existingDay.items.length > 0
                    ? `${existingDay.items.length} item${existingDay.items.length === 1 ? "" : "s"} · ${existingDay.total_calories} kcal · ${existingDay.total_protein}g P`
                    : "No meals logged yet for this date."}
              </span>
            </div>
            {existingDay && (
              <Link className="fl-btn" href={dateToDayPath(date)}>
                Open day
              </Link>
            )}
          </div>

          {existingDay && existingDay.items.length > 0 && (
            <ul className="ing-existing-list">
              {existingDay.items.map((it) => (
                <li key={it.id} className={mode === "replace" ? "is-replaced" : undefined}>
                  <span className="ing-ex-time">{it.time || "—"}</span>
                  <span className="ing-ex-title" dir="auto">{it.title}</span>
                  <span className="ing-ex-macros">
                    {it.calories} kcal · {it.protein_g}g P
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Incoming Editable Items */}
        <section className="ing-card">
          <div className="ing-card-head">
            <div>
              <strong>Incoming Meals (Editable)</strong>
              <span className="ing-muted">Edit any title or macro before saving.</span>
            </div>
            <button
              type="button"
              className="fl-btn"
              onClick={() => setRows((prev) => [...prev, emptyRow()])}
            >
              + Add meal
            </button>
          </div>

          {rows.length === 0 ? (
            <p className="ing-muted" style={{ margin: "8px 0 0" }}>
              No meal rows staged. Click &ldquo;+ Add meal&rdquo; or paste JSON.
            </p>
          ) : (
            <div className="ing-rows">
              {rows.map((row, idx) => (
                <div key={row.uid} className="ing-row">
                  <div className="ing-row-top">
                    <input
                      type="text"
                      className="ing-input ing-time"
                      placeholder="14:00"
                      value={row.time}
                      onChange={(e) => updateRow(row.uid, "time", e.target.value)}
                      aria-label={`Meal ${idx + 1} time`}
                    />
                    <input
                      type="text"
                      className="ing-input ing-title"
                      placeholder="Meal title (required)"
                      value={row.title}
                      onChange={(e) => updateRow(row.uid, "title", e.target.value)}
                      aria-label={`Meal ${idx + 1} title`}
                    />
                    <button
                      type="button"
                      className="ing-del-btn"
                      onClick={() => removeRow(row.uid)}
                      aria-label={`Remove meal ${idx + 1}`}
                      title="Remove item"
                    >
                      ×
                    </button>
                  </div>

                  <div className="ing-row-macros">
                    <label className="ing-mini">
                      <span>kcal</span>
                      <input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        className="ing-input"
                        value={row.calories}
                        onChange={(e) => updateRow(row.uid, "calories", e.target.value)}
                      />
                    </label>
                    <label className="ing-mini">
                      <span>Protein (g)</span>
                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.5"
                        min={0}
                        className="ing-input"
                        value={row.protein_g}
                        onChange={(e) => updateRow(row.uid, "protein_g", e.target.value)}
                      />
                    </label>
                    <label className="ing-mini">
                      <span>Carbs (g)</span>
                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.5"
                        min={0}
                        className="ing-input"
                        placeholder="—"
                        value={row.carbs_g}
                        onChange={(e) => updateRow(row.uid, "carbs_g", e.target.value)}
                      />
                    </label>
                    <label className="ing-mini">
                      <span>Fat (g)</span>
                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.5"
                        min={0}
                        className="ing-input"
                        placeholder="—"
                        value={row.fat_g}
                        onChange={(e) => updateRow(row.uid, "fat_g", e.target.value)}
                      />
                    </label>
                    <label className="ing-mini ing-mini-note">
                      <span>Note</span>
                      <input
                        type="text"
                        className="ing-input"
                        placeholder="Portion or details"
                        value={row.note}
                        onChange={(e) => updateRow(row.uid, "note", e.target.value)}
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Optional Day Metrics */}
        <section className="ing-card">
          <div className="ing-card-head">
            <div>
              <strong>Optional Day Metrics</strong>
              <span className="ing-muted">Leave blank to keep existing values for {date}.</span>
            </div>
          </div>
          <div className="ing-day-meta-grid">
            <label className="ing-mini">
              <span>Water (L)</span>
              <input
                type="number"
                inputMode="decimal"
                step="0.1"
                min={0}
                max={30}
                className="ing-input"
                placeholder={existingDay ? String(existingDay.water_liters) : "0"}
                value={waterLiters}
                onChange={(e) => setWaterLiters(e.target.value)}
              />
            </label>
            <label className="ing-mini">
              <span>Walk (min)</span>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={1440}
                className="ing-input"
                placeholder={existingDay ? String(existingDay.walk_minutes) : "0"}
                value={walkMinutes}
                onChange={(e) => setWalkMinutes(e.target.value)}
              />
            </label>
            <label className="ing-mini">
              <span>Status</span>
              <select
                className="ing-input"
                value={status}
                onChange={(e) => setStatus(e.target.value as "" | DayStatus)}
              >
                <option value="">Keep current ({existingDay?.status || "in_progress"})</option>
                {ALLOWED_DAY_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </label>
            <label className="ing-mini ing-mini-wide">
              <span>Day notes</span>
              <input
                type="text"
                className="ing-input"
                placeholder={existingDay?.notes || "Optional day summary"}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </label>
          </div>
        </section>

        {/* Auth & Explicit Confirm Footer */}
        <section className="ing-card ing-confirm-bar">
          <div className="ing-auth-block">
            {cookieAuth ? (
              <div className="ing-auth-ok">
                <span className="fl-tag green">Owner session active</span>
                <span className="ing-muted">Ready to save with 1 click.</span>
              </div>
            ) : keyVerified && !showKeyInput ? (
              <div className="ing-auth-ok">
                <span className="fl-tag green">
                  {keySource === "link" ? "Authorized via link" : "Device unlocked"}
                </span>
                <span className="ing-muted">Ready to save — no password needed.</span>
                <button
                  type="button"
                  className="fl-btn"
                  onClick={() => setShowKeyInput(true)}
                >
                  Change key
                </button>
              </div>
            ) : (
              <div className="ing-auth-inputs">
                <label className="ing-mini" style={{ flex: 1 }}>
                  <span>Owner Password or API Key (enter once — remembered on this device)</span>
                  <input
                    type="password"
                    autoComplete="current-password"
                    className="ing-input"
                    placeholder="ADMIN_PASSWORD or WEIGHT_API_KEY"
                    value={ownerKey}
                    onChange={(e) => setOwnerKey(e.target.value)}
                  />
                </label>
                <label className="ing-check">
                  <input
                    type="checkbox"
                    checked={rememberKey}
                    onChange={(e) => setRememberKey(e.target.checked)}
                  />
                  <span>Remember on this device</span>
                </label>
              </div>
            )}
          </div>

          {saveError && (
            <div className="ing-alert error" role="alert" style={{ marginTop: 12, marginBottom: 0 }}>
              {saveError}
            </div>
          )}

          <div className="ing-submit-row">
            <span className="ing-muted">
              Nothing is saved until you click Confirm &amp; Save.
            </span>
            <button
              type="submit"
              className="ing-submit-btn"
              disabled={saving}
            >
              {saving
                ? "Saving…"
                : mode === "replace"
                  ? `Confirm & Replace ${date}`
                  : `Confirm & Save to ${date}`}
            </button>
          </div>
        </section>
      </form>
    </div>
  );
}
