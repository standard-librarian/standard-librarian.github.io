import hljs from "highlight.js";
import { CopyButton } from "@/components/CopyButton";
import "./post-article.css";

type CodeSnippetProps = {
  code: string;
  lang: string;
};

/**
 * Pure Server Component: runs highlight.js 100% on the server so zero bytes of
 * highlight.js (190+ languages, ~300 KB gzip) ever ship to the browser.
 */
export function CodeSnippet({ code, lang }: CodeSnippetProps) {
  const trimmed = code.trim();
  let html: string;
  try {
    html = hljs.highlight(trimmed, { language: lang }).value;
  } catch {
    html = trimmed
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  return (
    <div className="code-block">
      <div className="code-block-header">
        <span className="code-lang">{lang}</span>
        <CopyButton text={trimmed} label="Copy" />
      </div>
      <pre className="mdx-pre">
        <code
          className={`hljs language-${lang}`}
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </pre>
    </div>
  );
}
