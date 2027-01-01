/**
 * Bulletproof clipboard copy that works on top-level origins AND inside cross-origin iframes (mdht.me).
 */
export async function copyTextReliably(text: string): Promise<boolean> {
  // 1. Standard Clipboard API
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Often blocked inside cross-origin iframe without allow="clipboard-write"
    }
  }

  // 2. Legacy execCommand fallback (works inside many iframes on user gesture)
  if (typeof document !== "undefined") {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-9999px";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      if (ok) return true;
    } catch {
      // continue to parent bridge
    }
  }

  // 3. Ask parent mdht.me shell to copy on our behalf
  if (typeof window !== "undefined" && window.self !== window.top) {
    try {
      window.parent.postMessage({ type: "mdht:copy", text }, "*");
      return true;
    } catch {
      // ignore
    }
  }

  return false;
}
