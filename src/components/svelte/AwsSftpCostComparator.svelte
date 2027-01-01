<script lang="ts">
  interface Scenario {
    id: string;
    label: string;
    endpoints: number;
    transferTb: number;
    awsMonthly: number;
    sftpgoMonthly: number;
  }

  // Real AWS Transfer Family pricing: $0.30/hr/protocol (~$219/mo/endpoint) + $0.04/GB transfer
  // vs self-hosted sftpgo-manager on EC2/Hetzner + S3/MinIO
  const SCENARIOS: Scenario[] = [
    {
      id: "1x",
      label: "1 Endpoint · 1 TB/mo",
      endpoints: 1,
      transferTb: 1,
      awsMonthly: 259,
      sftpgoMonthly: 18,
    },
    {
      id: "3x",
      label: "3 Endpoints · 5 TB/mo",
      endpoints: 3,
      transferTb: 5,
      awsMonthly: 857,
      sftpgoMonthly: 42,
    },
    {
      id: "10x",
      label: "10 Endpoints · 20 TB/mo",
      endpoints: 10,
      transferTb: 20,
      awsMonthly: 2990,
      sftpgoMonthly: 115,
    },
  ];

  let selectedId = $state("3x");

  const active = $derived(SCENARIOS.find((s) => s.id === selectedId) ?? SCENARIOS[1]);
  const sftpPct = $derived(Math.max(4, Math.round((active.sftpgoMonthly / active.awsMonthly) * 100)));
  const savedMonthly = $derived(active.awsMonthly - active.sftpgoMonthly);
  const savedYearly = $derived(savedMonthly * 12);
  const reductionPct = $derived(Math.round((savedMonthly / active.awsMonthly) * 100));
</script>

<div class="cost-cmp spotlight-card">
  <div class="cc-head">
    <div>
      <span class="cc-eyebrow">02A // INFRASTRUCTURE COST PROOF</span>
      <h3 class="cc-title">AWS Transfer Family vs Self-Hosted sftpgo-manager</h3>
    </div>
    <a
      href="https://github.com/standard-librarian/sftpgo-manager"
      target="_blank"
      rel="noopener noreferrer"
      class="cc-repo-link"
    >
      sftpgo-manager ↗
    </a>
  </div>

  <div class="cc-scales" role="tablist" aria-label="Deployment scale">
    {#each SCENARIOS as sc (sc.id)}
      <button
        type="button"
        role="tab"
        aria-selected={selectedId === sc.id}
        class={`cc-scale-btn ${selectedId === sc.id ? "is-on" : ""}`}
        onclick={() => { selectedId = sc.id; }}
      >
        {sc.label}
      </button>
    {/each}
  </div>

  <div class="cc-bars">
    <div class="cc-row">
      <div class="cc-row-meta">
        <span>AWS Transfer Family</span>
        <strong class="cc-aws-num">${active.awsMonthly.toLocaleString()}/mo</strong>
      </div>
      <div class="cc-track">
        <div class="cc-fill cc-fill-aws" style="width: 100%"></div>
      </div>
      <span class="cc-note">$0.30/hr per endpoint + $0.04/GB transfer fees</span>
    </div>

    <div class="cc-row">
      <div class="cc-row-meta">
        <span>Self-hosted sftpgo-manager (Go)</span>
        <strong class="cc-sftp-num">${active.sftpgoMonthly.toLocaleString()}/mo</strong>
      </div>
      <div class="cc-track">
        <div class="cc-fill cc-fill-sftp" style={`width: ${sftpPct}%`}></div>
      </div>
      <span class="cc-note">Single Go binary + object storage · multi-tenant keys &amp; quotas</span>
    </div>
  </div>

  <div class="cc-summary">
    <div>
      <span class="cc-sum-label">Cost reduction</span>
      <strong class="cc-sum-val">−{reductionPct}%</strong>
    </div>
    <div>
      <span class="cc-sum-label">Monthly saved</span>
      <strong class="cc-sum-val">${savedMonthly.toLocaleString()}</strong>
    </div>
    <div>
      <span class="cc-sum-label">Annual saved</span>
      <strong class="cc-sum-val cc-sum-good">${savedYearly.toLocaleString()}/yr</strong>
    </div>
  </div>
</div>
