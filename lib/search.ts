import { getPostSummaries } from "@/lib/posts";

export type SearchItem = {
  id: string;
  title: string;
  summary?: string;
  type: "post" | "page";
  url: string;
  date?: string;
  tags?: string[];
};

export async function getSearchItems(): Promise<SearchItem[]> {
  const posts = (await getPostSummaries()).map((post) => ({
    id: `post:${post.slug}`,
    title: post.title,
    summary: post.summary,
    type: "post" as const,
    url: `/posts/${post.slug}`,
    date: post.date,
    tags: post.tags,
  }));

  const pages: SearchItem[] = [
    {
      id: "page:hire",
      title: "Hire Me — Consulting",
      summary: "Production Go backends, AI agents, custom MCP servers, and SFTPGo migrations.",
      type: "page",
      url: "/hire",
    },
    {
      id: "page:resume",
      title: "Resume",
      summary: "Experience, projects, education, and print-ready PDF view.",
      type: "page",
      url: "/resume",
    },
    {
      id: "page:oss",
      title: "Open Source (OSS)",
      summary: "Featured repositories and GitHub pull request activity.",
      type: "page",
      url: "/oss",
    },
    {
      id: "page:mcp",
      title: "MCP Server (/api/mcp)",
      summary: "Live public Streamable HTTP Model Context Protocol endpoint for Claude & Cursor.",
      type: "page",
      url: "/api/mcp",
    },
    {
      id: "page:posts",
      title: "All posts",
      summary: "Browse every blog post.",
      type: "page",
      url: "/posts",
    },
    {
      id: "page:about",
      title: "About",
      summary: "Background and focus areas.",
      type: "page",
      url: "/about",
    },
    {
      id: "page:now",
      title: "Now",
      summary: "Current focus and priorities.",
      type: "page",
      url: "/now",
    },
    {
      id: "page:foods",
      title: "Foods",
      summary: "Latest 7 days of food logs and personal pantry database.",
      type: "page",
      url: "/foods",
    },
    {
      id: "page:foods-latest",
      title: "Latest 7 days (Food log)",
      summary: "Shareable rolling 7-day nutrition log.",
      type: "page",
      url: "/foods/latest",
    },
    {
      id: "page:days",
      title: "Daily food archive",
      summary: "Day-by-day food log archive.",
      type: "page",
      url: "/days",
    },
    {
      id: "page:weight",
      title: "Weight progress",
      summary: "Relative weight-loss progress, pace, and trend replay.",
      type: "page",
      url: "/weight",
    },
  ];

  return [...posts, ...pages];
}
