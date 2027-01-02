<script lang="ts">
  interface CapItem {
    id: string;
    label: string;
    color: string;
    days: number;
    cost: number;
  }

  const CAPS: CapItem[] = [
    { id: "mcp", label: "Custom OAuth MCP Server", color: "#60a5fa", days: 7, cost: 2400 },
    { id: "agent", label: "Deterministic AI Agent", color: "#4ade80", days: 10, cost: 3400 },
    { id: "go", label: "Go Microservice / API", color: "#fbbf24", days: 10, cost: 3500 },
    { id: "sftp", label: "SFTPGo AWS Replacement", color: "#38bdf8", days: 5, cost: 1800 },
    { id: "sso", label: "Keycloak SSO & RBAC", color: "#c084fc", days: 6, cost: 2200 },
    { id: "audit", label: "3-Day Architecture Audit", color: "#f87171", days: 3, cost: 950 },
  ];

  let selected = $state<string[]>(["mcp", "go"]);
  let endpoints = $state(3);
  let transferTb = $state(5);

  function toggleCap(id: string) {
    if (selected.includes(id)) {
      if (selected.length > 1) selected = selected.filter((x) => x !== id);
    } else {
      selected = [...selected, id];
    }
  }

  const chosen = $derived(CAPS.filter((c) => selected.includes(c.id)));
  const totalDays = $derived(chosen.reduce((a, c) => a + c.days, 0));
  const totalLow = $derived(chosen.reduce((a, c) => a + c.cost, 0));
  const totalHigh = $derived(Math.round(totalLow * 1.25));

  const mailHref = $derived(
    `mailto:mdht.muhd@gmail.com?subject=${encodeURIComponent(
      `Sprint Inquiry: ${chosen.map((c) => c.label).join(" + ")}`
    )}&body=${encodeURIComponent(
      `Hi Medhat,\n\nI'd like to scope:\n- ${chosen.map((c) => c.label).join("\n- ")}\n\nRough timeline: ~${totalDays} days (est. $${totalLow.toLocaleString()}–$${totalHigh.toLocaleString()}).\n\nContext:`
    )}`
  );

  // Real AWS Transfer Family pricing: $0.30/hr/endpoint (~$219/mo) + $0.04/GB transfer
  const awsMonthly = $derived(Math.round(endpoints * 219 + transferTb * 1024 * 0.04));
  const sftpMonthly = $derived(Math.round(14 + endpoints * 8 + transferTb * 2.5));
  const savedMonthly = $derived(Math.max(0, awsMonthly - sftpMonthly));
  const savedYearly = $derived(savedMonthly * 12);
  const sftpPct = $derived(Math.max(4, Math.round((sftpMonthly / Math.max(1, awsMonthly)) * 100)));
</script>

<div class="hsc-grid">
  <section class="hsc-card" aria-label="Interactive sprint scope builder">
    <div class="hsc-kicker" style="color: #4ade80;">INTERACTIVE SCOPE BUILDER</div>
    <h3 class="hsc-title">Assemble a Fixed-Scope Sprint</h3>
    <p class="hsc-sub">Toggle deliverables to estimate timeline and pre-fill your brief.</p>

    <div class="hsc-pills">
      {#each CAPS as cap (cap.id)}
        {@const on = selected.includes(cap.id)}
        <button
          type="button"
          class={`hsc-pill ${on ? "on" : ""}`}
          style={on ? `border-color: ${cap.color}; color: ${cap.color}; background: ${cap.color}14;` : undefined}
          onclick={() => toggleCap(cap.id)}
        >
          <span>{on ? "✓" : "+"}</span> {cap.label}
        </button>
      {/each}
    </div>

    <div class="hsc-readout">
      <div>
        <span class="hsc-lbl">ESTIMATED RANGE</span>
        <strong style="color: #4ade80;">${totalLow.toLocaleString()} – ${totalHigh.toLocaleString()}</strong>
      </div>
      <div>
        <span class="hsc-lbl">DELIVERY</span>
        <strong style="color: #60a5fa;">~{totalDays} working days</strong>
      </div>
    </div>

    <a class="btn primary" href={mailHref} style="width: 100%; justify-content: center;">
      Send Scoped Brief ({chosen.length} selected) →
    </a>
  </section>

  <section class="hsc-card" aria-label="AWS Transfer Family vs SFTPGo savings calculator">
    <div class="hsc-kicker" style="color: #fbbf24;">CLOUD COST PROOF · SFTPGO-MANAGER</div>
    <h3 class="hsc-title">AWS Transfer vs Self-Hosted Go</h3>
    <p class="hsc-sub">$0.30/hr per endpoint + $0.04/GB vs single Go binary on object storage.</p>

    <div class="hsc-sliders">
      <label>
        SFTP endpoints: <b style="color: #60a5fa;">{endpoints}</b>
        <input type="range" min="1" max="12" bind:value={endpoints} />
      </label>
      <label>
        Monthly transfer: <b style="color: #fbbf24;">{transferTb} TB/mo</b>
        <input type="range" min="1" max="30" bind:value={transferTb} />
      </label>
    </div>

    <div class="hsc-bars">
      <div class="hsc-bar-row">
        <div class="hsc-bar-meta">
          <span>AWS Transfer Family</span>
          <strong style="color: #f87171;">${awsMonthly.toLocaleString()}/mo</strong>
        </div>
        <div class="hsc-track"><div class="hsc-fill" style="width: 100%; background: #f87171;"></div></div>
      </div>

      <div class="hsc-bar-row">
        <div class="hsc-bar-meta">
          <span>Self-hosted sftpgo-manager</span>
          <strong style="color: #4ade80;">${sftpMonthly.toLocaleString()}/mo</strong>
        </div>
        <div class="hsc-track"><div class="hsc-fill" style={`width: ${sftpPct}%; background: #4ade80;`}></div></div>
      </div>
    </div>

    <div class="hsc-readout">
      <div>
        <span class="hsc-lbl">MONTHLY SAVED</span>
        <strong style="color: #4ade80;">${savedMonthly.toLocaleString()}/mo</strong>
      </div>
      <div>
        <span class="hsc-lbl">ANNUAL SAVED</span>
        <strong style="color: #4ade80;">${savedYearly.toLocaleString()}/yr</strong>
      </div>
    </div>
  </section>
</div>

<style>
  .hsc-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 18px;
    margin: 28px 0 48px;
  }
  .hsc-card {
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: 14px;
    padding: 20px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .hsc-kicker {
    font-family: var(--font-mono);
    font-size: 0.68rem;
    letter-spacing: 0.12em;
    font-weight: 600;
  }
  .hsc-title {
    margin: 0;
    font-size: 1.08rem;
    font-weight: 600;
    color: var(--ink);
  }
  .hsc-sub {
    margin: 0;
    font-size: 0.84rem;
    color: var(--muted);
    line-height: 1.5;
  }
  .hsc-pills {
    display: flex;
    flex-wrap: wrap;
    gap: 7px;
  }
  .hsc-pill {
    appearance: none;
    background: #050507;
    border: 1px solid var(--line-strong);
    border-radius: 8px;
    padding: 6px 10px;
    color: var(--muted);
    font-family: var(--font-mono);
    font-size: 0.72rem;
    cursor: pointer;
    transition: border-color 0.14s ease, color 0.14s ease, background 0.14s ease;
  }
  .hsc-pill:hover {
    color: var(--ink);
    border-color: rgba(255, 255, 255, 0.3);
  }
  .hsc-readout {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    padding: 12px 14px;
    background: #050507;
    border: 1px solid var(--line);
    border-radius: 10px;
    font-family: var(--font-mono);
    font-variant-numeric: tabular-nums;
    margin-top: auto;
  }
  .hsc-readout > div {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .hsc-lbl {
    font-size: 0.64rem;
    letter-spacing: 0.1em;
    color: var(--muted);
  }
  .hsc-readout strong {
    font-size: 0.96rem;
    font-weight: 700;
  }
  .hsc-sliders {
    display: grid;
    gap: 10px;
  }
  .hsc-sliders label {
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-family: var(--font-mono);
    font-size: 0.74rem;
    color: var(--muted);
  }
  .hsc-sliders input[type="range"] {
    width: 100%;
    accent-color: #4ade80;
  }
  .hsc-bars {
    display: grid;
    gap: 10px;
  }
  .hsc-bar-meta {
    display: flex;
    justify-content: space-between;
    font-family: var(--font-mono);
    font-size: 0.74rem;
    color: var(--muted);
    margin-bottom: 4px;
  }
  .hsc-track {
    height: 7px;
    border-radius: 99px;
    background: rgba(255, 255, 255, 0.08);
    overflow: hidden;
  }
  .hsc-fill {
    height: 100%;
    border-radius: 99px;
    transition: width 0.2s ease;
  }
  @media (max-width: 780px) {
    .hsc-grid {
      grid-template-columns: 1fr;
    }
  }
</style>
