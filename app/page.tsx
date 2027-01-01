import Link from "next/link";
import { getPostSummaries } from "@/lib/posts";
import { InteractiveTerminal } from "@/components/InteractiveTerminal";
import { McpQuickCopy } from "@/components/McpQuickCopy";

const terminalCommands: Record<string, string> = {
  whoami:
    "Mdht — senior backend & AI systems engineer, occasional writer.",
  "cat about.txt":
    "I build Go microservices, deterministic AI agents & MCP servers,\nread old books, and write interactive explainers.",
  "curl -s mdht.me/api/mcp | jq .tools":
    "get_profile_and_resume   search_writing   read_post\nget_oss_projects   estimate_consulting_sprint   submit_project_inquiry",
  "echo $STACK":
    "Go, TypeScript, Postgres, Redis, RabbitMQ, MCP",
};

const featuredSystems = [
  {
    name: "sftpgo-manager",
    tag: "Go · Cloud Savings",
    desc: "Self-hosted multi-tenant SFTP replacing AWS Transfer Family ($0.30/GB eliminated).",
    href: "https://github.com/standard-librarian/sftpgo-manager",
  },
  {
    name: "shapeshifter",
    tag: "Go · HTTP Contracts",
    desc: "Versioned JSON HTTP contract middleware for Echo, Gin, Chi, and Fiber.",
    href: "https://github.com/standard-librarian/shapeshifter",
  },
  {
    name: "rabbitmq-super-stream",
    tag: "PHP + Go Sidecar",
    desc: "Zero-downtime RabbitMQ Super Streams bridge published on Packagist.",
    href: "https://github.com/standard-librarian/rabbitmq-super-stream",
  },
  {
    name: "context-engineer",
    tag: "AI · Knowledge Graph",
    desc: "Local-first organizational knowledge graph and hybrid semantic search.",
    href: "https://github.com/standard-librarian/context-engineer",
  },
];

export const revalidate = 300;

export default async function HomePage() {
  const posts = (await getPostSummaries()).slice(0, 3);

  return (
    <>
      <section className="hero">
        <div className="container reveal">
          <div className="hero-split">
            <div>
              <Link
                href="/hire"
                className="tag"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  marginBottom: 14,
                  borderColor: "rgba(34, 197, 94, 0.45)",
                  color: "#4ade80",
                  background: "rgba(34, 197, 94, 0.08)",
                }}
              >
                ● Available for Go &amp; AI/MCP Sprints →
              </Link>
              <h1 className="hero-title">Mdht</h1>
              <p className="hero-lead">
                Senior backend &amp; AI systems engineer. I build Go backends, custom MCP servers,
                and interactive explainers about what I learn.
              </p>
              <div className="hero-cta">
                <Link className="btn primary" href="/posts">
                  Read the notes
                </Link>
                <Link className="btn ghost" href="/hire">
                  Hire / Consulting
                </Link>
                <Link className="btn ghost" href="/oss">
                  Open Source
                </Link>
              </div>
              <McpQuickCopy />
            </div>
            <div className="hero-terminal-col">
              <InteractiveTerminal commands={terminalCommands} autoplay />
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="reveal delay-1">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12, marginBottom: 18 }}>
              <h2 className="section-title" style={{ margin: 0 }}>Writing</h2>
              <Link href="/posts" style={{ fontSize: "0.86rem", color: "var(--muted)" }}>
                All posts →
              </Link>
            </div>
            <div className="post-list">
              {posts.map((post) => (
                <div key={post.slug} className="post-list-item">
                  <Link className="post-list-item-link" href={`/posts/${post.slug}`}>
                    <div className="post-list-item-header">
                      <span className="post-list-title">{post.title}</span>
                      <span className="post-list-date">
                        {new Date(post.date).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                    </div>
                    <p className="post-list-summary">{post.summary}</p>
                  </Link>
                  <div className="tag-row">
                    {post.tags.map((tag) => (
                      <Link key={tag} href={`/posts?tag=${tag}`} className="tag">
                        #{tag}
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="reveal delay-1" style={{ marginTop: 64 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12, marginBottom: 18 }}>
              <h2 className="section-title" style={{ margin: 0 }}>Selected Systems &amp; OSS</h2>
              <Link href="/oss" style={{ fontSize: "0.86rem", color: "var(--muted)" }}>
                GitHub activity →
              </Link>
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                gap: 14,
              }}
            >
              {featuredSystems.map((item) => (
                <a
                  key={item.name}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: "block",
                    background: "var(--surface)",
                    border: "1px solid var(--line)",
                    borderRadius: 12,
                    padding: "18px 20px",
                    transition: "border-color 0.15s ease",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 8 }}>
                    <span style={{ fontWeight: 600 }}>{item.name} ↗</span>
                    <span style={{ fontSize: "0.74rem", color: "var(--muted)" }}>{item.tag}</span>
                  </div>
                  <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--muted)", lineHeight: 1.55 }}>
                    {item.desc}
                  </p>
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
