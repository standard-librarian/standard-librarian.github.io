// Real mdht.me Data Layer (Live /api/weights & /api/days hydration + Instant Offline Fallback)
// STRICT PRIVACY: ZERO absolute weight numbers anywhere — relative progress delta only.

export const POSTS = [
  {
    num: "01",
    slug: "working-with-claude-code",
    href: "/posts/working-with-claude-code",
    date: "15 MAR 2026",
    tag: "AI AGENTS · TOOL USE",
    ar: "العملُ مع وكلاء الشفرة",
    title: "Working with Claude Code",
    desc: "Claude Code is an agentic coding assistant using a tool-use loop to read files, run commands, and iterate. Key mental models and practical workflows for deterministic results."
  },
  {
    num: "02",
    slug: "what-the-llm-sees",
    href: "/posts/what-the-llm-sees",
    date: "14 MAR 2026",
    tag: "CONTEXT ENGINEERING",
    ar: "ما يراهُ النموذجُ اللغويُّ حقًّا",
    title: "What the LLM actually sees",
    desc: "The model sees exactly what you send it — nothing more. How context windows actually accumulate cost, why naive threads rot, and how to architect lean context."
  },
  {
    num: "03",
    slug: "rate-limiting-algorithms-visualized",
    href: "/posts/rate-limiting-algorithms-visualized",
    date: "10 MAR 2026",
    tag: "DISTRIBUTED SYSTEMS",
    ar: "خوارزمياتُ تقييدِ المعدَّل",
    title: "Rate Limiting Algorithms, Visualized",
    desc: "Token bucket, fixed window, and sliding window — each handles traffic bursts differently. Interactive tradeoffs and production implementation notes in Go & Redis."
  }
];

export const OSS_REPOS = [
  {
    num: "01", name: "sftpgo-manager", lang: "Go · MinIO · K8s",
    ar: "بديلُ النقلِ السحابيّ",
    metric: "30× LOWER COST · $0.30/GB ELIMINATED",
    desc: "Self-hosted multi-tenant SFTP replacing AWS Transfer Family with deterministic Go control-plane automation and zero per-GB egress tax.",
    href: "https://github.com/standard-librarian/sftpgo-manager"
  },
  {
    num: "02", name: "shapeshifter", lang: "Go · Echo / Gin / Chi / Fiber",
    ar: "مُحوِّلُ العقود البرمجية",
    metric: "ZERO-DOWNTIME API VERSIONING",
    desc: "Versioned JSON HTTP contract middleware for Go backends — evolve schemas cleanly without breaking legacy mobile or partner clients.",
    href: "https://github.com/standard-librarian/shapeshifter"
  },
  {
    num: "03", name: "rabbitmq-super-stream", lang: "PHP + Embedded Go Sidecar",
    ar: "جسورُ الرسائل المتوازية",
    metric: "PUBLISHED ON PACKAGIST",
    desc: "Hybrid PHP + Go sidecar enabling zero-downtime migration of legacy monolith queues onto RabbitMQ Super Streams.",
    href: "https://github.com/standard-librarian/rabbitmq-super-stream"
  },
  {
    num: "04", name: "context-engineer", lang: "AI · MCP · Hybrid Search",
    ar: "مُهندِسُ السياق المعرفي",
    metric: "LOCAL SEMANTIC + FTS5 GRAPH",
    desc: "AI-native organizational knowledge graph & sub-10ms local semantic search bridging docs, codebases, and coding agents.",
    href: "https://github.com/standard-librarian/context-engineer"
  },
  {
    num: "05", name: "o16g MCP Suite", lang: "Go · OAuth 2.0 PKCE · JSON-RPC",
    ar: "خادمُ السياق للأدوات",
    metric: "48 TOOLS ACROSS 8 IDEs",
    desc: "Hand-rolled Model Context Protocol server connecting internal docs, databases, and workflows into Claude Code, Cursor, and Windsurf.",
    href: "/oss"
  },
  {
    num: "06", name: "4Sale AI Listing Agent", lang: "Go · 10-State Machine · NLP",
    ar: "الوكيلُ الحتميّ للعروض",
    metric: "ZERO HALLUCINATED IDS",
    desc: "Deterministic 10-state Go orchestration engine turning bilingual Arabic/English chat input into validated production marketplace listings.",
    href: "/hire"
  }
];

export const HIRE_OFFERS = [
  {
    num: "01",
    ar: "وكلاءُ الذكاءِ وخوادم MCP",
    name: "Production AI Agents & Custom MCP Servers",
    price: "$2,000 – $5,000 / 2-week sprint",
    summary: "Turn fragile LLM demos into deterministic Go state machines, or wire your internal docs, DBs, and Slack into Claude Code & Cursor via OAuth 2.0 PKCE MCP servers.",
    deliverables: [
      "Deterministic state-machine orchestration + structured JSON extraction",
      "Hand-rolled JSON-RPC 2.0 MCP servers with OAuth 2.0 PKCE & scoped permissions",
      "PostgreSQL + pgvector / Qdrant hybrid search & Arabic/English NLP"
    ],
    proof: "Shipped 4Sale's 10-state Go AI Listing Agent & o16g (48-tool MCP server across 8 IDEs)."
  },
  {
    num: "02",
    ar: "خدماتُ Go ومنصَّاتُ المُطَوِّرِين",
    name: "Go Microservices, Payments & Developer Platforms",
    price: "$3,500 – $6,000 / mo retainer · $55–$85/hr",
    summary: "High-throughput backend architecture for scaling marketplaces, fintechs, and SaaS platforms hitting monolith or messaging bottlenecks.",
    deliverables: [
      "Clean/Hexagonal Go services (Echo, Gin, PostgreSQL, Redis) + Testcontainers",
      "Public developer APIs: API keys, bulk ingestion, HMAC-signed webhooks",
      "Stripe, KNet, Mada payments & Kafka / RabbitMQ Super Streams Sagas"
    ],
    proof: "Built 4Sale's Developer Platform, Cashier/Kafka Saga & open-sourced shapeshifter."
  },
  {
    num: "03",
    ar: "خفضُ الفاتورة السحابية والهوية",
    name: "Cloud Cost Reduction & Centralized Auth",
    price: "$1,500 – $4,000 fixed scope",
    summary: "Replace painful AWS managed-service bills with audited, self-hosted Go infrastructure and consolidate fragmented logins into unified Keycloak SSO/RBAC.",
    deliverables: [
      "Self-hosted SFTPGo + MinIO replacements eliminating AWS $0.30/GB fees",
      "Centralized Keycloak SSO, RBAC, MFA across multi-panel admin consoles",
      "Docker & Kubernetes CI/CD hardening + Java Spring Boot modernization"
    ],
    proof: "Open-sourced sftpgo-manager (30× cheaper than AWS Transfer Family) & unified 6+ admin panels."
  },
  {
    num: "04",
    ar: "فحصُ المعمارية السريع",
    name: "3-Day Architecture Audit & Spike",
    price: "$750 – $1,200 fixed",
    summary: "Low-risk entry when scope is unclear or a production system is stalling. Concrete diagnosis, working PoC PR, and fixed execution quote.",
    deliverables: [
      "Deep codebase, SQL query, messaging & auth security audit",
      "Prioritized remediation roadmap with exact effort estimates",
      "Working PoC PR or critical hotfix merged straight into your repo"
    ],
    proof: "Fastest way to de-risk a build or unblock a stalled engineering sprint."
  }
];

export const IDENTITY_PILLARS = [
  {
    code: "I", ar: "الهَنْدَسَةُ والتقنية", en: "Technical Systems",
    items: ["Go & Distributed Backends", "Deterministic AI Agents & MCP", "Open-Source Tooling", "Array Languages (J / APL / K)"]
  },
  {
    code: "II", ar: "الرِّياضِيَّاتُ والمَنْطِق", en: "Mathematics & Formalism",
    items: ["Category Theory", "Compositional Logic", "Type-Driven Design", "Shift-Invariant Telemetry"]
  },
  {
    code: "III", ar: "التُّرَاثُ الكَلَامِيُّ والمَنْطِقِيّ", en: "Islamic Scholarship",
    items: ["إيساغوجي والتهذيب (Isagoge & Tahdhīb)", "علم الكلام (Ashʿarī Kalām)", "آداب البحث والمناظرة", "Ibn Muqla Proportional Geometry"]
  },
  {
    code: "IV", ar: "السِّيرَةُ والانضباط", en: "Personal Craft",
    items: ["48-Week Transformation (−37.2 kg)", "Books & Classical Treatises", "Arabic Poetry & Prosody", "Cairo (UTC+2) · standard-librarian"]
  }
];

const FALLBACK_WEIGHTS = {
  total_weeks: 48, count: 35, total_delta_kg: -37.2, latest_step_kg: -1.8,
  peak_delta_kg: -41.3, peak_date: "2026-10-10", best_streak: 18, win_pct: 82,
  avg_dieter_end_delta_kg: -11.5, vs_avg_ratio: 3.2,
  points: [
    { date:"2026-01-24", wk:0, delta_kg:0, step_kg:0 },
    { date:"2026-02-21", wk:4, delta_kg:-5.8, step_kg:-1.6 },
    { date:"2026-03-21", wk:8, delta_kg:-12.1, step_kg:-1.8 },
    { date:"2026-04-18", wk:12, delta_kg:-17.4, step_kg:-1.3 },
    { date:"2026-05-16", wk:16, delta_kg:-23.8, step_kg:-1.5 },
    { date:"2026-06-13", wk:20, delta_kg:-29.1, step_kg:-1.4 },
    { date:"2026-07-11", wk:24, delta_kg:-34.6, step_kg:-1.2 },
    { date:"2026-08-08", wk:28, delta_kg:-38.4, step_kg:-1.1 },
    { date:"2026-09-05", wk:32, delta_kg:-38.5, step_kg:+1.2 },
    { date:"2026-10-10", wk:37, delta_kg:-41.3, step_kg:-2.4 },
    { date:"2026-11-09", wk:41, delta_kg:-36.2, step_kg:+5.1 },
    { date:"2026-12-12", wk:46, delta_kg:-30.4, step_kg:+5.8 },
    { date:"2026-12-19", wk:47, delta_kg:-35.4, step_kg:-5.0 },
    { date:"2026-12-26", wk:48, delta_kg:-37.2, step_kg:-1.8 }
  ]
};

const FALLBACK_FOODS = {
  days: [
    {
      date: "2027-01-01", total_calories: 1620, total_protein: 154, water_liters: 3.5, walk_minutes: 60,
      items: [
        { time:"05:20", title:"Tea with milk (no sugar)", calories:65, protein_g:4, note:"Dawn drink" },
        { time:"12:30", title:"2 Whole-Grain Egg & Foul Sandwiches", calories:590, protein_g:34, note:"4 slices toast + 2 eggs + 100g foul" },
        { time:"16:40", title:"Grilled Chicken Breast & Salad", calories:640, protein_g:82, note:"320g chicken + crisp greens" },
        { time:"19:45", title:"Cottage Cheese, Cucumber & Whey", calories:325, protein_g:34, note:"Closing feeding window at 20:00" }
      ]
    }
  ]
};

export async function loadWeights() {
  try {
    const r = await fetch("/api/weights", { cache: "no-store" });
    if (!r.ok) return FALLBACK_WEIGHTS;
    const j = await r.json();
    if (j && j.ok && Array.isArray(j.points) && j.points.length) return j;
  } catch {}
  return FALLBACK_WEIGHTS;
}

export async function loadFoods() {
  try {
    const r = await fetch("/api/days", { cache: "no-store" });
    if (!r.ok) return FALLBACK_FOODS;
    const j = await r.json();
    if (j && j.ok && Array.isArray(j.days) && j.days.length) return j;
  } catch {}
  return FALLBACK_FOODS;
}

// Web Audio Hijaz / Pentatonic Sonification Helpers
let _ac = null;
export function playTone(freq, dur = 0.28, type = "triangle", vol = 0.055) {
  try {
    _ac = _ac || new (window.AudioContext || window.webkitAudioContext)();
    const now = _ac.currentTime;
    const o = _ac.createOscillator(), g = _ac.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.001, now);
    g.gain.exponentialRampToValueAtTime(vol, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0005, now + dur);
    o.connect(g); g.connect(_ac.destination);
    o.start(now); o.stop(now + dur + 0.03);
  } catch {}
}

export function playWeightSonification(points, onStep) {
  if (!points || !points.length) return;
  const maxAbs = Math.max(...points.map(p => Math.abs(p.delta_kg || 0)), 42);
  points.forEach((p, idx) => {
    setTimeout(() => {
      const ratio = Math.abs(p.delta_kg || 0) / maxAbs;
      const freq = 220 + ratio * 440;
      playTone(freq, 0.14, "sine", 0.045);
      if (onStep) onStep(idx, p);
    }, idx * Math.min(130, 3600 / points.length));
  });
}
