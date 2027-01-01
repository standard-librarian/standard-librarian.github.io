import { ensureInquiriesSchema, getDb } from "@/lib/db";

export interface InquiryInput {
  name: string;
  contact: string;
  track?: string;
  timeline?: string;
  budget?: string;
  details: string;
  source?: "web" | "mcp";
}

export interface StoredInquiry {
  id: string;
  name: string;
  contact: string;
  track: string;
  timeline: string;
  budget: string;
  details: string;
  source: string;
  created_at: string;
}

const VALID_TRACKS = new Set([
  "ai-mcp",
  "go-backend",
  "sftp-aws-migration",
  "audit",
  "full-squad",
  "general",
]);

export function estimateSprintScope(params: {
  track?: string;
  monthly_transfer_gb?: number;
  endpoints?: number;
  team_size?: number;
}) {
  const track = params.track && VALID_TRACKS.has(params.track) ? params.track : "ai-mcp";

  if (track === "sftp-aws-migration") {
    const gb = Math.max(0, Number(params.monthly_transfer_gb ?? 5000));
    const endpoints = Math.max(1, Number(params.endpoints ?? 1));
    // AWS Transfer Family: ~$0.30/hr per protocol endpoint (~$219/mo) + $0.04/GB upload + $0.09/GB egress/download (~$0.30/GB blended managed SFTP)
    const awsMonthlyUsd = Math.round(endpoints * 219 + gb * 0.13);
    const selfHostedMonthlyUsd = gb > 10000 ? 85 : gb > 2000 ? 48 : 24;
    const annualSavingsUsd = Math.max(0, (awsMonthlyUsd - selfHostedMonthlyUsd) * 12);
    const sprintCostUsd = gb > 10000 ? 3500 : 2200;
    const paybackDays =
      awsMonthlyUsd > selfHostedMonthlyUsd
        ? Math.max(1, Math.round((sprintCostUsd / (awsMonthlyUsd - selfHostedMonthlyUsd)) * 30))
        : null;

    return {
      track,
      recommended_offer: "Cloud Cost Reduction & Self-Hosted SFTPGo Migration",
      estimated_sprint_usd: `$${sprintCostUsd.toLocaleString()} fixed (1–2 weeks)`,
      aws_estimated_monthly_usd: awsMonthlyUsd,
      self_hosted_monthly_usd: selfHostedMonthlyUsd,
      estimated_annual_savings_usd: annualSavingsUsd,
      payback_days: paybackDays,
      proof_repo: "https://github.com/standard-librarian/sftpgo-manager",
      booking_url: "https://mdht.me/hire#scope",
    };
  }

  const catalog: Record<
    string,
    { offer: string; price: string; duration: string; deliverables: string[]; proof: string }
  > = {
    "ai-mcp": {
      offer: "Production AI Agents & Custom MCP Servers",
      price: "$2,000 – $5,000 fixed",
      duration: "2-week sprint",
      deliverables: [
        "Deterministic state-machine orchestration + strict JSON schema validation",
        "Streamable HTTP / JSON-RPC 2.0 MCP server with OAuth 2.0 PKCE & scoped tool permissions",
        "Hybrid Postgres/pgvector search, eval harness, and production telemetry",
      ],
      proof: "4Sale AI Listing Agent (10-state Go machine) & o16g (48-tool MCP server across 8 IDEs)",
    },
    "go-backend": {
      offer: "Go Microservices, Payments & Developer Platforms",
      price: "$3,500 – $6,000 / mo retainer (or $55–$85/hr)",
      duration: "Ongoing or 3–4 week milestone",
      deliverables: [
        "Hexagonal Go services (Echo/Gin, Postgres, Redis) with BDD + Testcontainers",
        "Public developer APIs, HMAC-signed webhooks, idempotency & rate limiting",
        "Stripe / KNet / Mada payments + Kafka / RabbitMQ Super Streams Sagas",
      ],
      proof: "4Sale Developer Platform, shapeshifter & rabbitmq-super-stream",
    },
    audit: {
      offer: "3-Day Architecture Audit & Implementation Spike",
      price: "$750 – $1,200 fixed",
      duration: "3 business days",
      deliverables: [
        "Deep codebase, SQL, messaging, and auth/security audit",
        "Prioritized roadmap with fixed execution quotes",
        "Working PoC PR or critical hotfix merged into your repo",
      ],
      proof: "Fastest low-risk starting point when scope is unclear",
    },
    "full-squad": {
      offer: "Full-Squad Turnkey Product Delivery (Mobile + Web + Backend)",
      price: "Scoped per milestone (4–8 week MVP)",
      duration: "4–8 weeks",
      deliverables: [
        "Native iOS (Swift 6) + Android (Kotlin/Compose) + Next.js web",
        "Go / Temporal / Spring Boot backend + GCC payments (Mada, Apple Pay, KNet)",
        "PDPL / SDAIA compliance & production CI/CD",
      ],
      proof: "Cairo-based senior product engineering squad",
    },
  };

  const entry = catalog[track] ?? catalog["ai-mcp"];
  return {
    track,
    recommended_offer: entry.offer,
    estimated_sprint_usd: entry.price,
    estimated_duration: entry.duration,
    team_size_considered: params.team_size ?? 1,
    deliverables: entry.deliverables,
    proof: entry.proof,
    booking_url: "https://mdht.me/hire#scope",
  };
}

export async function saveInquiry(input: InquiryInput): Promise<StoredInquiry> {
  const name = input.name.trim().slice(0, 100);
  const contact = input.contact.trim().slice(0, 160);
  const details = input.details.trim().slice(0, 2000);
  const track = input.track && VALID_TRACKS.has(input.track) ? input.track : "general";
  const timeline = (input.timeline ?? "").trim().slice(0, 80);
  const budget = (input.budget ?? "").trim().slice(0, 80);
  const source = input.source === "mcp" ? "mcp" : "web";

  if (!name || !contact || details.length < 10) {
    throw new Error("Please provide your name, contact (email or WhatsApp), and at least 10 characters of project details.");
  }

  const id = `inq_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  const created_at = new Date().toISOString();
  const record: StoredInquiry = { id, name, contact, track, timeline, budget, details, source, created_at };

  if (process.env.TURSO_DATABASE_URL) {
    await ensureInquiriesSchema();
    await getDb().execute({
      sql: `INSERT INTO inquiries (id, name, contact, track, timeline, budget, details, source, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [id, name, contact, track, timeline, budget, details, source, created_at],
    });
  }

  const webhook = process.env.LEAD_WEBHOOK_URL;
  if (webhook) {
    try {
      await fetch(webhook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: `🚀 New mdht.me inquiry (${source})\nName: ${name}\nContact: ${contact}\nTrack: ${track}\nTimeline: ${timeline || "flexible"}\nDetails: ${details}`,
          inquiry: record,
        }),
      });
    } catch (err) {
      console.error("[inquiries] webhook notification failed:", err);
    }
  }

  return record;
}

export async function listRecentInquiries(limit = 20): Promise<StoredInquiry[]> {
  if (!process.env.TURSO_DATABASE_URL) return [];
  try {
    await ensureInquiriesSchema();
    const res = await getDb().execute({
      sql: "SELECT id, name, contact, track, timeline, budget, details, source, created_at FROM inquiries ORDER BY created_at DESC LIMIT ?",
      args: [limit],
    });
    return res.rows.map((r) => ({
      id: String(r.id),
      name: String(r.name),
      contact: String(r.contact),
      track: String(r.track),
      timeline: String(r.timeline),
      budget: String(r.budget),
      details: String(r.details),
      source: String(r.source),
      created_at: String(r.created_at),
    }));
  } catch {
    return [];
  }
}
