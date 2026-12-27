"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function CopyLinkButton({ path, label = "Share" }: { path: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  async function onCopy() {
    const url = `https://mdht.me${path}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <>
      <button type="button" className="fl-btn" onClick={onCopy} title={`Copy https://mdht.me${path}`}>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
          <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
        </svg>
        {copied ? "Copied" : label}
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
