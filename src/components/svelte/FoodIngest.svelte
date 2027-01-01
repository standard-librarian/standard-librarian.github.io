<script lang="ts">
  import { onMount } from "svelte";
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

  interface Props {
    defaultDate: string;
  }

  let { defaultDate }: Props = $props();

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

  let date = $state(defaultDate);
  let mode = $state<IngestMode>("append");
  let rows = $state<EditableRow[]>([]);
  let waterLiters = $state("");
  let walkMinutes = $state("");
  let status = $state<"" | DayStatus>("");
  let notes = $state("");

  let sourceLabel = $state("Ready for payload");
  let parseError = $state<string | null>(null);
  let warnings = $state<string[]>([]);

  let existingDay = $state<DailyFoodLog | null>(null);
  let loadingExisting = $state(false);

  let cookieAuth = $state<boolean | null>(null);
  let ownerKey = $state("");
  let keySource = $state<"none" | "saved" | "link">("none");
  let keyVerified = $state(false);
  let showKeyInput = $state(false);
  let rememberKey = $state(true);

  let saving = $state(false);
  let saveError = $state<string | null>(null);
  let savedResult = $state<{
    date: string;
    mode: IngestMode;
    addedCount: number;
    day: DailyFoodLog | null;
  } | null>(null);

  let manualJson = $state("");
  let showManualJson = $state(false);
  let showPrompt = $state(false);
  let promptCopied = $state(false);

  function applyPayload(payload: FoodIngestPayload, nextWarnings: string[], label: string) {
    date = payload.date || defaultDate;
    mode = payload.mode;
    rows = payload.items.map(itemToRow);
    waterLiters = payload.water_liters !== undefined ? String(payload.water_liters) : "";
    walkMinutes = payload.walk_minutes !== undefined ? String(payload.walk_minutes) : "";
    status = payload.status ?? "";
    notes = payload.notes ?? "";
    warnings = nextWarnings;
    parseError = null;
    saveError = null;
    savedResult = null;
    sourceLabel = label;
  }

  function loadFromLocation() {
    if (typeof window === "undefined") return;

    const hashKey = extractKeyParamFromHash(window.location.hash);
    if (hashKey) {
      ownerKey = hashKey;
      keySource = "link";
      showKeyInput = false;
      try {
        window.localStorage.setItem(LOCAL_KEY_STORAGE, hashKey);
      } catch {
        // ignore
      }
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
        parseError = res.error;
        showManualJson = true;
        sourceLabel = "Could not decode #data link";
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
        parseError = queryRes.error;
        showManualJson = true;
        sourceLabel = "Invalid URL parameters";
      }
      return;
    }

    if (rows.length === 0) rows = [emptyRow()];
    sourceLabel = hashKey
      ? "Device unlocked from link — ready for meals"
      : "Manual entry or paste JSON / open a Gemini link";
  }

  onMount(() => {
    loadFromLocation();
    window.addEventListener("hashchange", loadFromLocation);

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
        showManualJson = false;
      }
    }
    window.addEventListener("paste", onWindowPaste);

    try {
      const stored =
        window.localStorage.getItem(LOCAL_KEY_STORAGE) ||
        window.sessionStorage.getItem(LOCAL_KEY_STORAGE);
      if (stored && !ownerKey) {
        ownerKey = stored;
        if (keySource === "none") keySource = "saved";
      }
    } catch {
      // ignore
    }

    fetch("/api/days?auth=1", { credentials: "same-origin", cache: "no-store" })
      .then((r) => r.json())
      .then((data: { ok?: boolean; authenticated?: boolean }) => {
        cookieAuth = Boolean(data.authenticated);
      })
      .catch(() => {
        cookieAuth = false;
      });

    // Feature-detected WebMCP registration
    const mc = (navigator as NavigatorWithModelContext).modelContext;
    if (mc && typeof mc.registerTool === "function") {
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
            if (!res.ok) return { ok: false, error: res.error };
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
        // ignore
      }
    }

    return () => {
      window.removeEventListener("hashchange", loadFromLocation);
      window.removeEventListener("paste", onWindowPaste);
      try {
        mc?.unregisterTool?.("log_todays_food");
      } catch {
        // ignore
      }
    };
  });

  // Verify saved/link key automatically
  $effect(() => {
    const key = ownerKey.trim();
    if (cookieAuth || !key) {
      keyVerified = false;
      return;
    }
    let cancelled = false;
    fetch("/api/days?auth=1", {
      credentials: "same-origin",
      cache: "no-store",
      headers: { Authorization: `Bearer ${key}` },
    })
      .then((r) => r.json())
      .then((data: { ok?: boolean; authenticated?: boolean }) => {
        if (!cancelled) keyVerified = Boolean(data.authenticated);
      })
      .catch(() => {
        if (!cancelled) keyVerified = false;
      });
    return () => {
      cancelled = true;
    };
  });

  // Load existing logged meals for the selected date
  $effect(() => {
    const d = date;
    if (!isValidIsoDatePure(d)) {
      existingDay = null;
      return;
    }
    let cancelled = false;
    loadingExisting = true;
    fetch(`/api/days?date=${encodeURIComponent(d)}&fresh=1`, { cache: "no-store" })
      .then((r) => r.json())
      .then((data: { ok?: boolean; day?: DailyFoodLog | null }) => {
        if (!cancelled) existingDay = data.ok ? (data.day ?? null) : null;
      })
      .catch(() => {
        if (!cancelled) existingDay = null;
      })
      .finally(() => {
        if (!cancelled) loadingExisting = false;
      });
    return () => {
      cancelled = true;
    };
  });

  const incomingTotals = $derived.by(() => {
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
  });

  const projectedTotals = $derived.by(() => {
    const baseKcal = mode === "append" ? (existingDay?.total_calories ?? 0) : 0;
    const baseProtein = mode === "append" ? (existingDay?.total_protein ?? 0) : 0;
    return {
      kcal: baseKcal + incomingTotals.kcal,
      protein: Math.round(baseProtein + incomingTotals.protein),
    };
  });

  const sampleTestUrl = $derived(
    buildFoodIngestUrl(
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
    )
  );

  const resolvedGeminiPrompt = $derived.by(() => {
    const key = ownerKey.trim();
    if (!key) return GEMINI_FOOD_INGEST_PROMPT;
    return GEMINI_FOOD_INGEST_PROMPT.replaceAll("<YOUR_WEIGHT_API_KEY>", key);
  });

  function removeRow(uid: string) {
    rows = rows.filter((r) => r.uid !== uid);
  }

  function handleParseManualJson() {
    const res = parseSmartFoodInput(manualJson, defaultDate);
    if (!res.ok) {
      parseError = res.error;
      return;
    }
    applyPayload(
      res.payload,
      res.warnings,
      `Loaded ${res.payload.items.length} item${res.payload.items.length === 1 ? "" : "s"} from pasted input`
    );
    showManualJson = false;
  }

  async function handlePasteClipboard() {
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        showManualJson = true;
        return;
      }
      const res = parseSmartFoodInput(text, defaultDate);
      if (res.ok) {
        applyPayload(
          res.payload,
          res.warnings,
          `Loaded ${res.payload.items.length} item${res.payload.items.length === 1 ? "" : "s"} from clipboard`
        );
        showManualJson = false;
      } else {
        manualJson = text;
        showManualJson = true;
        parseError = res.error;
      }
    } catch {
      showManualJson = true;
    }
  }

  async function handleCopyPrompt() {
    const ok = await copyTextReliably(resolvedGeminiPrompt);
    if (ok) {
      promptCopied = true;
      setTimeout(() => { promptCopied = false; }, 1800);
    }
  }

  async function handleConfirmSave(e: SubmitEvent) {
    e.preventDefault();
    saveError = null;
    savedResult = null;

    if (!isValidIsoDatePure(date)) {
      saveError = "Enter a valid date in YYYY-MM-DD format.";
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
      waterNum !== null || walkNum !== null || status !== "" || notes.trim() !== "";

    if (items.length === 0 && !hasDayUpdates && mode !== "replace") {
      saveError = "Add at least one meal title (or a day update) before saving.";
      return;
    }

    if (!cookieAuth && !ownerKey.trim()) {
      saveError = "Enter your owner password or API key below to authorize saving.";
      return;
    }

    const requestBody: Record<string, unknown> = { date, mode, items };
    if (waterNum !== null) requestBody.water_liters = waterNum;
    if (walkNum !== null) requestBody.walk_minutes = Math.round(walkNum);
    if (status) requestBody.status = status;
    if (notes.trim()) requestBody.notes = notes.trim();

    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (ownerKey.trim()) headers.Authorization = `Bearer ${ownerKey.trim()}`;

    saving = true;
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
          cookieAuth = false;
          keyVerified = false;
          showKeyInput = true;
        }
        saveError = data.error || `Save failed (HTTP ${res.status}).`;
        return;
      }

      if (ownerKey.trim()) {
        keyVerified = true;
        showKeyInput = false;
        try {
          if (rememberKey) {
            window.localStorage.setItem(LOCAL_KEY_STORAGE, ownerKey.trim());
            if (keySource === "none") keySource = "saved";
          } else {
            window.localStorage.removeItem(LOCAL_KEY_STORAGE);
          }
        } catch {
          // ignore
        }
        if (!cookieAuth) {
          fetch("/api/admin/login", {
            method: "POST",
            credentials: "same-origin",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ password: ownerKey.trim() }),
          })
            .then((r) => {
              if (r.ok) cookieAuth = true;
            })
            .catch(() => {});
        }
      }

      const savedDate = data.date || date;
      existingDay = data.day ?? null;
      savedResult = {
        date: savedDate,
        mode: data.mode || mode,
        addedCount: data.addedCount ?? items.length,
        day: data.day ?? null,
      };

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

      if (window.location.hash || window.location.search) {
        try {
          window.history.replaceState(null, "", "/days/ingest");
        } catch {
          // ignore
        }
      }
    } catch {
      saveError = "Network error while saving. Check your connection and try again.";
    } finally {
      saving = false;
    }
  }
</script>

<div class="fl-page">
  <div class="fl-topbar">
    <div class="fl-crumbs">
      <a href="/">mdht.me</a>
      <span class="sep">/</span>
      <a href="/days">Days</a>
      <span class="sep">/</span>
      <span class="cur">Ingest</span>
    </div>

    <div class="fl-nav-group">
      <button type="button" class="fl-btn" onclick={handlePasteClipboard}>
        Paste from Clipboard
      </button>
      <button
        type="button"
        class={`fl-btn ${showManualJson ? "active" : ""}`}
        onclick={() => { showManualJson = !showManualJson; }}
      >
        Paste Link / JSON
      </button>
      <button
        type="button"
        class={`fl-btn ${showPrompt ? "active" : ""}`}
        onclick={() => { showPrompt = !showPrompt; }}
      >
        Gemini Prompt
      </button>
      <a class="fl-btn" href="/days">Days</a>
      <a class="fl-btn" href="/foods/latest">Latest 7d</a>
    </div>
  </div>

  <header class="fl-head">
    <div class="fl-title-row">
      <h1 class="fl-title">Log Food</h1>
      {#if sourceLabel && sourceLabel !== "Manual entry or paste JSON / open a Gemini link" && sourceLabel !== "Ready for payload"}
        <span class="fl-tag gray">{sourceLabel}</span>
      {/if}
    </div>
    <p class="fl-sub">
      Review, tweak, and confirm meals from Gemini links (<code>#data=&lt;base64url&gt;</code>) before anything is written.
    </p>
  </header>

  {#if showPrompt}
    <section class="ing-card">
      <div class="ing-card-head">
        <div>
          <strong>Gemini Gem / Custom Instruction</strong>
          <span class="ing-muted">Paste into a Gemini Gem or any chat to generate clickable log links.</span>
        </div>
        <div class="fl-nav-group">
          <button type="button" class="fl-btn active" onclick={handleCopyPrompt}>
            {promptCopied ? "Copied" : "Copy prompt"}
          </button>
          <a class="fl-btn" href={sampleTestUrl}>Try sample link</a>
        </div>
      </div>
      <pre class="ing-pre">{resolvedGeminiPrompt}</pre>
    </section>
  {/if}

  {#if showManualJson}
    <section class="ing-card">
      <div class="ing-card-head">
        <div>
          <strong>Smart Paste (Link, Gemini Reply, or Raw JSON)</strong>
          <span class="ing-muted">Accepts mdht.me links, Google-wrapped Gemini links, raw JSON, or a full pasted chat reply.</span>
        </div>
        <button type="button" class="fl-btn active" onclick={handleParseManualJson}>
          Load Payload
        </button>
      </div>
      <textarea
        class="ing-textarea"
        rows={5}
        bind:value={manualJson}
        placeholder={'Paste https://mdht.me/days/ingest#data=..., a Gemini link, or {"items":[...]}'}
      ></textarea>
    </section>
  {/if}

  {#if parseError}
    <div class="ing-alert error" role="alert">
      <strong>Payload error:</strong> {parseError}
    </div>
  {/if}

  {#if warnings.length > 0}
    <div class="ing-alert warn">
      <strong>Notes:</strong> {warnings.join(" · ")}
    </div>
  {/if}

  {#if savedResult}
    <div class="ing-alert ok" role="status">
      <div class="ing-saved-row">
        <div>
          <strong>
            Saved {savedResult.addedCount} item{savedResult.addedCount === 1 ? "" : "s"} ({savedResult.mode}) to {savedResult.date}
          </strong>
          {#if savedResult.day}
            <span class="ing-muted">
              Day total: {savedResult.day.total_calories} kcal · {savedResult.day.total_protein}g P
            </span>
          {/if}
        </div>
        <div class="fl-nav-group">
          <a class="fl-btn active" href={dateToDayPath(savedResult.date)}>View {savedResult.date} →</a>
          <a class="fl-btn" href="/foods/latest">Latest 7d</a>
        </div>
      </div>
    </div>
  {/if}

  <section class="fl-stat-strip" aria-label="Projected day totals">
    <div class="fl-stat-cell">
      <span class="fl-stat-label">Incoming</span>
      <span class="fl-stat-val">+{incomingTotals.kcal} kcal</span>
      <span class="fl-stat-sub">
        +{incomingTotals.protein}g P · {incomingTotals.validCount} item{incomingTotals.validCount === 1 ? "" : "s"}
      </span>
    </div>
    <div class="fl-stat-cell">
      <span class="fl-stat-label">Projected Calories</span>
      <span
        class="fl-stat-val"
        style={`color: ${projectedTotals.kcal > DAILY_TARGETS.calories_cap ? "#fb923c" : "#4ade80"}`}
      >
        {projectedTotals.kcal} / {DAILY_TARGETS.calories_cap}
      </span>
      <span class="fl-stat-sub">
        {projectedTotals.kcal <= DAILY_TARGETS.calories_cap
          ? `${DAILY_TARGETS.calories_cap - projectedTotals.kcal} kcal left`
          : `${projectedTotals.kcal - DAILY_TARGETS.calories_cap} kcal over cap`}
      </span>
    </div>
    <div class="fl-stat-cell">
      <span class="fl-stat-label">Projected Protein</span>
      <span
        class="fl-stat-val"
        style={`color: ${projectedTotals.protein >= DAILY_TARGETS.protein_g_min ? "#4ade80" : "var(--ink)"}`}
      >
        {projectedTotals.protein}g / {DAILY_TARGETS.protein_g}g
      </span>
      <span class="fl-stat-sub">
        {projectedTotals.protein >= DAILY_TARGETS.protein_g_min
          ? "Target range hit"
          : `${DAILY_TARGETS.protein_g_min - projectedTotals.protein}g to min`}
      </span>
    </div>
  </section>

  <form class="ing-form" onsubmit={handleConfirmSave}>
    <section class="ing-card">
      <div class="ing-controls-grid">
        <label class="ing-field">
          <span>Date (Africa/Cairo)</span>
          <input type="date" class="ing-input" bind:value={date} required />
        </label>

        <div class="ing-field">
          <span>Write Mode</span>
          <div class="fl-seg" role="radiogroup" aria-label="Write mode">
            <button
              type="button"
              class={`fl-seg-btn ${mode === "append" ? "active" : ""}`}
              onclick={() => { mode = "append"; }}
            >
              Append (keep existing)
            </button>
            <button
              type="button"
              class={`fl-seg-btn ${mode === "replace" ? "active" : ""}`}
              onclick={() => { mode = "replace"; }}
            >
              Replace day
            </button>
          </div>
        </div>
      </div>

      {#if mode === "replace" && existingDay && existingDay.items.length > 0}
        <div class="ing-alert warn" style="margin-top: 12px; margin-bottom: 0">
          Replace mode will overwrite the {existingDay.items.length} existing meal{existingDay.items.length === 1 ? "" : "s"} currently logged on {date}.
        </div>
      {/if}
    </section>

    <section class="ing-card">
      <div class="ing-card-head">
        <div>
          <strong>Currently Logged on {date}</strong>
          <span class="ing-muted">
            {loadingExisting
              ? "Checking existing entries…"
              : existingDay && existingDay.items.length > 0
                ? `${existingDay.items.length} item${existingDay.items.length === 1 ? "" : "s"} · ${existingDay.total_calories} kcal · ${existingDay.total_protein}g P`
                : "No meals logged yet for this date."}
          </span>
        </div>
        {#if existingDay}
          <a class="fl-btn" href={dateToDayPath(date)}>Open day</a>
        {/if}
      </div>

      {#if existingDay && existingDay.items.length > 0}
        <ul class="ing-existing-list">
          {#each existingDay.items as it (it.id)}
            <li class={mode === "replace" ? "is-replaced" : undefined}>
              <span class="ing-ex-time">{it.time || "—"}</span>
              <span class="ing-ex-title" dir="auto">{it.title}</span>
              <span class="ing-ex-macros">{it.calories} kcal · {it.protein_g}g P</span>
            </li>
          {/each}
        </ul>
      {/if}
    </section>

    <section class="ing-card">
      <div class="ing-card-head">
        <div>
          <strong>Incoming Meals (Editable)</strong>
          <span class="ing-muted">Edit any title or macro before saving.</span>
        </div>
        <button type="button" class="fl-btn" onclick={() => { rows = [...rows, emptyRow()]; }}>
          + Add meal
        </button>
      </div>

      {#if rows.length === 0}
        <p class="ing-muted" style="margin: 8px 0 0">
          No meal rows staged. Click &ldquo;+ Add meal&rdquo; or paste JSON.
        </p>
      {:else}
        <div class="ing-rows">
          {#each rows as row, idx (row.uid)}
            <div class="ing-row">
              <div class="ing-row-top">
                <input
                  type="text"
                  class="ing-input ing-time"
                  placeholder="14:00"
                  bind:value={row.time}
                  aria-label={`Meal ${idx + 1} time`}
                />
                <input
                  type="text"
                  class="ing-input ing-title"
                  placeholder="Meal title (required)"
                  bind:value={row.title}
                  aria-label={`Meal ${idx + 1} title`}
                />
                <button
                  type="button"
                  class="ing-del-btn"
                  onclick={() => removeRow(row.uid)}
                  aria-label={`Remove meal ${idx + 1}`}
                  title="Remove item"
                >
                  ×
                </button>
              </div>

              <div class="ing-row-macros">
                <label class="ing-mini">
                  <span>kcal</span>
                  <input type="number" inputmode="numeric" min={0} class="ing-input" bind:value={row.calories} />
                </label>
                <label class="ing-mini">
                  <span>Protein (g)</span>
                  <input type="number" inputmode="decimal" step="0.5" min={0} class="ing-input" bind:value={row.protein_g} />
                </label>
                <label class="ing-mini">
                  <span>Carbs (g)</span>
                  <input type="number" inputmode="decimal" step="0.5" min={0} class="ing-input" placeholder="—" bind:value={row.carbs_g} />
                </label>
                <label class="ing-mini">
                  <span>Fat (g)</span>
                  <input type="number" inputmode="decimal" step="0.5" min={0} class="ing-input" placeholder="—" bind:value={row.fat_g} />
                </label>
                <label class="ing-mini ing-mini-note">
                  <span>Note</span>
                  <input type="text" class="ing-input" placeholder="Portion or details" bind:value={row.note} />
                </label>
              </div>
            </div>
          {/each}
        </div>
      {/if}
    </section>

    <section class="ing-card">
      <div class="ing-card-head">
        <div>
          <strong>Optional Day Metrics</strong>
          <span class="ing-muted">Leave blank to keep existing values for {date}.</span>
        </div>
      </div>
      <div class="ing-day-meta-grid">
        <label class="ing-mini">
          <span>Water (L)</span>
          <input
            type="number"
            inputmode="decimal"
            step="0.1"
            min={0}
            max={30}
            class="ing-input"
            placeholder={existingDay ? String(existingDay.water_liters) : "0"}
            bind:value={waterLiters}
          />
        </label>
        <label class="ing-mini">
          <span>Walk (min)</span>
          <input
            type="number"
            inputmode="numeric"
            min={0}
            max={1440}
            class="ing-input"
            placeholder={existingDay ? String(existingDay.walk_minutes) : "0"}
            bind:value={walkMinutes}
          />
        </label>
        <label class="ing-mini">
          <span>Status</span>
          <select class="ing-input" bind:value={status}>
            <option value="">Keep ({existingDay?.status || "active"})</option>
            {#each ALLOWED_DAY_STATUSES as st (st)}
              <option value={st}>{st}</option>
            {/each}
          </select>
        </label>
        <label class="ing-mini ing-mini-wide">
          <span>Day notes</span>
          <input
            type="text"
            class="ing-input"
            placeholder={existingDay?.notes || "Optional day summary"}
            bind:value={notes}
          />
        </label>
      </div>
    </section>

    <section class="ing-card ing-confirm-bar">
      <div class="ing-auth-block">
        {#if cookieAuth}
          <div class="ing-auth-ok">
            <span class="fl-tag green">Owner session active</span>
            <span class="ing-muted">Ready to save with 1 click.</span>
          </div>
        {:else if keyVerified && !showKeyInput}
          <div class="ing-auth-ok">
            <span class="fl-tag green">
              {keySource === "link" ? "Authorized via link" : "Device unlocked"}
            </span>
            <span class="ing-muted">Ready to save — no password needed.</span>
            <button type="button" class="fl-btn" onclick={() => { showKeyInput = true; }}>
              Change key
            </button>
          </div>
        {:else}
          <div class="ing-auth-inputs">
            <label class="ing-mini" style="flex: 1">
              <span>Owner Password or API Key (enter once — remembered on this device)</span>
              <input
                type="password"
                autocomplete="current-password"
                class="ing-input"
                placeholder="ADMIN_PASSWORD or WEIGHT_API_KEY"
                bind:value={ownerKey}
              />
            </label>
            <label class="ing-check">
              <input type="checkbox" bind:checked={rememberKey} />
              <span>Remember on this device</span>
            </label>
          </div>
        {/if}
      </div>

      {#if saveError}
        <div class="ing-alert error" role="alert" style="margin-top: 12px; margin-bottom: 0">
          {saveError}
        </div>
      {/if}

      <div class="ing-submit-row">
        <span class="ing-muted">Nothing is saved until you click Confirm &amp; Save.</span>
        <button type="submit" class="ing-submit-btn" disabled={saving}>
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
