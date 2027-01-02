<script lang="ts">
  import { playTone } from "@/src/lib/sound";

  interface Offer {
    num: string;
    name: string;
    price: string;
    minUsd: number;
    maxUsd: number;
    summary: string;
    deliverables: string[];
    shipped: string;
  }

  let { offers = [] }: { offers: Offer[] } = $props();

  let selected = $state<number[]>([0]);
  let gbPerMonth = $state(5000);

  // Interactive AWS Transfer Family vs Self-Hosted SFTPGo Calculator
  const awsMonthly = $derived(Math.round(219 + gbPerMonth * 0.30));
  const sftpMonthly = $derived(Math.round(25 + Math.ceil(gbPerMonth / 5000) * 20));
  const annualSavings = $derived((awsMonthly - sftpMonthly) * 12);
  const ratio = $derived(Math.max(1, Math.round(awsMonthly / Math.max(1, sftpMonthly))));

  function toggleOffer(idx: number) {
    if (selected.includes(idx)) {
      if (selected.length > 1) selected = selected.filter((x) => x !== idx);
    } else {
      selected = [...selected, idx].sort();
    }
    playTone(320 + idx * 55, 0.14, "triangle", 0.035);
  }

  const chosenOffers = $derived(selected.map((i) => offers[i]).filter(Boolean));
  const briefTitle = $derived(chosenOffers.map((o) => o.name).join(" + "));
  const mailHref = $derived(
    `mailto:mdht.muhd@gmail.com?subject=${encodeURIComponent(`Project Inquiry: ${briefTitle}`)}&body=${encodeURIComponent(`Hi Medhat,\n\nInterested in:\n- ${chosenOffers.map((o) => `${o.name} (${o.price})`).join("\n- ")}\n\nProject context:`)}`
  );
  const waHref = $derived(
    `https://wa.me/201032123841?text=${encodeURIComponent(`Hi Medhat, I'd like to discuss: ${briefTitle}`)}`
  );
</script>

<div class="hi-wrap">
  <header class="hi-top">
    <div>
      <div class="hi-tags">
        <span class="hi-live">● AVAILABLE FOR SPRINTS &amp; CONTRACTS</span>
        <span>CAIRO GMT+2 · EU / GCC / US EAST OVERLAP</span>
      </div>
      <div class="k-ar hi-ar" lang="ar"><bdi dir="rtl">الاسْتِشَارَةُ الهَنْدَسِيَّة — بِنَاءُ الأَنْظِمَةِ</bdi></div>
      <h1 class="k-disp hi-h1">PRODUCTION GO, AI &amp; MCP.</h1>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <a class="k-btn solid" href={mailHref}>Email Brief ↗</a>
      <a class="k-btn" href={waHref} target="_blank" rel="noopener noreferrer">WhatsApp ↗</a>
      <a class="k-btn" href="/resume">Resume ↗</a>
    </div>
  </header>

  <!-- Interactive Sprint Builder + Live Cloud Cost Calculator -->
  <section class="builder-grid">
    <div class="press-card">
      <div class="pc-kicker">1. SELECT WHAT YOU NEED BUILT (CLICK TO TOGGLE)</div>
      <div class="pick-list">
        {#each offers as o, i}
          {@const on = selected.includes(i)}
          <button type="button" class={`pick-btn ${on ? "on" : ""}`} onclick={() => toggleOffer(i)}>
            <div class="pk-head">
              <span>{on ? "☑" : "☐"} {o.num} · {o.name}</span>
              <span class="pk-price">{o.price.split("·")[0]}</span>
            </div>
            <div class="pk-sub">{o.shipped}</div>
          </button>
        {/each}
      </div>
      <div class="dispatch">
        <div class="pc-kicker">SELECTED BRIEF</div>
        <div class="k-serif" style="font-size:21px;font-weight:600;margin:6px 0 12px">{briefTitle}</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <a class="k-btn solid" href={mailHref} style="flex:1">Send Scoped Email ↗</a>
          <a class="k-btn" href={waHref} target="_blank" rel="noopener noreferrer">WhatsApp Direct ↗</a>
        </div>
      </div>
    </div>

    <!-- Live Interactive AWS Transfer vs Self-Hosted SFTPGo Cost Savings Simulator -->
    <div class="press-card dark">
      <div class="pc-kicker" style="color:#f3d634">2. LIVE CLOUD SAVINGS · AWS TRANSFER VS SFTPGO</div>
      <div class="k-serif" style="font-size:22px;color:#faf4df;margin-top:6px;line-height:1.35">
        Drag monthly transfer volume to compare AWS Transfer Family ($0.30/GB) against self-hosted <code style="color:#f3d634">sftpgo-manager</code>:
      </div>

      <div class="gb-row">
        <span>MONTHLY TRANSFER</span>
        <strong style="color:#f3d634">{gbPerMonth.toLocaleString()} GB / mo</strong>
      </div>
      <input type="range" min="500" max="25000" step="500" bind:value={gbPerMonth} />

      <div class="bars">
        <div class="b-item">
          <div class="b-top"><span>AWS TRANSFER FAMILY</span><strong style="color:#ff7a70">${awsMonthly.toLocaleString()}/mo</strong></div>
          <div class="b-track"><div class="b-fill red" style="width:100%"></div></div>
        </div>
        <div class="b-item">
          <div class="b-top"><span>SFTPGO SELF-HOSTED</span><strong style="color:#5effa9">${sftpMonthly}/mo ({ratio}× cheaper)</strong></div>
          <div class="b-track"><div class="b-fill green" style={`width:${Math.max(3, Math.round((sftpMonthly / awsMonthly) * 100))}%`}></div></div>
        </div>
      </div>

      <div class="sav-callout">
        <span>ESTIMATED ANNUAL SAVINGS</span>
        <strong>${annualSavings.toLocaleString()} / YEAR</strong>
      </div>
    </div>
  </section>

  <!-- Crisp Tabular Engineering Rate-Card Manifest -->
  <section class="manifest">
    <div class="mf-head">
      <span>ENGAGEMENT RATE-CARD · FIXED-SCOPE SPRINTS &amp; RETAINERS</span>
      <span>EX-4SALE · EX-OPREAM</span>
    </div>
    {#each offers as o}
      <div class="mf-row">
        <span class="mf-num">{o.num}</span>
        <div>
          <div class="mf-name">{o.name}</div>
          <p class="mf-sum">{o.summary}</p>
        </div>
        <ul class="mf-ul">
          {#each o.deliverables as d}<li>{d}</li>{/each}
        </ul>
        <div class="mf-price">{o.price}</div>
      </div>
    {/each}
  </section>

  <!-- Cairo Product Delivery Squad -->
  <section class="squad">
    <div>
      <div class="pc-kicker">FULL PRODUCT SQUAD (OPTIONAL)</div>
      <h2 class="k-serif" style="font-size:28px;font-weight:600;margin:4px 0 8px">Need Native iOS, Android, Web &amp; Backend Together?</h2>
      <p class="k-serif" style="font-size:19.5px;line-height:1.45;max-width:74ch">
        For GCC &amp; global startups launching marketplaces, fintech, or booking MVPs, I collaborate with a senior Cairo squad covering Swift 6, Kotlin/Compose, Next.js, Go/Temporal/Spring Boot, and Mada / Apple Pay / KNet compliance.
      </p>
    </div>
    <a class="k-btn solid" href="mailto:mdht.muhd@gmail.com?subject=Full-Squad%20Product%20Build">Request Squad Deck ↗</a>
  </section>
</div>

<style>
  .hi-wrap { max-width: 1320px; margin: 0 auto; padding: 24px 28px 24px; display: flex; flex-direction: column; gap: 24px; }
  .hi-top {
    border-top: 5px solid var(--ink); border-bottom: 3px solid var(--ink);
    padding: 16px 0; display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; flex-wrap: wrap;
  }
  .hi-tags { display: flex; gap: 12px; flex-wrap: wrap; font-size: 10px; font-weight: 700; letter-spacing: 0.14em; }
  .hi-live { background: #0e0e10; color: #5effa9; padding: 3px 8px; }
  .hi-ar { font-size: clamp(24px, 3.2vw, 40px); color: #c92418; font-weight: 700; margin-top: 10px; }
  .hi-h1 { font-size: clamp(32px, 5vw, 68px); margin-top: 2px; }

  .builder-grid { display: grid; grid-template-columns: 1.05fr 0.95fr; gap: 22px; align-items: stretch; }
  .press-card {
    border: 3px solid var(--ink); background: var(--surface); color: var(--ink);
    box-shadow: 8px 8px 0 var(--ink); padding: 22px;
    display: flex; flex-direction: column; justify-content: space-between; gap: 16px;
  }
  .press-card.dark { background: #0e0e10; color: #f6f0e4; }
  .pc-kicker { font-size: 10px; font-weight: 700; letter-spacing: 0.16em; text-transform: uppercase; }

  .pick-list { display: flex; flex-direction: column; gap: 8px; }
  .pick-btn {
    text-align: left; background: #f3d634; border: 2px solid #0e0e10; color: #0e0e10;
    padding: 12px 14px; font: inherit; cursor: pointer; transition: all .15s;
  }
  .pick-btn.on, .pick-btn:hover { background: #0e0e10; color: #f3d634; }
  .pk-head { display: flex; justify-content: space-between; gap: 10px; font-size: 11px; font-weight: 700; }
  .pk-price { white-space: nowrap; }
  .pk-sub { font-size: 10px; opacity: 0.82; margin-top: 4px; }
  .dispatch { border-top: 2px dashed #0e0e10; padding-top: 14px; }

  .gb-row { display: flex; justify-content: space-between; font-size: 11px; font-weight: 700; margin-top: 10px; }
  .press-card input[type="range"] { width: 100%; accent-color: #f3d634; cursor: pointer; margin: 4px 0 10px; }
  .bars { display: flex; flex-direction: column; gap: 12px; }
  .b-top { display: flex; justify-content: space-between; font-size: 10.5px; font-weight: 700; margin-bottom: 5px; }
  .b-track { height: 16px; background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.25); }
  .b-fill { height: 100%; transition: width .25s ease; }
  .b-fill.red { background: #e0463b; }
  .b-fill.green { background: #5effa9; }
  .sav-callout {
    border: 2px solid #5effa9; padding: 14px 16px; display: flex; justify-content: space-between; align-items: baseline; gap: 12px; flex-wrap: wrap;
    font-size: 10.5px; font-weight: 700; color: #5effa9;
  }
  .sav-callout strong { font-family: 'Inter', sans-serif; font-size: 26px; font-weight: 900; }

  .manifest { border: 3px solid #0e0e10; background: #0e0e10; color: #f6f0e4; }
  .mf-head { padding: 12px 20px; border-bottom: 2px solid #f3d634; color: #f3d634; font-size: 10px; font-weight: 700; letter-spacing: 0.16em; display: flex; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
  .mf-row { display: grid; grid-template-columns: 42px 1.15fr 1.2fr auto; gap: 18px; align-items: start; padding: 18px 20px; border-bottom: 1px solid rgba(255,255,255,0.14); }
  .mf-row:last-child { border-bottom: none; }
  .mf-num { color: #f3d634; font-weight: 700; }
  .mf-name { font-family: 'Cormorant Garamond', Georgia, serif; font-size: 25px; font-weight: 600; line-height: 1.12; }
  .mf-sum { font-size: 11.5px; color: #c8c2b4; line-height: 1.5; margin: 6px 0 0; }
  .mf-ul { margin: 0; padding-left: 16px; font-size: 11px; color: #dcd6c8; line-height: 1.55; }
  .mf-price { font-size: 10.5px; font-weight: 700; color: #5effa9; max-width: 180px; text-align: right; }

  .squad {
    border: 3px solid #0e0e10; background: #faf4df; padding: 22px 24px;
    display: flex; justify-content: space-between; align-items: center; gap: 20px; flex-wrap: wrap;
  }

  @media (max-width: 960px) {
    .hi-wrap { padding: 16px 14px 16px; }
    .builder-grid { grid-template-columns: 1fr; }
    .press-card { box-shadow: 5px 5px 0 var(--ink); padding: 16px; }
    .pk-head { flex-direction: column; gap: 3px; }
    .mf-row { grid-template-columns: 1fr; gap: 8px; }
    .mf-price { text-align: left; max-width: none; }
  }
</style>
