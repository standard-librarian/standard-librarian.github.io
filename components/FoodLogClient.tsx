"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { copyTextReliably } from "@/lib/clipboard";

export function CopyLinkButton({ path, label = "Share" }: { path: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  async function onCopy() {
    const url = `https://mdht.me${path}`;

    // On touch mobile devices, trigger native OS share sheet when available (including via parent mdht.me shell)
    const isCoarse =
      typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches;
    if (isCoarse) {
      if (typeof window !== "undefined" && window.self !== window.top) {
        try {
          window.parent.postMessage(
            { type: "mdht:share", url, title: document.title || "mdht.me" },
            "*"
          );
        } catch {
          // fall through to copy
        }
      } else if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        try {
          await navigator.share({ title: document.title || "mdht.me", url });
          return;
        } catch {
          // user cancelled or unsupported -> fall back to clipboard
        }
      }
    }

    const ok = await copyTextReliably(url);
    setCopied(ok);
    if (ok) setTimeout(() => setCopied(false), 1800);
  }

  return (
    <>
      <button type="button" className="fl-btn" onClick={onCopy} title={`Share https://mdht.me${path}`}>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
          <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
        </svg>
        {copied ? "Copied ✓" : label}
      </button>
      {copied && <div className="fl-toast">Copied https://mdht.me{path}</div>}
    </>
  );
}

export function DateJumpInput({ currentDate }: { currentDate: string }) {
  const router = useRouter();
  const [val, setVal] = useState(currentDate);

  function onChange(next: string) {
    setVal(next);
    if (/^\d{4}-\d{2}-\d{2}$/.test(next)) {
      const [y, m, d] = next.split("-");
      router.push(`/${y}/${m}/${d}`);
    }
  }

  return (
    <input
      type="date"
      className="fl-date-input"
      value={val}
      onChange={(e) => onChange(e.target.value)}
      aria-label="Jump to date"
    />
  );
}
