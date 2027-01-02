<script lang="ts">
  interface NodeItem {
    id: string;
    label: string;
    x: number;
    y: number;
    color: string;
    summary: string;
    links: string[];
  }

  const NODES: NodeItem[] = [
    {
      id: "go",
      label: "Go Systems",
      x: 150,
      y: 78,
      color: "#4ade80",
      summary: "Production microservices, HTTP contracts (shapeshifter), RabbitMQ Super Streams, and multi-tenant SFTP gateways.",
      links: ["mcp", "perf", "math"],
    },
    {
      id: "mcp",
      label: "AI & MCP",
      x: 340,
      y: 54,
      color: "#60a5fa",
      summary: "Deterministic AI agents, local-first knowledge graphs, token-budget discipline, and Streamable HTTP MCP servers.",
      links: ["go", "logic", "perf"],
    },
    {
      id: "logic",
      label: "Classical Logic",
      x: 530,
      y: 86,
      color: "#c084fc",
      summary: "Reading traditional Mantiq & Kalam texts alongside modern type theory and formal verification.",
      links: ["mcp", "math", "books"],
    },
    {
      id: "perf",
      label: "Zero-Latency UX",
      x: 145,
      y: 204,
      color: "#38bdf8",
      summary: "Astro 5 + Svelte 5 islands, Speculation Rules prerendering, offline-first Service Workers, and zero-flicker state.",
      links: ["go", "mcp", "math"],
    },
    {
      id: "math",
      label: "Category & Arrays",
      x: 340,
      y: 224,
      color: "#fbbf24",
      summary: "Algebraic structure, array-language composition, and turning dense abstractions into interactive visual toys.",
      links: ["go", "logic", "perf", "books"],
    },
    {
      id: "books",
      label: "Old Books",
      x: 535,
      y: 202,
      color: "#f87171",
      summary: "Deep notes on engineering design, Islamic intellectual history, and writing that ages well.",
      links: ["logic", "math"],
    },
  ];

  let selectedId = $state("go");
  const active = $derived(NODES.find((n) => n.id === selectedId) ?? NODES[0]);

  const edges = $derived.by(() => {
    const seen = new Set<string>();
    const out: Array<{ a: NodeItem; b: NodeItem; hot: boolean }> = [];
    for (const n of NODES) {
      for (const target of n.links) {
        const key = [n.id, target].sort().join("-");
        if (seen.has(key)) continue;
        seen.add(key);
        const b = NODES.find((item) => item.id === target);
        if (!b) continue;
        out.push({
          a: n,
          b,
          hot: n.id === selectedId || b.id === selectedId,
        });
      }
    }
    return out;
  });
</script>

<section class="im-shell" aria-label="Interactive connected interests map">
  <div class="im-head">
    <div>
      <span class="im-kicker">CONNECTED INTERESTS · CLICK ANY NODE</span>
      <h2 class="im-title">How the rabbit holes connect</h2>
    </div>
    <span class="im-active-pill" style={`color: ${active.color}; border-color: ${active.color}44;`}>
      {active.label}
    </span>
  </div>

  <div class="im-grid">
    <svg class="im-svg" viewBox="40 16 600 248" role="img" aria-label="Interest graph">
      {#each edges as e}
        <line
          x1={e.a.x}
          y1={e.a.y}
          x2={e.b.x}
          y2={e.b.y}
          stroke={e.hot ? active.color : "rgba(255,255,255,0.14)"}
          stroke-width={e.hot ? 2 : 1}
          stroke-dasharray={e.hot ? "none" : "3 4"}
          opacity={e.hot ? 0.9 : 0.6}
        />
      {/each}

      {#each NODES as node}
        {@const isSel = node.id === selectedId}
        {@const isLinked = active.links.includes(node.id)}
        <g
          class="im-node"
          role="button"
          tabindex="0"
          aria-pressed={isSel}
          onclick={() => (selectedId = node.id)}
          onkeydown={(ev) => {
            if (ev.key === "Enter" || ev.key === " ") {
              ev.preventDefault();
              selectedId = node.id;
            }
          }}
        >
          {#if isSel}
            <circle cx={node.x} cy={node.y} r="22" fill={node.color} opacity="0.16" />
          {/if}
          <circle
            cx={node.x}
            cy={node.y}
            r={isSel ? 10 : 7}
            fill={isSel ? node.color : "#0a0a0c"}
            stroke={node.color}
            stroke-width={isSel || isLinked ? 2.2 : 1.4}
          />
          <text
            x={node.x}
            y={node.y + (node.y < 140 ? -18 : 26)}
            text-anchor="middle"
            fill={isSel ? node.color : isLinked ? "#f5f5f5" : "#9ca3af"}
            font-family="var(--font-mono)"
            font-size="13.5"
            font-weight={isSel ? "700" : "500"}
          >
            {node.label}
          </text>
        </g>
      {/each}
    </svg>

    <div class="im-detail">
      <div class="im-detail-kicker" style={`color: ${active.color};`}>
        {active.label.toUpperCase()}
      </div>
      <p class="im-detail-body">{active.summary}</p>
      <div class="im-links">
        <span class="im-links-lbl">Connected to:</span>
        {#each active.links as lid}
          {@const target = NODES.find((n) => n.id === lid)}
          {#if target}
            <button
              type="button"
              class="im-link-btn"
              style={`color: ${target.color}; border-color: ${target.color}38;`}
              onclick={() => (selectedId = target.id)}
            >
              {target.label}
            </button>
          {/if}
        {/each}
      </div>
    </div>
  </div>
</section>

<style>
  .im-shell {
    margin: 32px 0;
    padding: 20px;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: 14px;
  }
  .im-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
    margin-bottom: 14px;
  }
  .im-kicker {
    display: block;
    font-family: var(--font-mono);
    font-size: 0.7rem;
    letter-spacing: 0.12em;
    color: #38bdf8;
    margin-bottom: 4px;
  }
  .im-title {
    margin: 0;
    font-size: 1.05rem;
    font-weight: 600;
    color: var(--ink);
  }
  .im-active-pill {
    font-family: var(--font-mono);
    font-size: 0.74rem;
    padding: 4px 10px;
    border-radius: 999px;
    border: 1px solid;
    background: #050507;
  }
  .im-grid {
    display: grid;
    grid-template-columns: 1.45fr 1fr;
    gap: 18px;
    align-items: center;
  }
  .im-svg {
    width: 100%;
    height: auto;
    display: block;
    background: #040406;
    border: 1px solid var(--line);
    border-radius: 10px;
  }
  .im-node {
    cursor: pointer;
    outline: none;
  }
  .im-detail {
    padding: 16px;
    background: #050507;
    border: 1px solid var(--line);
    border-radius: 10px;
  }
  .im-detail-kicker {
    font-family: var(--font-mono);
    font-size: 0.74rem;
    font-weight: 600;
    letter-spacing: 0.1em;
    margin-bottom: 8px;
  }
  .im-detail-body {
    margin: 0 0 14px;
    font-size: 0.9rem;
    line-height: 1.6;
    color: var(--muted);
  }
  .im-links {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }
  .im-links-lbl {
    font-family: var(--font-mono);
    font-size: 0.7rem;
    color: var(--muted);
    margin-right: 4px;
  }
  .im-link-btn {
    appearance: none;
    background: transparent;
    border: 1px solid;
    border-radius: 6px;
    padding: 3px 8px;
    font-family: var(--font-mono);
    font-size: 0.72rem;
    cursor: pointer;
  }
  .im-link-btn:hover {
    background: rgba(255, 255, 255, 0.06);
  }
  @media (max-width: 760px) {
    .im-grid {
      grid-template-columns: 1fr;
    }
  }
</style>
