import type { APIRoute } from "astro";
import { getPostSummaries } from "@/lib/posts";
import { site } from "@/lib/site";

export const GET: APIRoute = async () => {
  const posts = await getPostSummaries();

  const lines = [
    `# ${site.title}`,
    `> ${site.description}`,
    "",
    "## Agent & Machine Endpoints",
    `- MCP Server (Streamable HTTP JSON-RPC 2.0): ${site.url}/api/mcp`,
    `- A2A Agent Card: ${site.url}/.well-known/agent.json`,
    `- Full Context Feed: ${site.url}/llms-full.txt`,
    `- RSS Feed: ${site.url}/rss.xml`,
    "",
    "## Key Pages",
    `- Home: ${site.url}/`,
    `- Hire / Consulting (Go, AI Agents, Custom MCP Servers): ${site.url}/hire`,
    `- Resume: ${site.url}/resume`,
    `- Open Source (OSS): ${site.url}/oss`,
    `- About: ${site.url}/about`,
    `- Now: ${site.url}/now`,
    `- Weight Progress (relative delta only): ${site.url}/weight`,
    `- Food Log (rolling 7 days): ${site.url}/foods/latest`,
    "",
    "## Blog Posts",
  ];

  for (const post of posts) {
    lines.push(`- [${post.title}](${site.url}/posts/${post.slug})`);
    if (post.summary) lines.push(`  Summary: ${post.summary}`);
  }

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600",
    },
  });
};
