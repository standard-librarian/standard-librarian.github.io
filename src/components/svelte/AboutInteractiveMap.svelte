<script lang="ts">
  import { onMount } from "svelte";
  import { playTone } from "@/src/lib/sound";

  interface NodeItem {
    id: string;
    x: number;
    y: number;
    label: string;
    ar: string;
    col: string;
    note: string;
    href: string;
    cta: string;
    links: string[];
  }

  const NODES: NodeItem[] = [
    {
      id: "go", x: 150, y: 80, label: "Go & Distributed", ar: "أنظمة Go", col: "#5effa9",
      note: "Day job and craft: clean Go services, Echo/Gin, Postgres, Redis, RabbitMQ Super Streams, and self-hosted infra that cuts cloud bills 30×.",
      href: "/oss", cta: "Open Source Rack →", links: ["ai", "math", "cairo"],
    },
    {
      id: "ai", x: 370, y: 65, label: "AI Agents & MCP", ar: "الوكلاء", col: "#66e2f2",
      note: "Deterministic state-machine agents, hand-rolled JSON-RPC 2.0 MCP servers (48 tools across 8 IDEs), and lean context engineering.",
      href: "/posts/what-the-llm-sees", cta: "Read LLM Essay →", links: ["go", "logic", "cairo"],
    },
    {
      id: "math", x: 560, y: 95, label: "Category Theory", ar: "الرياضيات", col: "#ffe066",
      note: "Compositional thinking, type-driven abstractions, and array languages (J, APL, K) — stripping away accidental boilerplate.",
      href: "/posts", cta: "All Writing →", links: ["go", "logic"],
    },
    {
      id: "logic", x: 520, y: 215, label: "Classical Books", ar: "التراث والكتب", col: "#ffb36b",
      note: "Reading classical texts — Isagoge, Tahdhīb, Ashʿarī Kalām, and Arabic poetry — sharpening clarity of definitions and reasoning.",
      href: "/now", cta: "What I'm Reading /now →", links: ["math", "ai", "cairo"],
    },
    {
      id: "cut", x: 165, y: 215, label: "48-Week Cut", ar: "الانضباط", col: "#ff8d7a",
      note: "−37.2 kg relative progress across 48 weeks with public shift-invariant telemetry, daily Cairo meal logging, and zero excuses.",
      href: "/weight", cta: "Weight Cockpit →", links: ["cairo"],
    },
    {
      id: "cairo", x: 345, y: 175, label: "Medhat · Cairo", ar: "القاهرة", col: "#fbf4ff",
      note: "standard-librarian · Cairo (UTC+2). Building software, reading old books, logging every meal, and shipping for GCC & global teams.",
      href: "/hire", cta: "Work Together →", links: ["go", "ai", "logic", "cut"],
    },
  ];

  function formatCairoNow(): string {
    try {
      return new Intl.DateTimeFormat("en-GB", {
        timeZone: "Africa/Cairo", hour: "2-digit", minute: "2-digit", hour12: false,
      }).format(new Date());
    } catch {
      return "UTC+2";
    }
  }

  let activeId = $state("cairo");
  let cairoTime = $state(formatCairoNow());

  const active = $derived(NODES.find((n) => n.id === activeId) ?? NODES[5]);

  const edges = $derived(() => {
    const pairs: { a: NodeItem; b: NodeItem; hi: boolean }[] = [];
    const seen = new Set<string>();
    for (const n of NODES) {
      for (const t of n.links) {
        const key = [n.id, t].sort().join("-");
        if (seen.has(key)) continue;
        seen.add(key);
        const target = NODES.find((x) => x.id === t);
        if (target) {
          pairs.push({ a: n, b: target, hi: n.id === activeId || target.id === activeId });
        }
      }
    }
    return pairs;
  });

  onMount(() => {
    cairoTime = formatCairoNow();
    const t = setInterval(() => { cairoTime = formatCairoNow(); }, 30000);
    return () => clearInterval(t);
  });
</script>

<div class="ab-wrap">
  <header class="ab-top">
    <div>
      <div class="k-kicker">MEDHAT MOHAMMED · STANDARD-LIBRARIAN · CAIRO {cairoTime} EET</div>
      <div class="k-ar ab-ar" lang="ar"><bdi dir="rtl">الخِزَانَة — عَن مِدْحَت وَاهْتِمَامَاتِه</bdi></div>
      <h1 class="k-disp ab-h1">ABOUT MEDHAT.</h1>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <a class="k-btn solid" href="/hire">Hire →</a>
      <a class="k-btn" href="/now">/now ↗</a>
      <a class="k-btn" href="/resume">/resume ↗</a>
    </div>
  </header>

  <section class="ab-grid">
    <!-- Left: Interactive Connected Interests Constellation (Click Any Node!) -->
    <div class="map-box">
      <div class="k-kicker">INTERACTIVE INTEREST MAP · CLICK ANY NODE TO EXPLORE</div>
      <svg class="map-svg" viewBox="40 20 600 250" role="img" aria-label="Connected interests map">
        {#each edges() as e}
          <line
            x1={e.a.x} y1={e.a.y} x2={e.b.x} y2={e.b.y}
            stroke={e.hi ? "#ffb36b" : "rgba(255,255,255,0.16)"}
            stroke-width={e.hi ? 2.4 : 1.2}
            stroke-dasharray={e.hi ? undefined : "4 4"}
          />
        {/each}
        {#each NODES as n, i}
          {@const on = n.id === activeId}
          <g
            class="m-node"
            onclick={() => { activeId = n.id; playTone(300 + i * 45, 0.16, "triangle", 0.035); }}
            role="button"
            tabindex="0"
            onkeydown={(ev) => { if (ev.key === "Enter" || ev.key === " ") activeId = n.id; }}
          >
            <circle cx={n.x} cy={n.y} r={on ? 32 : 22} fill={on ? "rgba(255,179,107,0.22)" : "rgba(14,3,22,0.88)"} stroke={n.col} stroke-width={on ? 3 : 1.8} />
            <circle cx={n.x} cy={n.y} r="5" fill={n.col} />
            <text x={n.x} y={n.y + (on ? 49 : 39)} text-anchor="middle" fill={on ? "#ffb36b" : "#fbf4ff"} font-size="13.5" font-weight="700" font-family="JetBrains Mono">
              {n.label}
            </text>
          </g>
        {/each}
      </svg>

      <div class="node-detail">
        <div class="nd-top">
          <div>
            <span class="k-ar" style="font-size:24px;color:var(--accent)" lang="ar"><bdi dir="rtl">{active.ar}</bdi></span>
            <h2 class="k-serif" style="font-size:30px;font-weight:600;margin:0">{active.label}</h2>
          </div>
          <a class="k-btn solid" href={active.href}>{active.cta}</a>
        </div>
        <p class="k-serif" style="font-size:20.5px;color:var(--muted);line-height:1.48;margin:10px 0 0">{active.note}</p>
      </div>
    </div>

    <!-- Right: Authentic Voice Bio + Portrait -->
    <aside class="bio-box">
      <div class="portrait-row">
        <img src="/mdht.webp" alt="Medhat Mohammed" class="portrait" width="92" height="92" />
        <div>
          <div class="k-kicker">HELLO</div>
          <div class="k-serif" style="font-size:26px;font-weight:600;margin-top:2px">I’m Mdht.</div>
          <div style="font-size:10.5px;color:var(--muted)">Cairo, Egypt · standard-librarian</div>
        </div>
      </div>

      <p class="k-serif bio-p">
        I build software, think about math, read old books, and occasionally write things worth reading. My interests don’t fit neatly into one box — which is why I have a personal site instead of a LinkedIn summary.
      </p>
      <p class="k-serif bio-p">
        By day I build backend systems and developer platforms, mostly in Go. By night (and honestly also by day) I fall down rabbit holes: category theory, classical logic texts, array languages, and AI agents that actually work in production.
      </p>

      <div class="bio-links">
        <a href="https://github.com/standard-librarian" target="_blank" rel="noopener noreferrer">GitHub ↗</a>
        <a href="https://www.linkedin.com/in/mdht-mohd/" target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>
        <a href="mailto:mdht.muhd@gmail.com">mdht.muhd@gmail.com ↗</a>
      </div>
    </aside>
  </section>
</div>

<style>
  .ab-wrap { max-width: 1320px; margin: 0 auto; padding: 24px 28px 24px; display: flex; flex-direction: column; gap: 22px; }
  .ab-top {
    border-bottom: 2px solid var(--line); padding-bottom: 16px;
    display: flex; justify-content: space-between; align-items: flex-end; gap: 14px; flex-wrap: wrap;
  }
  .ab-ar { font-size: clamp(24px, 3.2vw, 40px); color: var(--accent); margin-top: 8px; }
  .ab-h1 { font-size: clamp(30px, 4.6vw, 60px); margin-top: 2px; }

  .ab-grid { display: grid; grid-template-columns: 1.2fr 0.8fr; gap: 24px; align-items: start; }
  .map-box { border: 2px solid var(--accent); background: var(--surface); padding: 22px; }
  .map-svg { width: 100%; height: 280px; display: block; margin: 8px 0 14px; }
  .m-node { cursor: pointer; }
  .node-detail { border-top: 2px solid var(--line); padding-top: 16px; }
  .nd-top { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }

  .bio-box { border: 2px solid var(--line); background: var(--surface); padding: 24px; display: flex; flex-direction: column; gap: 14px; }
  .portrait-row { display: flex; align-items: center; gap: 16px; }
  .portrait { width: 84px; height: 84px; object-fit: cover; border: 2px solid var(--accent); }
  .bio-p { font-size: 20px; line-height: 1.5; color: var(--ink); margin: 0; }
  .bio-links { display: flex; gap: 14px; flex-wrap: wrap; border-top: 1px solid var(--line); padding-top: 14px; font-size: 11px; font-weight: 700; }
  .bio-links a { color: var(--accent); text-decoration: none; }

  @media (max-width: 920px) {
    .ab-wrap { padding: 16px 14px 16px; }
    .ab-grid { grid-template-columns: 1fr; }
    .map-svg { height: 230px; }
  }
</style>
