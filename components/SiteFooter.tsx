import Link from "next/link";
import { site } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div>
          <p className="footer-title">{site.title}</p>
          <p className="footer-copy">Backend, AI systems &amp; open-source engineering notes.</p>
        </div>
        <div className="footer-links" style={{ flexWrap: "wrap" }}>
          <Link href="/hire">Hire</Link>
          <a href="/api/mcp">MCP</a>
          <a href="/llms.txt">llms.txt</a>
          <a href="/rss.xml">RSS</a>
          <a href={site.socials.github} target="_blank" rel="noopener noreferrer">GitHub</a>
          <a href={site.socials.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a>
        </div>
      </div>
    </footer>
  );
}
