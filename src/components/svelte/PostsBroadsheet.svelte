<script lang="ts">
  interface PostSummary {
    slug: string;
    title: string;
    date: string;
    summary: string;
    tags: string[];
    readingTime?: string;
  }

  let {
    allPosts = [],
    allTags = [],
    initialTag = "",
  }: {
    allPosts: PostSummary[];
    allTags: string[];
    initialTag?: string;
  } = $props();

  let activeTag = $state("");
  $effect(() => { activeTag = initialTag; });
  const posts = $derived(activeTag ? allPosts.filter((p) => p.tags.includes(activeTag)) : allPosts);

  // Interactive "What The LLM Actually Sees" Context & Token Inspector
  let promptText = $state(
    "The model sees exactly what you send it — nothing more. Prune context rot before every turn."
  );
  let historyTurns = $state(6);

  const PAL = ["#ffe066", "#8ff7c5", "#ff9e8a", "#9ce5ff", "#e2c2ff", "#ffd29d"];
  const PRESETS = [
    {
      lbl: "Claude Code Loop",
      txt: "Claude Code runs a bounded tool-use loop: read files -> edit -> verify locally -> stop cleanly.",
    },
    {
      lbl: "Token Bucket",
      txt: "Token bucket allows controlled bursts up to capacity B while refilling steadily at R tokens/sec.",
    },
    {
      lbl: "Arabic",
      txt: "النموذج يرى فقط الرموز التي ترسلها إليه في نافذة السياق دون أي تخمين خفي.",
    },
  ];

  const tokens = $derived(
    (promptText.match(/\s*[\u0600-\u06FF]+|\s*[A-Za-z]+|\s*\d+|\s*[^\s\w]+/g) || []).map((t, i) => ({
      text: t.replace(/^\s+/, "·"),
      bg: PAL[i % PAL.length],
    }))
  );

  // Simulated warm-thread context accumulation (base system 1,400 + per-turn growth)
  const totalCtxTokens = $derived(1400 + tokens.length + historyTurns * 680);
  const ctxPct = $derived(Math.min(100, Math.round((totalCtxTokens / 32000) * 100)));
  const signalPct = $derived(Math.max(38, Math.min(99, Math.round(100 - historyTurns * 1.4))));
</script>

<div class="p-wrap">
  <header class="masthead">
    <div class="mh-meta">CAIRO EDITION · MDHT.ME/POSTS · {allPosts.length} ARTICLES</div>
    <h1 class="mh-title">AL-WARRĀQ PRESS</h1>
    <div class="k-ar mh-ar" lang="ar"><bdi dir="rtl">دِيوَانُ الوَرَّاقِ وَالمَقَالَات</bdi></div>
  </header>

  <div class="p-mob-jump">
    <a class="k-btn solid" href="#tok-toy" style="width:100%">⚡ Jump to Live LLM Tokenizer ↓</a>
  </div>

  <!-- Topic Filter Strip -->
  <div class="tag-strip">
    <button type="button" class={`t-pill ${!activeTag ? "on" : ""}`} onclick={() => (activeTag = "")}>
      All ({allPosts.length})
    </button>
    {#each allTags as tag}
      <button type="button" class={`t-pill ${activeTag === tag ? "on" : ""}`} onclick={() => (activeTag = tag)}>
        #{tag}
      </button>
    {/each}
  </div>

  <div class="p-grid">
    <!-- Left Column: Asymmetric Broadsheet Articles -->
    <section>
      {#if posts.length === 0}
        <p style="padding:24px 0;font-size:14px">No articles tagged #{activeTag}.</p>
      {:else}
        {@const lead = posts[0]}
        {@const rest = posts.slice(1)}
        <a class="lead-story" href={`/posts/${lead.slug}`}>
          <div class="st-k">
            LEAD · {new Date(lead.date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
            {lead.readingTime ? ` · ${lead.readingTime}` : ""}
          </div>
          <h2 class="st-lead-h2">{lead.title}</h2>
          <p class="st-p st-drop">{lead.summary}</p>
          <div class="st-tags">
            {#each lead.tags as t}<span class="mini-tag">#{t}</span>{/each}
          </div>
          <div class="st-read">READ FULL ARTICLE ↗</div>
        </a>

        {#if rest.length > 0}
          <div class="rest-grid">
            {#each rest as post, i}
              <a class="story" href={`/posts/${post.slug}`}>
                <div class="st-k">
                  {String(i + 2).padStart(2, "0")} · {new Date(post.date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                </div>
                <h3 class="st-h3">{post.title}</h3>
                <p class="st-p">{post.summary}</p>
                <div class="st-tags">
                  {#each post.tags as t}<span class="mini-tag">#{t}</span>{/each}
                </div>
              </a>
            {/each}
          </div>
        {/if}
      {/if}
    </section>

    <!-- Right Column: Live Interactive "What The LLM Actually Sees" Context Inspector -->
    <aside class="tok-box" id="tok-toy">
      <div class="k-kicker">INTERACTIVE · WHAT THE LLM ACTUALLY SEES</div>
      <div class="k-serif" style="font-size:24px;font-weight:600;margin-top:4px">Live Context &amp; Token Inspector</div>
      <textarea class="tok-in" bind:value={promptText} rows="3" aria-label="Text to tokenize"></textarea>

      <div class="pre-row">
        {#each PRESETS as pre}
          <button type="button" class="k-btn" style="padding:5px 8px;font-size:9px" onclick={() => (promptText = pre.txt)}>
            {pre.lbl}
          </button>
        {/each}
      </div>

      <div class="tok-stream">
        {#each tokens as tok}
          <span class="tok" style={`background:${tok.bg}`}>{tok.text}</span>
        {/each}
      </div>

      <div class="ctx-sim">
        <div class="ctx-row">
          <span>WARM THREAD TURNS: <strong>{historyTurns} turns</strong></span>
          <span>TOTAL SENT: <strong>{totalCtxTokens.toLocaleString()} tok</strong></span>
        </div>
        <input type="range" min="1" max="36" step="1" bind:value={historyTurns} />
        <div class="ctx-bar"><div class="ctx-fill" style={`width:${ctxPct}%`}></div></div>
        <div class="ctx-row" style="margin-top:6px">
          <span>PROMPT: <strong>{tokens.length} TOKENS</strong></span>
          <span style="color:var(--accent)">SIGNAL CLARITY: <strong>{signalPct}%</strong></span>
        </div>
      </div>

      <div style="margin-top:16px;display:flex;gap:8px;flex-wrap:wrap">
        <a class="k-btn solid" href="/rss.xml" style="flex:1">RSS Feed ↗</a>
        <a class="k-btn" href="/llms.txt">llms.txt ↗</a>
      </div>
    </aside>
  </div>
</div>

<style>
  .p-wrap { max-width: 1340px; margin: 0 auto; padding: 24px 28px 24px; }
  .masthead {
    border-top: 4px solid var(--ink); border-bottom: 2px solid var(--ink);
    padding: 14px 0; display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 14px;
  }
  .mh-meta { font-size: 10px; font-weight: 700; letter-spacing: 0.14em; }
  .mh-title { font-family: 'Inter', sans-serif; font-weight: 900; font-size: clamp(26px, 4.4vw, 58px); letter-spacing: -0.04em; text-align: center; margin: 0; line-height: 0.92; }
  .mh-ar { font-size: 26px; color: var(--accent); font-weight: 700; text-align: right; }

  .p-mob-jump { display: none; margin-top: 12px; }

  .tag-strip { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 16px; }
  .t-pill {
    background: transparent; border: 1.5px solid var(--ink); color: var(--ink);
    padding: 5px 10px; font: inherit; font-size: 10px; font-weight: 700; letter-spacing: 0.08em; cursor: pointer;
  }
  .t-pill.on, .t-pill:hover { background: var(--ink); color: var(--bg); }

  .p-grid { display: grid; grid-template-columns: 1.15fr 0.85fr; gap: 30px; margin-top: 24px; align-items: start; }

  .lead-story {
    display: block; text-decoration: none; color: var(--ink);
    border-bottom: 3px solid var(--ink); padding-bottom: 22px; margin-bottom: 22px;
  }
  .lead-story:hover .st-lead-h2 { color: var(--accent); }
  .st-k { font-size: 10px; font-weight: 700; letter-spacing: 0.14em; color: var(--accent); text-transform: uppercase; }
  .st-lead-h2 { font-family: 'Cormorant Garamond', Georgia, serif; font-size: clamp(32px, 4vw, 52px); font-weight: 600; line-height: 1.04; margin: 6px 0 0; }
  .st-p { font-family: 'Cormorant Garamond', Georgia, serif; font-size: 20px; color: var(--muted); line-height: 1.46; margin: 10px 0 0; }
  .st-drop::first-letter { font-family: 'Inter', sans-serif; font-weight: 900; float: left; font-size: 46px; line-height: 0.84; padding: 4px 8px 0 0; color: var(--accent); }
  .st-tags { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 12px; }
  .mini-tag { font-size: 9.5px; font-weight: 700; padding: 2px 6px; border: 1px solid rgba(20,17,14,0.3); }
  .st-read { font-size: 10.5px; font-weight: 700; letter-spacing: 0.14em; color: var(--accent); margin-top: 12px; }

  .rest-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 22px; }
  .story {
    display: block; text-decoration: none; color: var(--ink);
    border-top: 1.5px solid var(--ink); padding-top: 14px;
  }
  .story:hover .st-h3 { color: var(--accent); }
  .st-h3 { font-family: 'Cormorant Garamond', Georgia, serif; font-size: 28px; font-weight: 600; line-height: 1.08; margin: 6px 0 0; }

  .tok-box { border: 3px solid var(--ink); background: var(--surface); padding: 22px; box-shadow: 8px 8px 0 var(--ink); }
  .tok-in {
    width: 100%; margin-top: 10px; padding: 10px; background: var(--bg);
    border: 2px solid var(--ink); color: var(--ink); font: inherit; font-size: 12px; resize: vertical;
  }
  .pre-row { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 8px; }
  .tok-stream {
    margin-top: 12px; display: flex; flex-wrap: wrap; gap: 5px;
    padding: 12px; background: #14110e; min-height: 88px; align-content: flex-start;
  }
  .tok { padding: 3px 7px; font-size: 11px; font-weight: 700; color: #14110e; border-radius: 2px; white-space: nowrap; }

  .ctx-sim { margin-top: 14px; padding-top: 12px; border-top: 1.5px solid var(--line); }
  .ctx-row { display: flex; justify-content: space-between; font-size: 10px; letter-spacing: 0.08em; }
  .ctx-sim input[type="range"] { width: 100%; accent-color: var(--accent); margin: 8px 0; cursor: pointer; }
  .ctx-bar { height: 8px; background: rgba(20,17,14,0.14); border: 1px solid var(--ink); }
  .ctx-fill { height: 100%; background: var(--accent); transition: width .2s; }

  @media (max-width: 920px) {
    .p-wrap { padding: 16px 14px 16px; }
    .masthead { grid-template-columns: 1fr; text-align: center; gap: 6px; }
    .mh-ar { text-align: center; }
    .p-mob-jump { display: block; }
    .p-grid, .rest-grid { grid-template-columns: 1fr; }
  }
</style>
