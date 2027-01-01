import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeRaw from "rehype-raw";
import rehypeSlug from "rehype-slug";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import rehypeHighlight from "rehype-highlight";
import rehypeStringify from "rehype-stringify";
import hljs from "highlight.js";

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Pure server-side Markdown/MDX HTML renderer:
 * - Zero React & zero highlight.js shipped to the browser!
 * - Renders fenced code blocks with copy button headers, Mermaid placeholders for client hydration,
 *   and handles legacy MDX components (<CodeSnippet>, <Split>, <MdhtHero>) gracefully.
 */
export async function renderMarkdownToHtml(source: string): Promise<{
  html: string;
  hasMermaid: boolean;
}> {
  let md = source;
  let hasMermaid = false;

  // Replace ```mermaid ... ``` blocks with clean hydration containers before rehype-highlight touches them
  md = md.replace(/```mermaid\s*\n([\s\S]*?)```/g, (_match, chart: string) => {
    hasMermaid = true;
    const encoded = Buffer.from(chart.trim(), "utf-8").toString("base64");
    return `<div class="mermaid-block" data-mermaid-b64="${encoded}"><div class="mermaid-placeholder" style="display:grid;place-items:center;color:var(--muted);font-size:0.78rem;">Rendering diagram…</div></div>`;
  });

  // Replace <CodeSnippet lang="..." code={`...`} /> or <CodeSnippet lang="...">...</CodeSnippet>
  md = md.replace(
    /<CodeSnippet\s+lang="([^"]+)"\s+code=\{`([\s\S]*?)`\}\s*\/>/g,
    (_m, lang: string, code: string) => {
      const trimmed = code.trim();
      let highlighted: string;
      try {
        highlighted = hljs.highlight(trimmed, { language: lang }).value;
      } catch {
        highlighted = escapeHtml(trimmed);
      }
      return `<div class="code-block"><div class="code-block-header"><span class="code-lang">${escapeHtml(lang)}</span><button type="button" class="copy-btn" data-copy-code="1">Copy</button></div><pre class="mdx-pre"><code class="hljs language-${escapeHtml(lang)}">${highlighted}</code></pre></div>`;
    }
  );

  // Replace <Split> wrapper with div.split
  md = md.replace(/<Split\b[^>]*>/g, '<div class="split">').replace(/<\/Split>/g, "</div>");

  // Replace <MdhtHero /> with semantic portrait slot
  md = md.replace(
    /<MdhtHero\s*\/>/g,
    `<div class="mdht-hero"><div class="mdht-hero-text"><p>I&apos;m Mdht. I build software, think about math, read old books, and occasionally write things worth reading. My interests don&apos;t fit neatly into one box — which is probably why I have a blog instead of a LinkedIn summary.</p><p>By day I work on backend systems and developer platforms, mostly in Go. By night (and honestly also by day) I fall down rabbit holes: category theory, classical Islamic logic texts, array languages, AI agents that actually work. This blog is the place where all of that leaks out.</p></div><div data-mdht-portrait-slot="1"></div></div>`
  );

  const file = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeRaw)
    .use(rehypeSlug)
    .use(rehypeAutolinkHeadings, { behavior: "wrap" })
    .use(rehypeHighlight, { detect: false, ignoreMissing: true })
    .use(rehypeStringify, { allowDangerousHtml: true })
    .process(md);

  let html = String(file);

  // Apply mdx-* styling classes to standard rendered elements
  html = html
    .replace(/<h1>/g, '<h1 class="mdx-h1">')
    .replace(/<h1 /g, '<h1 class="mdx-h1" ')
    .replace(/<h2>/g, '<h2 class="mdx-h2">')
    .replace(/<h2 /g, '<h2 class="mdx-h2" ')
    .replace(/<h3>/g, '<h3 class="mdx-h3">')
    .replace(/<h3 /g, '<h3 class="mdx-h3" ')
    .replace(/<p>/g, '<p class="mdx-p">')
    .replace(/<ul>/g, '<ul class="mdx-ul">')
    .replace(/<ol>/g, '<ol class="mdx-ol">')
    .replace(/<li>/g, '<li class="mdx-li">')
    .replace(/<blockquote>/g, '<blockquote class="mdx-quote">')
    .replace(/<hr\s*\/?>/g, '<hr class="mdx-hr" />')
    .replace(/<table>/g, '<div class="mdx-table-wrap"><table class="mdx-table">')
    .replace(/<\/table>/g, "</table></div>");

  // Wrap standard <pre><code class="hljs language-X"> blocks with copy header
  html = html.replace(
    /<pre><code class="([^"]*language-(\w+)[^"]*)">([\s\S]*?)<\/code><\/pre>/g,
    (_m, cls: string, lang: string, body: string) =>
      `<div class="code-block"><div class="code-block-header"><span class="code-lang">${escapeHtml(lang)}</span><button type="button" class="copy-btn" data-copy-code="1">Copy</button></div><pre class="mdx-pre"><code class="${cls}">${body}</code></pre></div>`
  );

  return { html, hasMermaid };
}
