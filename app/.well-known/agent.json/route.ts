import { NextResponse } from "next/server";
import { site } from "@/lib/site";

export const revalidate = 3600;

export async function GET() {
  return NextResponse.json(
    {
      name: "Medhat Mohammed (mdht.me)",
      description:
        "Senior Backend & AI Systems Engineer — Go microservices, deterministic AI agents, custom MCP servers, self-hosted SFTPGo/Keycloak infrastructure.",
      url: site.url,
      version: "1.0.0",
      provider: {
        organization: "Mdht",
        url: site.url,
      },
      capabilities: {
        mcp: {
          transport: "streamable-http",
          endpoint: `${site.url}/api/mcp`,
        },
        llms_txt: `${site.url}/llms.txt`,
        llms_full_txt: `${site.url}/llms-full.txt`,
        rss: `${site.url}/rss.xml`,
      },
      skills: [
        {
          id: "ai-mcp",
          name: "Production AI Agents & Custom MCP Servers",
          description: "Deterministic state machines, OAuth 2.0 PKCE MCP servers, hybrid pgvector search.",
        },
        {
          id: "go-backend",
          name: "Go Microservices, Payments & Developer Platforms",
          description: "Hexagonal Go services, HMAC webhooks, Stripe/KNet/Mada, Kafka & RabbitMQ Super Streams.",
        },
        {
          id: "sftp-aws-migration",
          name: "Cloud Cost Reduction (SFTPGo / Keycloak / K8s)",
          description: "Self-hosted SFTPGo + MinIO replacing AWS Transfer Family and centralized SSO/RBAC.",
        },
      ],
      contact: {
        email: "mdht.muhd@gmail.com",
        hire: `${site.url}/hire`,
        github: site.socials.github,
        linkedin: site.socials.linkedin,
      },
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
        "Access-Control-Allow-Origin": "*",
      },
    }
  );
}
