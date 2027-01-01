import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { APIContext } from "astro";
import { createAdminSessionToken, verifyAdminSessionToken } from "@/lib/auth";
import { GET as getMcpInfo, POST as postMcp } from "@/src/pages/api/mcp";
import { GET as getCronGithub } from "@/src/pages/api/cron/github";
import { POST as postReaction } from "@/src/pages/api/reactions/[slug]";
import { POST as postWidget } from "@/src/pages/api/widgets/index";
import { POST as postInquiry } from "@/src/pages/api/inquiries";
import { ensureInquiriesSchema, ensureSchema, getDb } from "@/lib/db";

const adminPassword = "super-secret-admin-pw";

function ctx(request: Request, params: Record<string, string> = {}): APIContext {
  return {
    request,
    url: new URL(request.url),
    params,
  } as unknown as APIContext;
}

beforeEach(() => {
  process.env.ADMIN_PASSWORD = adminPassword;
  process.env.CRON_SECRET = "cron-secret-123";
});

afterEach(async () => {
  if (!process.env.TURSO_DATABASE_URL) return;
  await ensureInquiriesSchema();
  await getDb().execute("DELETE FROM inquiries WHERE contact LIKE '%@test-mcp.local'");
});

describe("signed admin sessions & API hardening", () => {
  it("verifies signed tokens and rejects raw plaintext password cookies", async () => {
    const token = await createAdminSessionToken(adminPassword);
    expect(token.startsWith("v1.")).toBe(true);
    expect(token).not.toContain(adminPassword);
    expect(await verifyAdminSessionToken(token, adminPassword)).toBe(true);
    expect(await verifyAdminSessionToken(adminPassword, adminPassword)).toBe(false);
    expect(await verifyAdminSessionToken("v1.bad", adminPassword)).toBe(false);
  });

  it("blocks spoofed x-vercel-cron header on /api/cron/github", async () => {
    const res = await getCronGithub(
      ctx(
        new Request("http://localhost/api/cron/github", {
          headers: { "x-vercel-cron": "1" },
        })
      )
    );
    expect(res.status).toBe(401);
  });

  it("rejects non-emoji or non-existent post slugs on /api/reactions/[slug]", async () => {
    const badEmoji = await postReaction(
      ctx(
        new Request("http://localhost/api/reactions/nonexistent", {
          method: "POST",
          body: JSON.stringify({ emoji: "<script>", delta: 1 }),
        }),
        { slug: "nonexistent" }
      )
    );
    expect(badEmoji.status).toBe(400);

    await ensureSchema();
    const missingPost = await postReaction(
      ctx(
        new Request("http://localhost/api/reactions/does-not-exist-xyz", {
          method: "POST",
          body: JSON.stringify({ emoji: "🔥", delta: 1 }),
        }),
        { slug: "does-not-exist-xyz" }
      )
    );
    expect(missingPost.status).toBe(404);
  });

  it("enforces id format and 32 KB limit on /api/widgets", async () => {
    const badId = await postWidget(
      ctx(
        new Request("http://localhost/api/widgets", {
          method: "POST",
          body: JSON.stringify({ id: "../evil", name: "Bad", definition: "{}" }),
        })
      )
    );
    expect(badId.status).toBe(400);

    const huge = await postWidget(
      ctx(
        new Request("http://localhost/api/widgets", {
          method: "POST",
          body: JSON.stringify({
            id: "valid-huge-widget",
            name: "Huge",
            definition: JSON.stringify({ pad: "x".repeat(35000) }),
          }),
        })
      )
    );
    expect(huge.status).toBe(413);
  });
});

describe("MCP server (/api/mcp) & lead inquiries", () => {
  it("serves discovery metadata on GET and JSON-RPC initialize + tools/list on POST", async () => {
    const infoRes = await getMcpInfo(ctx(new Request("http://localhost/api/mcp")));
    expect(infoRes.status).toBe(200);
    const info = await infoRes.json();
    expect(info.ok).toBe(true);
    expect(info.endpoint).toBe("https://mdht.me/api/mcp");

    const initRes = await postMcp(
      ctx(
        new Request("http://localhost/api/mcp", {
          method: "POST",
          body: JSON.stringify({
            jsonrpc: "2.0",
            id: 1,
            method: "initialize",
            params: { protocolVersion: "2024-11-05" },
          }),
        })
      )
    );
    const init = await initRes.json();
    expect(init.result.serverInfo.name).toBe("mdht.me");

    const listRes = await postMcp(
      ctx(
        new Request("http://localhost/api/mcp", {
          method: "POST",
          body: JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" }),
        })
      )
    );
    const list = await listRes.json();
    const names = list.result.tools.map((t: { name: string }) => t.name);
    expect(names).toContain("get_profile_and_resume");
    expect(names).toContain("estimate_consulting_sprint");
    expect(names).toContain("submit_project_inquiry");
  });

  it("calculates AWS->SFTPGo ROI savings and preserves weight privacy", async () => {
    const roiRes = await postMcp(
      ctx(
        new Request("http://localhost/api/mcp", {
          method: "POST",
          body: JSON.stringify({
            jsonrpc: "2.0",
            id: 3,
            method: "tools/call",
            params: {
              name: "estimate_consulting_sprint",
              arguments: { track: "sftp-aws-migration", monthly_transfer_gb: 10000, endpoints: 2 },
            },
          }),
        })
      )
    );
    const roi = JSON.parse((await roiRes.json()).result.content[0].text);
    expect(roi.estimated_annual_savings_usd).toBeGreaterThan(15000);

    const wtRes = await postMcp(
      ctx(
        new Request("http://localhost/api/mcp", {
          method: "POST",
          body: JSON.stringify({
            jsonrpc: "2.0",
            id: 4,
            method: "tools/call",
            params: { name: "get_weight_progress", arguments: {} },
          }),
        })
      )
    );
    const wtText = (await wtRes.json()).result.content[0].text;
    expect(wtText).not.toContain("170.1");
    expect(wtText).not.toContain("132.9");
    expect(wtText).toContain("progress_only");
  });

  it("persists valid inquiries via /api/inquiries and ignores honeypot bots", async () => {
    const res = await postInquiry(
      ctx(
        new Request("http://localhost/api/inquiries", {
          method: "POST",
          body: JSON.stringify({
            name: "CTO Tester",
            contact: "cto@test-mcp.local",
            track: "ai-mcp",
            timeline: "This week",
            details: "We need a production OAuth 2.0 PKCE MCP server for internal Postgres.",
          }),
        })
      )
    );
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.id).toMatch(/^inq_/);

    const botRes = await postInquiry(
      ctx(
        new Request("http://localhost/api/inquiries", {
          method: "POST",
          body: JSON.stringify({
            name: "Spammer",
            contact: "spam@test-mcp.local",
            details: "buy cheap links",
            website: "https://spam.example",
          }),
        })
      )
    );
    expect(botRes.status).toBe(201);
    expect((await botRes.json()).id).toBe("accepted");
  });
});
