import { NextRequest, NextResponse } from "next/server";
import { site } from "@/lib/site";
import { getPostBySlug, getPostSummaries } from "@/lib/posts";
import { getResume } from "@/lib/resume";
import { getCacheEntry } from "@/lib/db";
import type { GitHubCache } from "@/lib/github";
import { buildPublicWeightProgress, loadMergedWeights } from "@/lib/weights";
import { estimateSprintScope, saveInquiry } from "@/lib/inquiries";

export const dynamic = "force-dynamic";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Mcp-Session-Id, Authorization",
};

const SERVER_INFO = {
  name: "mdht.me",
  version: "1.0.0",
};

const TOOLS = [
  {
    name: "get_profile_and_resume",
    description:
      "Return Medhat Mohammed's structured profile, engineering background, work history, featured projects, stack, availability, and direct contact links.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: "search_writing",
    description:
      "Search public technical blog posts and interactive explainers on mdht.me by keyword or tag.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Optional keyword search across title, summary, and tags." },
        tag: { type: "string", description: "Optional exact tag filter (e.g., ai, backend, systems)." },
      },
      additionalProperties: false,
    },
  },
  {
    name: "read_post",
    description: "Fetch the full markdown content of a public blog post on mdht.me by slug.",
    inputSchema: {
      type: "object",
      properties: {
        slug: { type: "string", description: "Post slug (e.g. rate-limiting-algorithms-visualized)." },
      },
      required: ["slug"],
      additionalProperties: false,
    },
  },
  {
    name: "get_oss_projects",
    description:
      "List Medhat's featured open-source repositories (sftpgo-manager, shapeshifter, rabbitmq-super-stream, context-engineer) and synced GitHub PR statistics.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: "estimate_consulting_sprint",
    description:
      "Calculate recommended consulting sprint scope, pricing range, timeline, and AWS-vs-SFTPGo ROI savings.",
    inputSchema: {
      type: "object",
      properties: {
        track: {
          type: "string",
          enum: ["ai-mcp", "go-backend", "sftp-aws-migration", "audit", "full-squad"],
          description: "Engagement track.",
        },
        monthly_transfer_gb: {
          type: "number",
          description: "Monthly SFTP transfer volume in GB (used for sftp-aws-migration savings math).",
        },
        endpoints: {
          type: "number",
          description: "Number of AWS Transfer Family protocol endpoints (default 1).",
        },
        team_size: {
          type: "number",
          description: "Client engineering team size.",
        },
      },
      required: ["track"],
      additionalProperties: false,
    },
  },
  {
    name: "get_weight_progress",
    description:
      "Return Medhat's public, shift-invariant relative weight-loss progress summary (no absolute weights).",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: "submit_project_inquiry",
    description:
      "Submit a structured consulting/project inquiry directly to Medhat Mohammed.",
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string", description: "Sender name or company." },
        contact: { type: "string", description: "Reply email, LinkedIn, or WhatsApp number." },
        track: {
          type: "string",
          enum: ["ai-mcp", "go-backend", "sftp-aws-migration", "audit", "full-squad", "general"],
        },
        timeline: { type: "string", description: "Target start or deadline (e.g. 'next week', 'Q1')." },
        details: { type: "string", description: "Concise problem statement, repo link, or goals." },
      },
      required: ["name", "contact", "details"],
      additionalProperties: false,
    },
  },
];

const RESOURCES = [
  {
    uri: "mdht://profile",
    name: "Medhat Mohammed Profile & Resume",
    mimeType: "application/json",
    description: "Structured profile, availability, and resume data.",
  },
  {
    uri: "mdht://hire",
    name: "Consulting Offers & Rates",
    mimeType: "application/json",
    description: "Productized sprints, retainers, and full-squad capabilities.",
  },
];

function jsonRpcResult(id: unknown, result: unknown) {
  return NextResponse.json(
    { jsonrpc: "2.0", id: id ?? null, result },
    { headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
  );
}

function jsonRpcError(id: unknown, code: number, message: string) {
  return NextResponse.json(
    { jsonrpc: "2.0", id: id ?? null, error: { code, message } },
    { headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
  );
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET() {
  return NextResponse.json(
    {
      ok: true,
      name: SERVER_INFO.name,
      version: SERVER_INFO.version,
      transport: "streamable-http",
      endpoint: `${site.url}/api/mcp`,
      description:
        "Live public Model Context Protocol (MCP) server for Medhat Mohammed — query resume, technical writing, OSS proof, sprint ROI estimates, or send a project inquiry directly from Claude Code / Cursor.",
      tools: TOOLS.map((t) => ({ name: t.name, description: t.description })),
      connect: {
        claude_code: `claude mcp add --transport http mdht ${site.url}/api/mcp`,
        cursor_mcp_json: {
          mcpServers: {
            mdht: { url: `${site.url}/api/mcp` },
          },
        },
      },
    },
    { headers: CORS_HEADERS }
  );
}

export async function POST(req: NextRequest) {
  let payload: Record<string, unknown>;
  try {
    payload = (await req.json()) as Record<string, unknown>;
  } catch {
    return jsonRpcError(null, -32700, "Parse error: invalid JSON");
  }

  const id = payload.id;
  const method = typeof payload.method === "string" ? payload.method : "";
  const params =
    payload.params && typeof payload.params === "object"
      ? (payload.params as Record<string, unknown>)
      : {};

  if (method === "notifications/initialized" || method.startsWith("notifications/")) {
    return new NextResponse(null, { status: 202, headers: CORS_HEADERS });
  }

  if (method === "ping") {
    return jsonRpcResult(id, {});
  }

  if (method === "initialize") {
    const requestedVersion =
      typeof params.protocolVersion === "string" ? params.protocolVersion : "2024-11-05";
    return jsonRpcResult(id, {
      protocolVersion: requestedVersion,
      capabilities: {
        tools: { listChanged: false },
        resources: { subscribe: false, listChanged: false },
      },
      serverInfo: SERVER_INFO,
      instructions:
        "Public MCP server for mdht.me (Medhat Mohammed — Senior Backend & AI Systems Engineer). Call tools to inspect resume, writing, OSS repos, sprint ROI estimates, or submit a project inquiry.",
    });
  }

  if (method === "tools/list") {
    return jsonRpcResult(id, { tools: TOOLS });
  }

  if (method === "resources/list") {
    return jsonRpcResult(id, { resources: RESOURCES });
  }

  if (method === "resources/read") {
    const uri = typeof params.uri === "string" ? params.uri : "";
    if (uri === "mdht://profile") {
      const resume = getResume();
      return jsonRpcResult(id, {
        contents: [
          {
            uri,
            mimeType: "application/json",
            text: JSON.stringify(
              {
                name: "Medhat Mohammed",
                handle: "standard-librarian",
                site: site.url,
                location: "Cairo, Egypt (GMT+2 · EU/GCC/US East overlap)",
                available_for_work: true,
                email: "mdht.muhd@gmail.com",
                socials: site.socials,
                resume,
              },
              null,
              2
            ),
          },
        ],
      });
    }
    if (uri === "mdht://hire") {
      return jsonRpcResult(id, {
        contents: [
          {
            uri,
            mimeType: "application/json",
            text: JSON.stringify(
              {
                hire_url: `${site.url}/hire`,
                tracks: ["ai-mcp", "go-backend", "sftp-aws-migration", "audit", "full-squad"].map(
                  (track) => estimateSprintScope({ track })
                ),
              },
              null,
              2
            ),
          },
        ],
      });
    }
    return jsonRpcError(id, -32602, `Unknown resource URI: ${uri}`);
  }

  if (method === "tools/call") {
    const toolName = typeof params.name === "string" ? params.name : "";
    const args =
      params.arguments && typeof params.arguments === "object"
        ? (params.arguments as Record<string, unknown>)
        : {};

    try {
      if (toolName === "get_profile_and_resume") {
        const resume = getResume();
        return jsonRpcResult(id, {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  name: "Medhat Mohammed",
                  role: "Senior Backend & AI Systems Engineer (Go, Distributed Systems, Custom MCP Servers, Production AI Agents)",
                  location: "Cairo, Egypt (GMT+2)",
                  availability: "Available for fixed-scope sprints & remote contracts",
                  email: "mdht.muhd@gmail.com",
                  website: site.url,
                  hire_url: `${site.url}/hire`,
                  socials: site.socials,
                  resume,
                },
                null,
                2
              ),
            },
          ],
        });
      }

      if (toolName === "search_writing") {
        const q = typeof args.query === "string" ? args.query.trim().toLowerCase() : "";
        const tag = typeof args.tag === "string" ? args.tag.trim().toLowerCase() : "";
        const all = await getPostSummaries();
        const filtered = all.filter((p) => {
          if (tag && !p.tags.some((t) => t.toLowerCase() === tag)) return false;
          if (!q) return true;
          return (
            p.title.toLowerCase().includes(q) ||
            p.summary.toLowerCase().includes(q) ||
            p.tags.some((t) => t.toLowerCase().includes(q))
          );
        });
        return jsonRpcResult(id, {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  count: filtered.length,
                  posts: filtered.map((p) => ({
                    slug: p.slug,
                    title: p.title,
                    date: p.date,
                    readingTime: p.readingTime,
                    tags: p.tags,
                    summary: p.summary,
                    url: `${site.url}/posts/${p.slug}`,
                  })),
                },
                null,
                2
              ),
            },
          ],
        });
      }

      if (toolName === "read_post") {
        const slug = typeof args.slug === "string" ? args.slug.trim() : "";
        if (!slug) {
          return jsonRpcResult(id, {
            isError: true,
            content: [{ type: "text", text: "Missing required parameter: slug" }],
          });
        }
        const post = await getPostBySlug(slug);
        if (!post || post.isUnlisted) {
          return jsonRpcResult(id, {
            isError: true,
            content: [{ type: "text", text: `Public post not found: ${slug}` }],
          });
        }
        return jsonRpcResult(id, {
          content: [
            {
              type: "text",
              text: `# ${post.title}\nURL: ${site.url}/posts/${post.slug}\nDate: ${post.date} | Tags: ${post.tags.join(", ")}\n\n${post.content}`,
            },
          ],
        });
      }

      if (toolName === "get_oss_projects") {
        const cached = await getCacheEntry<GitHubCache>("github:data").catch(() => null);
        const highlights = [
          {
            name: "sftpgo-manager",
            url: "https://github.com/standard-librarian/sftpgo-manager",
            summary: "Self-hosted multi-tenant SFTP replacing AWS Transfer Family ($0.30/GB eliminated).",
          },
          {
            name: "shapeshifter",
            url: "https://github.com/standard-librarian/shapeshifter",
            summary: "Versioned JSON HTTP contract middleware for Go (Echo, Gin, Chi, Fiber).",
          },
          {
            name: "rabbitmq-super-stream",
            url: "https://github.com/standard-librarian/rabbitmq-super-stream",
            summary: "PHP + embedded Go sidecar on Packagist for zero-downtime legacy migrations.",
          },
          {
            name: "context-engineer",
            url: "https://github.com/standard-librarian/context-engineer",
            summary: "AI-native organizational knowledge graph & local semantic search.",
          },
        ];
        return jsonRpcResult(id, {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  oss_page: `${site.url}/oss`,
                  highlights,
                  synced_github: cached
                    ? {
                        last_updated: cached.last_updated,
                        repos_count: cached.repos.length,
                        prs_count: cached.prs.length,
                        merged_prs: cached.prs.filter((p) => p.merged_at).length,
                      }
                    : null,
                },
                null,
                2
              ),
            },
          ],
        });
      }

      if (toolName === "estimate_consulting_sprint") {
        const estimate = estimateSprintScope({
          track: typeof args.track === "string" ? args.track : "ai-mcp",
          monthly_transfer_gb:
            typeof args.monthly_transfer_gb === "number" ? args.monthly_transfer_gb : undefined,
          endpoints: typeof args.endpoints === "number" ? args.endpoints : undefined,
          team_size: typeof args.team_size === "number" ? args.team_size : undefined,
        });
        return jsonRpcResult(id, {
          content: [{ type: "text", text: JSON.stringify(estimate, null, 2) }],
        });
      }

      if (toolName === "get_weight_progress") {
        const entries = await loadMergedWeights();
        const progress = buildPublicWeightProgress(entries);
        return jsonRpcResult(id, {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  mode: "progress_only",
                  page: `${site.url}/weight`,
                  start_date: progress.start_date,
                  latest_date: progress.latest_date,
                  total_weeks: progress.total_weeks,
                  check_ins: progress.count,
                  total_delta_kg: progress.total_delta_kg,
                  peak_delta_kg: progress.peak_delta_kg,
                  recent_rate_wk: progress.recent_rate_wk,
                  win_pct: progress.win_pct,
                },
                null,
                2
              ),
            },
          ],
        });
      }

      if (toolName === "submit_project_inquiry") {
        const saved = await saveInquiry({
          name: String(args.name ?? ""),
          contact: String(args.contact ?? ""),
          track: typeof args.track === "string" ? args.track : "general",
          timeline: typeof args.timeline === "string" ? args.timeline : "",
          details: String(args.details ?? ""),
          source: "mcp",
        });
        return jsonRpcResult(id, {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  ok: true,
                  inquiry_id: saved.id,
                  message: "Inquiry delivered to Medhat. Expect a direct technical reply within 12 hours.",
                },
                null,
                2
              ),
            },
          ],
        });
      }

      return jsonRpcError(id, -32601, `Unknown tool: ${toolName}`);
    } catch (err) {
      return jsonRpcResult(id, {
        isError: true,
        content: [
          {
            type: "text",
            text: err instanceof Error ? err.message : "Tool execution failed",
          },
        ],
      });
    }
  }

  return jsonRpcError(id, -32601, `Method not found: ${method}`);
}
