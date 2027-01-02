<script lang="ts">
  let sampleText = $state(
    'SELECT date, calories, protein_g FROM daily_food WHERE date >= "2027-01-01" ORDER BY date DESC;'
  );
  let turns = $state(12);

  interface TokenChip {
    text: string;
    color: string;
  }

  const PALETTE = ["#4ade80", "#60a5fa", "#fbbf24", "#c084fc", "#38bdf8", "#f87171"];

  const tokens = $derived.by<TokenChip[]>(() => {
    const raw = sampleText.match(/[A-Za-z_][A-Za-z0-9_]*|\d+(?:\.\d+)?|[^\sA-Za-z0-9_]+|\s+/g) ?? [];
    const out: TokenChip[] = [];
    let ci = 0;
    for (const part of raw) {
      if (/^\s+$/.test(part)) continue;
      if (part.length > 7 && /^[A-Za-z_]+$/.test(part)) {
        const mid = Math.ceil(part.length / 2);
        out.push({ text: part.slice(0, mid), color: PALETTE[ci++ % PALETTE.length] });
        out.push({ text: part.slice(mid), color: PALETTE[ci++ % PALETTE.length] });
      } else {
        out.push({ text: part, color: PALETTE[ci++ % PALETTE.length] });
      }
    }
    return out;
  });

  // Quadratic warm-thread accumulation: each turn re-sends prior prompt + reply
  const perTurnTokens = $derived(Math.max(12, tokens.length * 14));
  const cumulativeTokens = $derived(Math.round((turns * (turns + 1) * perTurnTokens) / 2));
  const contextPct = $derived(Math.min(100, Math.round((cumulativeTokens / 128000) * 100)));
</script>

<section class="ti-shell" aria-label="Interactive LLM Token and Context Inspector">
  <div class="ti-head">
    <div>
      <span class="ti-kicker">INTERACTIVE EXPLAINER · CONTEXT ENGINEERING</span>
      <h2 class="ti-title">What the LLM Actually Sees</h2>
    </div>
    <div class="ti-stats">
      <span><b style="color: #4ade80;">{tokens.length}</b> tokens</span>
      <span><b style="color: #60a5fa;">{sampleText.length}</b> chars</span>
      <span><b style="color: #fbbf24;">{(sampleText.length / Math.max(1, tokens.length)).toFixed(1)}</b> ch/tok</span>
    </div>
  </div>

  <textarea
    class="ti-input"
    rows="2"
    bind:value={sampleText}
    aria-label="Type or paste prompt text to inspect tokenization"
    placeholder="Type code, SQL, or prose to inspect BPE-style token chunks..."
  ></textarea>

  <div class="ti-chips" aria-label="Token chunks">
    {#each tokens as tok, i (i)}
      <span
        class="ti-chip"
        style={`color: ${tok.color}; border-color: ${tok.color}38; background: ${tok.color}10;`}
      >
        {tok.text}
      </span>
    {/each}
  </div>

  <div class="ti-quad">
    <div class="ti-quad-top">
      <label class="ti-slider-label" for="ti-turns">
        Warm thread depth: <b style="color: #c084fc;">{turns} turns</b>
      </label>
      <span class="ti-cost">
        O(n²) billed input: <b style={`color: ${contextPct > 70 ? "#f87171" : "#4ade80"};`}>{cumulativeTokens.toLocaleString()} tok</b>
        ({contextPct}% of 128k)
      </span>
    </div>
    <input id="ti-turns" type="range" min="1" max="32" bind:value={turns} />
    <div class="ti-bar" aria-hidden="true">
      <div
        class="ti-bar-fill"
        style={`width: ${contextPct}%; background: ${contextPct > 70 ? "#f87171" : contextPct > 40 ? "#fbbf24" : "#4ade80"};`}
      ></div>
    </div>
  </div>
</section>

<style>
  .ti-shell {
    margin-top: 48px;
    padding: 20px;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: 14px;
  }
  .ti-head {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: 12px;
    flex-wrap: wrap;
    margin-bottom: 14px;
  }
  .ti-kicker {
    display: block;
    font-family: var(--font-mono);
    font-size: 0.7rem;
    letter-spacing: 0.12em;
    color: #60a5fa;
    margin-bottom: 4px;
  }
  .ti-title {
    margin: 0;
    font-size: 1.08rem;
    font-weight: 600;
    color: var(--ink);
  }
  .ti-stats {
    display: flex;
    gap: 14px;
    font-family: var(--font-mono);
    font-size: 0.76rem;
    color: var(--muted);
    font-variant-numeric: tabular-nums;
  }
  .ti-input {
    width: 100%;
    padding: 10px 12px;
    background: #040406;
    border: 1px solid var(--line-strong);
    border-radius: 8px;
    color: var(--ink);
    font-family: var(--font-mono);
    font-size: 0.84rem;
    line-height: 1.5;
    resize: vertical;
  }
  .ti-input:focus {
    outline: none;
    border-color: rgba(96, 165, 250, 0.6);
  }
  .ti-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 14px 0 18px;
  }
  .ti-chip {
    font-family: var(--font-mono);
    font-size: 0.76rem;
    padding: 3px 7px;
    border-radius: 5px;
    border: 1px solid;
    line-height: 1.3;
  }
  .ti-quad {
    padding-top: 14px;
    border-top: 1px solid var(--line);
  }
  .ti-quad-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
    font-family: var(--font-mono);
    font-size: 0.76rem;
    color: var(--muted);
    margin-bottom: 8px;
  }
  .ti-quad input[type="range"] {
    width: 100%;
    accent-color: #c084fc;
    cursor: pointer;
  }
  .ti-bar {
    height: 4px;
    border-radius: 99px;
    background: rgba(255, 255, 255, 0.08);
    overflow: hidden;
    margin-top: 8px;
  }
  .ti-bar-fill {
    height: 100%;
    transition: width 0.16s ease;
  }
</style>
