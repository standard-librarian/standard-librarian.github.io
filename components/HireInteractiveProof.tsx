"use client";

import { useState } from "react";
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
];

export function HireInteractiveProof() {
  const [activeTab, setActiveTab] = useState<"roi" | "agent" | "mcp">("roi");

  // ROI Calculator state
  const [gbPerMonth, setGbPerMonth] = useState(5000);
  const [endpoints, setEndpoints] = useState(2);
  const awsMonthly = Math.round(endpoints * 219 + gbPerMonth * 0.13);
  const selfHostedMonthly = gbPerMonth > 15000 ? 96 : gbPerMonth > 4000 ? 48 : 24;
  const monthlySavings = Math.max(0, awsMonthly - selfHostedMonthly);
  const annualSavings = monthlySavings * 12;
  const sprintEstimate = gbPerMonth > 15000 ? 3500 : 2200;
  const paybackDays = monthlySavings > 0 ? Math.max(1, Math.round((sprintEstimate / monthlySavings) * 30)) : 0;

  // Agent Simulator state
  const [agentMode, setAgentMode] = useState<"deterministic" | "raw">("deterministic");
  const [agentStepIdx, setAgentStepIdx] = useState(0);

  // Live MCP Tester state
  const [mcpOutput, setMcpOutput] = useState<string>("");
  const [mcpLoading, setMcpLoading] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState(false);

  // Instant Scope Form state
  const [track, setTrack] = useState("ai-mcp");
  const [timeline, setTimeline] = useState("Within 2 weeks");
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [details, setDetails] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [submitting, setSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState<{ ok: boolean; message: string } | null>(null);

  async function runMcpDemo(method: string, params: Record<string, unknown>) {
    setMcpLoading(true);
    try {
      const res = await fetch("/api/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
      });
      const json = await res.json();
      setMcpOutput(JSON.stringify(json, null, 2));
    } catch {
      setMcpOutput("Failed to reach /api/mcp");
    } finally {
      setMcpLoading(false);
    }
  }

  async function handleCopyMcp() {
    const ok = await copyTextReliably("claude mcp add --transport http mdht https://mdht.me/api/mcp");
    if (ok) {
      setCopiedCmd(true);
      setTimeout(() => setCopiedCmd(false), 1800);
    }
  }

  function prefillFromCalculator() {
    setTrack("sftp-aws-migration");
    setDetails(
      `We move roughly ${gbPerMonth.toLocaleString()} GB/month across ${endpoints} SFTP endpoint(s) (est. $${awsMonthly.toLocaleString()}/mo on AWS Transfer Family) and want to evaluate migrating to self-hosted SFTPGo.`
    );
    document.getElementById("scope")?.scrollIntoView({ behavior: "smooth" });
  }

  async function handleInquirySubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setSubmitResult(null);
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, contact, track, timeline, details, website }),
      });
      const data = (await res.json()) as { ok?: boolean; id?: string; error?: string };
      if (!res.ok || !data.ok) {
        setSubmitResult({ ok: false, message: data.error || "Could not submit inquiry." });
      } else {
        setSubmitResult({
          ok: true,
          message: `Received (${data.id}). I reply within 12 hours with concrete technical thoughts.`,
        });
        setName("");
        setContact("");
        setDetails("");
      }
    } catch {
      setSubmitResult({ ok: false, message: "Network error — please email mdht.muhd@gmail.com directly." });
    } finally {
      setSubmitting(false);
    }
  }

  const activeStep = AGENT_STEPS[agentStepIdx];
  const stepView = agentMode === "deterministic" ? activeStep.deterministic : activeStep.raw;

  return (
    <>
      {/* Interactive Proof Workbench */}
      <div style={{ marginBottom: 56 }}>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            marginBottom: 16,
          }}
        >
          <h2 className="section-title" style={{ margin: 0 }}>
            Interactive Proof — Try It Live
          </h2>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }} role="tablist" aria-label="Interactive proofs">
            {[
              { id: "roi" as const, label: "AWS → SFTPGo Savings" },
              { id: "agent" as const, label: "10-State Agent vs Raw LLM" },
              { id: "mcp" as const, label: "Live MCP Endpoint" },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={activeTab === t.id}
                onClick={() => setActiveTab(t.id)}
                className={`btn ${activeTab === t.id ? "primary" : "ghost"}`}
                style={{ padding: "6px 12px", fontSize: "0.82rem" }}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div
          style={{
            background: "var(--surface)",
            border: "1px solid var(--line-strong)",
            borderRadius: 14,
            padding: "24px 26px",
          }}
        >
          {activeTab === "roi" && (
            <div>
              <p style={{ margin: "0 0 20px", color: "var(--muted)", fontSize: "0.94rem" }}>
                Estimate how much replacing <strong>AWS Transfer Family</strong> with self-hosted{" "}
                <strong>SFTPGo + MinIO/S3</strong> saves annually (based on{" "}
                <a
                  href="https://github.com/standard-librarian/sftpgo-manager"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ textDecoration: "underline", color: "var(--ink)" }}
                >
                  sftpgo-manager
                </a>
                ).
              </p>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                  gap: 20,
                  marginBottom: 22,
                }}
              >
                <label style={{ display: "block" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.86rem", marginBottom: 6 }}>
                    <span style={{ color: "var(--muted)" }}>Monthly SFTP transfer</span>
                    <strong>{gbPerMonth.toLocaleString()} GB / mo</strong>
                  </div>
                  <input
                    type="range"
                    min={500}
                    max={50000}
                    step={500}
                    value={gbPerMonth}
                    onChange={(e) => setGbPerMonth(Number(e.target.value))}
                    style={{ width: "100%", accentColor: "#4ade80" }}
                  />
                </label>

                <label style={{ display: "block" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.86rem", marginBottom: 6 }}>
                    <span style={{ color: "var(--muted)" }}>AWS Transfer endpoints</span>
                    <strong>{endpoints} endpoint{endpoints > 1 ? "s" : ""}</strong>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={6}
                    step={1}
                    value={endpoints}
                    onChange={(e) => setEndpoints(Number(e.target.value))}
                    style={{ width: "100%", accentColor: "#4ade80" }}
                  />
                </label>
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))",
                  gap: 12,
                  marginBottom: 18,
                }}
              >
                <div style={{ background: "var(--surface-2)", border: "1px solid var(--line)", borderRadius: 10, padding: "14px 16px" }}>
                  <div style={{ fontSize: "0.78rem", color: "var(--muted)" }}>Est. AWS Transfer</div>
                  <div style={{ fontSize: "1.4rem", fontWeight: 700, color: "#f87171" }}>
                    ${awsMonthly.toLocaleString()}/mo
                  </div>
                </div>
                <div style={{ background: "var(--surface-2)", border: "1px solid var(--line)", borderRadius: 10, padding: "14px 16px" }}>
                  <div style={{ fontSize: "0.78rem", color: "var(--muted)" }}>Self-Hosted SFTPGo</div>
                  <div style={{ fontSize: "1.4rem", fontWeight: 700, color: "var(--ink)" }}>
                    ~${selfHostedMonthly}/mo
                  </div>
                </div>
                <div style={{ background: "rgba(34,197,94,0.08)", border: "1px solid rgba(74,222,128,0.35)", borderRadius: 10, padding: "14px 16px" }}>
                  <div style={{ fontSize: "0.78rem", color: "#86efac" }}>Annual Savings</div>
                  <div style={{ fontSize: "1.4rem", fontWeight: 700, color: "#4ade80" }}>
                    ${annualSavings.toLocaleString()}/yr
                  </div>
                </div>
                <div style={{ background: "var(--surface-2)", border: "1px solid var(--line)", borderRadius: 10, padding: "14px 16px" }}>
                  <div style={{ fontSize: "0.78rem", color: "var(--muted)" }}>Migration Payback</div>
                  <div style={{ fontSize: "1.4rem", fontWeight: 700, color: "var(--ink)" }}>
                    ~{paybackDays} days
                  </div>
                </div>
              </div>

              <button type="button" className="btn primary" onClick={prefillFromCalculator}>
                Scope this SFTPGo migration →
              </button>
            </div>
          )}

          {activeTab === "agent" && (
            <div>
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 10,
                  marginBottom: 16,
                }}
              >
                <p style={{ margin: 0, color: "var(--muted)", fontSize: "0.92rem" }}>
                  Step through how a production Go state machine prevents silent LLM hallucinations.
                </p>
                <div style={{ display: "flex", gap: 6 }}>
                  <button
                    type="button"
                    className={`btn ${agentMode === "deterministic" ? "primary" : "ghost"}`}
                    style={{ padding: "5px 11px", fontSize: "0.8rem" }}
                    onClick={() => setAgentMode("deterministic")}
                  >
                    Deterministic Go + MCP
                  </button>
                  <button
                    type="button"
                    className={`btn ${agentMode === "raw" ? "primary" : "ghost"}`}
                    style={{ padding: "5px 11px", fontSize: "0.8rem" }}
                    onClick={() => setAgentMode("raw")}
                  >
                    Raw Prompt Loop
                  </button>
                </div>
              </div>

              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
                {AGENT_STEPS.map((s, idx) => (
                  <button
                    key={s.step}
                    type="button"
                    onClick={() => setAgentStepIdx(idx)}
                    style={{
                      padding: "6px 12px",
                      borderRadius: 8,
                      border: `1px solid ${idx === agentStepIdx ? "var(--ink)" : "var(--line-strong)"}`,
                      background: idx === agentStepIdx ? "rgba(255,255,255,0.08)" : "transparent",
                      color: idx === agentStepIdx ? "var(--ink)" : "var(--muted)",
                      fontSize: "0.82rem",
                      cursor: "pointer",
                      fontFamily: "inherit",
                    }}
                  >
                    {s.step}
                  </button>
                ))}
              </div>

              <div
                style={{
                  background: "var(--surface-2)",
                  border: `1px solid ${
                    stepView.status === "ok"
                      ? "rgba(74,222,128,0.35)"
                      : stepView.status === "warn"
                        ? "rgba(250,204,21,0.35)"
                        : "rgba(248,113,113,0.4)"
                  }`,
                  borderRadius: 10,
                  padding: "16px 18px",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 10, flexWrap: "wrap" }}>
                  <span style={{ fontSize: "0.84rem", color: "var(--muted)" }}>{activeStep.input}</span>
                  <span
                    className="tag"
                    style={{
                      color:
                        stepView.status === "ok"
                          ? "#4ade80"
                          : stepView.status === "warn"
                            ? "#fde047"
                            : "#f87171",
                    }}
                  >
                    {stepView.badge}
                  </span>
                </div>
                <pre
                  style={{
                    margin: "0 0 10px",
                    padding: "12px 14px",
                    borderRadius: 8,
                    background: "#050507",
                    border: "1px solid var(--line)",
                    overflowX: "auto",
                    fontSize: "0.82rem",
                    lineHeight: 1.5,
                    color: "#e5e5e5",
                  }}
                >
                  <code>{stepView.output}</code>
                </pre>
                <div style={{ fontSize: "0.88rem", color: "var(--muted)" }}>{stepView.note}</div>
              </div>
            </div>
          )}

          {activeTab === "mcp" && (
            <div>
              <p style={{ margin: "0 0 14px", color: "var(--muted)", fontSize: "0.94rem" }}>
                This site itself runs a live Streamable HTTP <strong>MCP server</strong> at{" "}
                <code style={{ color: "var(--ink)" }}>https://mdht.me/api/mcp</code>. Connect it directly in Claude Code or Cursor, or fire a real JSON-RPC 2.0 call below:
              </p>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 10,
                  flexWrap: "wrap",
                  background: "#050507",
                  border: "1px solid var(--line-strong)",
                  borderRadius: 10,
                  padding: "10px 14px",
                  marginBottom: 14,
                  fontFamily: "monospace",
                  fontSize: "0.82rem",
                }}
              >
                <code>claude mcp add --transport http mdht https://mdht.me/api/mcp</code>
                <button
                  type="button"
                  className="btn ghost"
                  style={{ padding: "4px 10px", fontSize: "0.78rem" }}
                  onClick={handleCopyMcp}
                >
                  {copiedCmd ? "Copied ✓" : "Copy"}
                </button>
              </div>

              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
                <button
                  type="button"
                  className="btn ghost"
                  style={{ padding: "6px 12px", fontSize: "0.82rem" }}
                  disabled={mcpLoading}
                  onClick={() => runMcpDemo("tools/list", {})}
                >
                  POST tools/list
                </button>
                <button
                  type="button"
                  className="btn ghost"
                  style={{ padding: "6px 12px", fontSize: "0.82rem" }}
                  disabled={mcpLoading}
                  onClick={() => runMcpDemo("tools/call", { name: "get_oss_projects", arguments: {} })}
                >
                  Call get_oss_projects
                </button>
                <button
                  type="button"
                  className="btn ghost"
                  style={{ padding: "6px 12px", fontSize: "0.82rem" }}
                  disabled={mcpLoading}
                  onClick={() =>
                    runMcpDemo("tools/call", {
                      name: "estimate_consulting_sprint",
                      arguments: { track: "sftp-aws-migration", monthly_transfer_gb: 8000, endpoints: 2 },
                    })
                  }
                >
                  Call estimate_consulting_sprint
                </button>
              </div>

              {mcpOutput ? (
                <pre
                  style={{
                    margin: 0,
                    maxHeight: 280,
                    overflow: "auto",
                    padding: "12px 14px",
                    borderRadius: 10,
                    background: "#050507",
                    border: "1px solid var(--line)",
                    fontSize: "0.78rem",
                    lineHeight: 1.5,
                    color: "#d4d4d4",
                  }}
                >
                  <code>{mcpOutput}</code>
                </pre>
              ) : (
                <div style={{ fontSize: "0.84rem", color: "var(--muted)" }}>
                  Click any button above to run a live JSON-RPC 2.0 request against <code>/api/mcp</code>.
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Instant Scope Brief Form */}
      <div
        id="scope"
        style={{
          background: "var(--surface)",
          border: "1px solid var(--line-strong)",
          borderRadius: 14,
          padding: "26px 28px",
          marginBottom: 48,
        }}
      >
        <h2 style={{ margin: "0 0 6px", fontSize: "1.28rem" }}>
          Send a 20-Second Project Brief
        </h2>
        <p style={{ margin: "0 0 20px", color: "var(--muted)", fontSize: "0.92rem" }}>
          Skip back-and-forth scheduling. Drop your stack or bottleneck — I reply within 12 hours with concrete technical thoughts and a fixed quote.
        </p>

        <form onSubmit={handleInquirySubmit} style={{ display: "grid", gap: 14 }}>
          {/* Honeypot */}
          <input
            type="text"
            name="website"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            style={{ position: "absolute", left: "-9999px", width: 1, height: 1 }}
          />

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
            <label style={{ display: "grid", gap: 6, fontSize: "0.84rem", color: "var(--muted)", minWidth: 0 }}>
              Track
              <select
                value={track}
                onChange={(e) => setTrack(e.target.value)}
                style={{
                  width: "100%",
                  maxWidth: "100%",
                  minWidth: 0,
                  background: "var(--surface-2)",
                  color: "var(--ink)",
                  border: "1px solid var(--line-strong)",
                  borderRadius: 8,
                  padding: "10px 12px",
                  fontFamily: "inherit",
                  fontSize: "0.9rem",
                }}
              >
                <option value="ai-mcp">Production AI Agents &amp; Custom MCP ($2k–$5k)</option>
                <option value="go-backend">Go Microservices, Payments &amp; APIs ($3.5k–$6k/mo)</option>
                <option value="sftp-aws-migration">AWS → Self-Hosted SFTPGo / Keycloak ($1.5k–$4k)</option>
                <option value="audit">3-Day Architecture Audit &amp; Spike ($750–$1.2k)</option>
                <option value="full-squad">Full-Squad Product Build (Mobile + Web + Backend)</option>
              </select>
            </label>

            <label style={{ display: "grid", gap: 6, fontSize: "0.84rem", color: "var(--muted)", minWidth: 0 }}>
              Timeline
              <select
                value={timeline}
                onChange={(e) => setTimeline(e.target.value)}
                style={{
                  width: "100%",
                  maxWidth: "100%",
                  minWidth: 0,
                  background: "var(--surface-2)",
                  color: "var(--ink)",
                  border: "1px solid var(--line-strong)",
                  borderRadius: 8,
                  padding: "10px 12px",
                  fontFamily: "inherit",
                  fontSize: "0.9rem",
                }}
              >
                <option value="ASAP (this week)">ASAP (this week)</option>
                <option value="Within 2 weeks">Within 2 weeks</option>
                <option value="This month">This month</option>
                <option value="Exploring / Flexible">Exploring / Flexible</option>
              </select>
            </label>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
            <label style={{ display: "grid", gap: 6, fontSize: "0.84rem", color: "var(--muted)" }}>
              Your name / company *
              <input
                required
                type="text"
                placeholder="Jane @ Acme"
                value={name}
                onChange={(e) => setName(e.target.value)}
                style={{
                  background: "var(--surface-2)",
                  color: "var(--ink)",
                  border: "1px solid var(--line-strong)",
                  borderRadius: 8,
                  padding: "10px 12px",
                  fontFamily: "inherit",
                  fontSize: "0.9rem",
                }}
              />
            </label>

            <label style={{ display: "grid", gap: 6, fontSize: "0.84rem", color: "var(--muted)" }}>
              Email or WhatsApp *
              <input
                required
                type="text"
                placeholder="you@company.com or +971..."
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                style={{
                  background: "var(--surface-2)",
                  color: "var(--ink)",
                  border: "1px solid var(--line-strong)",
                  borderRadius: 8,
                  padding: "10px 12px",
                  fontFamily: "inherit",
                  fontSize: "0.9rem",
                }}
              />
            </label>
          </div>

          <label style={{ display: "grid", gap: 6, fontSize: "0.84rem", color: "var(--muted)" }}>
            What are you building or fixing? *
            <textarea
              required
              minLength={10}
              rows={3}
              placeholder="Share your stack, repo/spec link, or bottleneck..."
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              style={{
                background: "var(--surface-2)",
                color: "var(--ink)",
                border: "1px solid var(--line-strong)",
                borderRadius: 8,
                padding: "10px 12px",
                fontFamily: "inherit",
                fontSize: "0.9rem",
                resize: "vertical",
              }}
            />
          </label>

          <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
            <button type="submit" className="btn primary" disabled={submitting}>
              {submitting ? "Sending…" : "Send Project Brief"}
            </button>
            <a
              className="btn ghost"
              href="https://wa.me/201032123841?text=Hi%20Medhat%2C%20I%27d%20like%20to%20discuss%20a%20project."
              target="_blank"
              rel="noopener noreferrer"
            >
              Or WhatsApp Directly
            </a>
          </div>

          {submitResult && (
            <div
              role="status"
              style={{
                padding: "10px 14px",
                borderRadius: 8,
                fontSize: "0.88rem",
                background: submitResult.ok ? "rgba(34,197,94,0.1)" : "rgba(248,113,113,0.1)",
                border: `1px solid ${submitResult.ok ? "rgba(74,222,128,0.4)" : "rgba(248,113,113,0.4)"}`,
                color: submitResult.ok ? "#86efac" : "#fca5a5",
              }}
            >
              {submitResult.message}
            </div>
          )}
        </form>
      </div>
    </>
  );
}
