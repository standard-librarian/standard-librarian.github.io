<script lang="ts">
  import { copyTextReliably } from "@/lib/clipboard";

  const AGENT_STEPS = [
    {
      step: "1. Parse Intent",
      input: 'User: "List my 2024 Toyota Camry in Kuwait for 6500 KWD, white, 42k km"',
      raw: {
        status: "warn",
        badge: "Unbounded free-text JSON",
        output: '{ "make": "Toyota", "category_id": 9921, "price": "6500 KWD", "km": "42k" }',
        note: "Hallucinated category_id (9921 does not exist) and returned stringified numbers.",
      },
      deterministic: {
        status: "ok",
        badge: "State: EXTRACT_ATTRIBUTES",
        output: '{ "state": "LOOKUP_CATEGORY", "make": "Toyota", "model": "Camry", "year": 2024, "price_kwd": 6500, "mileage_km": 42000 }',
        note: "Strict Go struct schema + currency/unit normalizer; no IDs guessed by the model.",
      },
    },
    {
      step: "2. Ground Taxonomy",
      input: "Resolve catalog IDs before touching write APIs",
      raw: {
        status: "fail",
        badge: "Skipped lookup",
        output: "POST /v1/listings -> 422 Unprocessable Entity (unknown category_id 9921)",
        note: "Model retries blindly with another guessed ID, burning tokens and latency.",
      },
      deterministic: {
        status: "ok",
        badge: "MCP Tool: lookup_taxonomy",
        output: 'tool_result: { "category_id": 412, "path": "Motors > Cars > Toyota > Camry", "required_fields": ["trim", "gearbox"] }',
        note: "Deterministic tool call returns authoritative DB IDs + missing required fields.",
      },
    },
    {
      step: "3. Gap Check",
      input: "Handle missing required listing fields",
      raw: {
        status: "fail",
        badge: "Silent fabrication",
        output: '{ "gearbox": "Automatic", "trim": "LE" } // invented without asking user',
        note: "Silent hallucination ships inaccurate listings and triggers customer complaints.",
      },
      deterministic: {
        status: "ok",
        badge: "State: CLARIFY_MISSING",
        output: 'prompt_user: "Got it — 2024 Toyota Camry (42,000 km, 6,500 KWD). Quick check: Automatic or Manual, and which trim?"',
        note: "State machine refuses transition to COMMIT until every required constraint passes.",
      },
    },
    {
      step: "4. Idempotent Commit",
      input: "Publish validated listing to production API",
      raw: {
        status: "fail",
        badge: "No idempotency key",
        output: "Network timeout -> agent retries -> duplicate listing created in DB",
        note: "Unbounded agent loops create duplicate writes and un-auditable mutations.",
      },
      deterministic: {
        status: "ok",
        badge: "State: COMMITTED (idempotent)",
        output: '201 Created · listing_id: "lst_8f31a" · idempotency_key: "req_9021" · audit_trace: saved',
        note: "Single transactional write with idempotency key, structured trace, and zero hallucinations.",
      },
    },
  ] as const;

  let activeTab = $state<"roi" | "agent" | "mcp">("roi");

  let gbPerMonth = $state(5000);
  let endpoints = $state(2);
  const awsMonthly = $derived(Math.round(endpoints * 219 + gbPerMonth * 0.13));
  const selfHostedMonthly = $derived(gbPerMonth > 15000 ? 96 : gbPerMonth > 4000 ? 48 : 24);
  const monthlySavings = $derived(Math.max(0, awsMonthly - selfHostedMonthly));
  const annualSavings = $derived(monthlySavings * 12);
  const sprintEstimate = $derived(gbPerMonth > 15000 ? 3500 : 2200);
  const paybackDays = $derived(
    monthlySavings > 0 ? Math.max(1, Math.round((sprintEstimate / monthlySavings) * 30)) : 0
  );

  let agentMode = $state<"deterministic" | "raw">("deterministic");
  let agentStepIdx = $state(0);
  const activeStep = $derived(AGENT_STEPS[agentStepIdx]);
  const stepView = $derived(agentMode === "deterministic" ? activeStep.deterministic : activeStep.raw);

  let mcpOutput = $state("");
  let mcpLoading = $state(false);
  let activeMcpDemo = $state<string | null>(null);
  let copiedCmd = $state(false);

  let track = $state("ai-mcp");
  let timeline = $state("Within 2 weeks");
  let name = $state("");
  let contact = $state("");
  let details = $state("");
  let website = $state("");
  let submitting = $state(false);
  let submitResult = $state<{ ok: boolean; message: string } | null>(null);

  async function runMcpDemo(method: string, params: Record<string, unknown>, label: string) {
    activeMcpDemo = label;
    mcpLoading = true;
    try {
      const res = await fetch("/api/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
      });
      const json = await res.json();
      mcpOutput = JSON.stringify(json, null, 2);
    } catch {
      mcpOutput = "Failed to reach /api/mcp";
    } finally {
      mcpLoading = false;
    }
  }

  async function handleCopyMcp() {
    const ok = await copyTextReliably("claude mcp add --transport http mdht https://mdht.me/api/mcp");
    if (ok) {
      copiedCmd = true;
      setTimeout(() => { copiedCmd = false; }, 1800);
    }
  }

  function prefillFromCalculator() {
    track = "sftp-aws-migration";
    details = `We move roughly ${gbPerMonth.toLocaleString()} GB/month across ${endpoints} SFTP endpoint(s) (est. $${awsMonthly.toLocaleString()}/mo on AWS Transfer Family) and want to evaluate migrating to self-hosted SFTPGo.`;
    document.getElementById("scope")?.scrollIntoView({ behavior: "smooth" });
  }

  async function handleInquirySubmit(e: SubmitEvent) {
    e.preventDefault();
    submitting = true;
    submitResult = null;
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, contact, track, timeline, details, website }),
      });
      const data = (await res.json()) as { ok?: boolean; id?: string; error?: string };
      if (!res.ok || !data.ok) {
        submitResult = { ok: false, message: data.error || "Could not submit inquiry." };
      } else {
        submitResult = {
          ok: true,
          message: `Received (${data.id}). I reply within 12 hours with concrete technical thoughts.`,
        };
        name = "";
        contact = "";
        details = "";
      }
    } catch {
      submitResult = { ok: false, message: "Network error — please email mdht.muhd@gmail.com directly." };
    } finally {
      submitting = false;
    }
  }
</script>

<div style="margin-bottom: 56px">
  <div
    style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 16px"
  >
    <h2 class="section-title" style="margin: 0">Interactive Proof — Try It Live</h2>
    <div style="display: flex; gap: 6px; flex-wrap: wrap" role="tablist" aria-label="Interactive proofs">
      {#each [
        { id: "roi", label: "AWS → SFTPGo Savings" },
        { id: "agent", label: "10-State Agent vs Raw LLM" },
        { id: "mcp", label: "Live MCP Endpoint" },
      ] as const as t (t.id)}
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === t.id}
          onclick={() => { activeTab = t.id; }}
          class={`btn ${activeTab === t.id ? "primary" : "ghost"}`}
          style="padding: 6px 12px; font-size: 0.82rem"
        >
          {t.label}
        </button>
      {/each}
    </div>
  </div>

  <div
    style="background: var(--surface); border: 1px solid var(--line-strong); border-radius: 14px; padding: 24px 26px"
  >
    {#if activeTab === "roi"}
      <div>
        <p style="margin: 0 0 20px; color: var(--muted); font-size: 0.94rem">
          Estimate how much replacing <strong>AWS Transfer Family</strong> with self-hosted
          <strong>SFTPGo + MinIO/S3</strong> saves annually (based on
          <a
            href="https://github.com/standard-librarian/sftpgo-manager"
            target="_blank"
            rel="noopener noreferrer"
            style="text-decoration: underline; color: var(--ink)"
          >
            sftpgo-manager
          </a>).
        </p>

        <div
          style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 20px; margin-bottom: 22px"
        >
          <label style="display: block">
            <div style="display: flex; justify-content: space-between; font-size: 0.86rem; margin-bottom: 6px">
              <span style="color: var(--muted)">Monthly SFTP transfer</span>
              <strong>{gbPerMonth.toLocaleString()} GB / mo</strong>
            </div>
            <input
              type="range"
              min={500}
              max={50000}
              step={500}
              bind:value={gbPerMonth}
              style="width: 100%; accent-color: #4ade80"
            />
          </label>

          <label style="display: block">
            <div style="display: flex; justify-content: space-between; font-size: 0.86rem; margin-bottom: 6px">
              <span style="color: var(--muted)">AWS Transfer endpoints</span>
              <strong>{endpoints} endpoint{endpoints > 1 ? "s" : ""}</strong>
            </div>
            <input
              type="range"
              min={1}
              max={6}
              step={1}
              bind:value={endpoints}
              style="width: 100%; accent-color: #4ade80"
            />
          </label>
        </div>

        <div
          style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; margin-bottom: 18px"
        >
          <div style="background: var(--surface-2); border: 1px solid var(--line); border-radius: 10px; padding: 14px 16px">
            <div style="font-size: 0.78rem; color: var(--muted)">Est. AWS Transfer</div>
            <div style="font-size: 1.4rem; font-weight: 700; color: #f87171">${awsMonthly.toLocaleString()}/mo</div>
          </div>
          <div style="background: var(--surface-2); border: 1px solid var(--line); border-radius: 10px; padding: 14px 16px">
            <div style="font-size: 0.78rem; color: var(--muted)">Self-Hosted SFTPGo</div>
            <div style="font-size: 1.4rem; font-weight: 700; color: var(--ink)">~${selfHostedMonthly}/mo</div>
          </div>
          <div style="background: rgba(34,197,94,0.08); border: 1px solid rgba(74,222,128,0.35); border-radius: 10px; padding: 14px 16px">
            <div style="font-size: 0.78rem; color: #86efac">Annual Savings</div>
            <div style="font-size: 1.4rem; font-weight: 700; color: #4ade80">${annualSavings.toLocaleString()}/yr</div>
          </div>
          <div style="background: var(--surface-2); border: 1px solid var(--line); border-radius: 10px; padding: 14px 16px">
            <div style="font-size: 0.78rem; color: var(--muted)">Migration Payback</div>
            <div style="font-size: 1.4rem; font-weight: 700; color: var(--ink)">~{paybackDays} days</div>
          </div>
        </div>

        <button type="button" class="btn primary" onclick={prefillFromCalculator}>
          Scope this SFTPGo migration →
        </button>
      </div>
    {:else if activeTab === "agent"}
      <div>
        <div
          style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; margin-bottom: 16px"
        >
          <p style="margin: 0; color: var(--muted); font-size: 0.92rem">
            Step through how a production Go state machine prevents silent LLM hallucinations.
          </p>
          <div style="display: flex; gap: 6px">
            <button
              type="button"
              class={`btn ${agentMode === "deterministic" ? "primary" : "ghost"}`}
              style="padding: 5px 11px; font-size: 0.8rem"
              onclick={() => { agentMode = "deterministic"; }}
            >
              Deterministic Go + MCP
            </button>
            <button
              type="button"
              class={`btn ${agentMode === "raw" ? "primary" : "ghost"}`}
              style="padding: 5px 11px; font-size: 0.8rem"
              onclick={() => { agentMode = "raw"; }}
            >
              Raw Prompt Loop
            </button>
          </div>
        </div>

        <div style="display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 16px">
          {#each AGENT_STEPS as s, idx (s.step)}
            <button
              type="button"
              onclick={() => { agentStepIdx = idx; }}
              style={`padding: 6px 12px; border-radius: 8px; border: 1px solid ${idx === agentStepIdx ? "var(--ink)" : "var(--line-strong)"}; background: ${idx === agentStepIdx ? "rgba(255,255,255,0.08)" : "transparent"}; color: ${idx === agentStepIdx ? "var(--ink)" : "var(--muted)"}; font-size: 0.82rem; cursor: pointer; font-family: inherit`}
            >
              {s.step}
            </button>
          {/each}
        </div>

        <div
          style={`background: var(--surface-2); border: 1px solid ${
            stepView.status === "ok"
              ? "rgba(74,222,128,0.35)"
              : stepView.status === "warn"
                ? "rgba(250,204,21,0.35)"
                : "rgba(248,113,113,0.4)"
          }; border-radius: 10px; padding: 16px 18px`}
        >
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 10px; flex-wrap: wrap">
            <span style="font-size: 0.84rem; color: var(--muted)">{activeStep.input}</span>
            <span
              class="tag"
              style={`color: ${
                stepView.status === "ok" ? "#4ade80" : stepView.status === "warn" ? "#fde047" : "#f87171"
              }`}
            >
              {stepView.badge}
            </span>
          </div>
          <pre
            style="margin: 0 0 10px; padding: 12px 14px; border-radius: 8px; background: #050507; border: 1px solid var(--line); overflow-x: auto; font-size: 0.82rem; line-height: 1.5; color: #e5e5e5"
          ><code>{stepView.output}</code></pre>
          <div style="font-size: 0.88rem; color: var(--muted)">{stepView.note}</div>
        </div>
      </div>
    {:else}
      <div>
        <p style="margin: 0 0 14px; color: var(--muted); font-size: 0.94rem">
          This site itself runs a live Streamable HTTP <strong>MCP server</strong> at
          <code style="color: var(--ink)">https://mdht.me/api/mcp</code>. Connect it directly in Claude Code or Cursor, or fire a real JSON-RPC 2.0 call below:
        </p>

        <div
          style="display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; background: #050507; border: 1px solid var(--line-strong); border-radius: 10px; padding: 10px 14px; margin-bottom: 14px; font-family: monospace; font-size: 0.82rem"
        >
          <code style="word-break: break-all">claude mcp add --transport http mdht https://mdht.me/api/mcp</code>
          <button
            type="button"
            class="btn ghost"
            style="padding: 4px 10px; font-size: 0.78rem"
            onclick={handleCopyMcp}
          >
            {copiedCmd ? "Copied ✓" : "Copy"}
          </button>
        </div>

        <div style="display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 14px">
          <button
            type="button"
            class={`btn ${activeMcpDemo === "tools/list" ? "primary" : "ghost"}`}
            style="padding: 6px 12px; font-size: 0.82rem"
            disabled={mcpLoading}
            onclick={() => runMcpDemo("tools/list", {}, "tools/list")}
          >
            POST tools/list
          </button>
          <button
            type="button"
            class={`btn ${activeMcpDemo === "oss" ? "primary" : "ghost"}`}
            style="padding: 6px 12px; font-size: 0.82rem"
            disabled={mcpLoading}
            onclick={() => runMcpDemo("tools/call", { name: "get_oss_projects", arguments: {} }, "oss")}
          >
            Call get_oss_projects
          </button>
          <button
            type="button"
            class={`btn ${activeMcpDemo === "sprint" ? "primary" : "ghost"}`}
            style="padding: 6px 12px; font-size: 0.82rem"
            disabled={mcpLoading}
            onclick={() =>
              runMcpDemo("tools/call", {
                name: "estimate_consulting_sprint",
                arguments: { track: "sftp-aws-migration", monthly_transfer_gb: 8000, endpoints: 2 },
              }, "sprint")
            }
          >
            Call estimate_consulting_sprint
          </button>
        </div>

        {#if mcpOutput}
          <pre
            style="margin: 0; max-height: 280px; overflow: auto; padding: 12px 14px; border-radius: 10px; background: #050507; border: 1px solid var(--line); font-size: 0.78rem; line-height: 1.5; color: #d4d4d4"
          ><code>{mcpOutput}</code></pre>
        {:else}
          <div style="font-size: 0.84rem; color: var(--muted)">
            Click any button above to run a live JSON-RPC 2.0 request against <code>/api/mcp</code>.
          </div>
        {/if}
      </div>
    {/if}
  </div>
</div>

<div
  id="scope"
  style="background: var(--surface); border: 1px solid var(--line-strong); border-radius: 14px; padding: 26px 28px; margin-bottom: 48px"
>
  <h2 style="margin: 0 0 6px; font-size: 1.28rem">Send a 20-Second Project Brief</h2>
  <p style="margin: 0 0 20px; color: var(--muted); font-size: 0.92rem">
    Skip back-and-forth scheduling. Drop your stack or bottleneck — I reply within 12 hours with concrete technical thoughts and a fixed quote.
  </p>

  <form onsubmit={handleInquirySubmit} style="position: relative; display: grid; gap: 14px">
    <input
      type="text"
      name="website"
      bind:value={website}
      tabindex={-1}
      autocomplete="off"
      aria-hidden="true"
      style="position: absolute; inset: 0; opacity: 0; pointer-events: none; width: 0; height: 0; margin: 0; padding: 0; border: 0; overflow: hidden"
    />

    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px">
      <label style="display: grid; gap: 6px; font-size: 0.84rem; color: #b4b4bc; min-width: 0">
        Track
        <select
          bind:value={track}
          style="width: 100%; max-width: 100%; min-width: 0; background: var(--surface-2); color: var(--ink); border: 1px solid var(--line-strong); border-radius: 8px; padding: 10px 12px; font-family: inherit; font-size: 0.9rem"
        >
          <option value="ai-mcp">Production AI Agents &amp; Custom MCP ($2k–$5k)</option>
          <option value="go-backend">Go Microservices, Payments &amp; APIs ($3.5k–$6k/mo)</option>
          <option value="sftp-aws-migration">AWS → Self-Hosted SFTPGo / Keycloak ($1.5k–$4k)</option>
          <option value="audit">3-Day Architecture Audit &amp; Spike ($750–$1.2k)</option>
          <option value="full-squad">Full-Squad Product Build (Mobile + Web + Backend)</option>
        </select>
      </label>

      <label style="display: grid; gap: 6px; font-size: 0.84rem; color: #b4b4bc; min-width: 0">
        Timeline
        <select
          bind:value={timeline}
          style="width: 100%; max-width: 100%; min-width: 0; background: var(--surface-2); color: var(--ink); border: 1px solid var(--line-strong); border-radius: 8px; padding: 10px 12px; font-family: inherit; font-size: 0.9rem"
        >
          <option value="ASAP (this week)">ASAP (this week)</option>
          <option value="Within 2 weeks">Within 2 weeks</option>
          <option value="This month">This month</option>
          <option value="Exploring / Flexible">Exploring / Flexible</option>
        </select>
      </label>
    </div>

    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px">
      <label style="display: grid; gap: 6px; font-size: 0.84rem; color: #b4b4bc; min-width: 0">
        Your name / company *
        <input
          required
          type="text"
          placeholder="Jane @ Acme"
          bind:value={name}
          style="width: 100%; min-width: 0; background: var(--surface-2); color: var(--ink); border: 1px solid var(--line-strong); border-radius: 8px; padding: 10px 12px; font-family: inherit; font-size: 0.9rem"
        />
      </label>

      <label style="display: grid; gap: 6px; font-size: 0.84rem; color: #b4b4bc; min-width: 0">
        Email or WhatsApp *
        <input
          required
          type="text"
          placeholder="you@company.com or +971..."
          bind:value={contact}
          style="width: 100%; min-width: 0; background: var(--surface-2); color: var(--ink); border: 1px solid var(--line-strong); border-radius: 8px; padding: 10px 12px; font-family: inherit; font-size: 0.9rem"
        />
      </label>
    </div>

    <label style="display: grid; gap: 6px; font-size: 0.84rem; color: #b4b4bc">
      What are you building or fixing? *
      <textarea
        required
        minlength={10}
        rows={3}
        placeholder="Share your stack, repo/spec link, or bottleneck..."
        bind:value={details}
        style="width: 100%; background: var(--surface-2); color: var(--ink); border: 1px solid var(--line-strong); border-radius: 8px; padding: 10px 12px; font-family: inherit; font-size: 0.9rem; resize: vertical"
      ></textarea>
    </label>

    <div style="display: flex; align-items: center; gap: 14px; flex-wrap: wrap">
      <button type="submit" class="btn primary" disabled={submitting}>
        {submitting ? "Sending…" : "Send Project Brief"}
      </button>
      <a
        class="btn ghost"
        href="https://wa.me/201032123841?text=Hi%20Medhat%2C%20I%27d%20like%20to%20discuss%20a%20project."
        target="_blank"
        rel="noopener noreferrer"
      >
        Or WhatsApp Directly
      </a>
    </div>

    {#if submitResult}
      <div
        role="status"
        style={`padding: 10px 14px; border-radius: 8px; font-size: 0.88rem; background: ${submitResult.ok ? "rgba(34,197,94,0.1)" : "rgba(248,113,113,0.1)"}; border: 1px solid ${submitResult.ok ? "rgba(74,222,128,0.4)" : "rgba(248,113,113,0.4)"}; color: ${submitResult.ok ? "#86efac" : "#fca5a5"}`}
      >
        {submitResult.message}
      </div>
    {/if}
  </form>
</div>
