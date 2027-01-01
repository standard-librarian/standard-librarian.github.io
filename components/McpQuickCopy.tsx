"use client";

import { useState } from "react";
import { copyTextReliably } from "@/lib/clipboard";

export function McpQuickCopy() {
  const [copied, setCopied] = useState(false);
  const cmd = "claude mcp add --transport http mdht https://mdht.me/api/mcp";

  async function onCopy() {
    const ok = await copyTextReliably(cmd);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  }

  return (
    <div
      style={{
        marginTop: 20,
        display: "inline-flex",
        alignItems: "center",
        gap: 10,
        flexWrap: "wrap",
        padding: "7px 12px",
        borderRadius: 10,
        background: "var(--surface)",
        border: "1px solid var(--line-strong)",
        fontSize: "0.8rem",
      }}
    >
      <span style={{ color: "#4ade80", fontWeight: 600 }}>MCP</span>
      <code style={{ color: "var(--muted)", fontFamily: "monospace" }}>https://mdht.me/api/mcp</code>
      <button
        type="button"
        onClick={onCopy}
        style={{
          background: "var(--surface-2)",
          color: "var(--ink)",
          border: "1px solid var(--line-strong)",
          borderRadius: 6,
          padding: "3px 8px",
          fontSize: "0.75rem",
          cursor: "pointer",
          fontFamily: "inherit",
        }}
      >
        {copied ? "Copied CLI ✓" : "Copy Claude cmd"}
      </button>
    </div>
  );
}
