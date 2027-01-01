<script lang="ts">
  import { copyTextReliably } from "@/lib/clipboard";

  let copied = $state(false);
  const cmd = "claude mcp add --transport http mdht https://mdht.me/api/mcp";

  async function onCopy() {
    const ok = await copyTextReliably(cmd);
    if (ok) {
      copied = true;
      setTimeout(() => { copied = false; }, 1800);
    }
  }
</script>

<div
  style="margin-top:20px;display:inline-flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;max-width:100%;padding:8px 12px;border-radius:10px;background:var(--surface);border:1px solid var(--line-strong);font-size:0.8rem;"
>
  <span style="display:inline-flex;align-items:center;gap:8px;min-width:0;">
    <span style="color:#4ade80;font-weight:600;">MCP</span>
    <code style="color:var(--muted);font-family:monospace;word-break:break-all;">https://mdht.me/api/mcp</code>
  </span>
  <button
    type="button"
    onclick={onCopy}
    style="background:var(--surface-2);color:var(--ink);border:1px solid var(--line-strong);border-radius:6px;padding:4px 10px;font-size:0.75rem;cursor:pointer;font-family:inherit;white-space:nowrap;"
  >
    {copied ? "Copied CLI ✓" : "Copy Claude cmd"}
  </button>
</div>
