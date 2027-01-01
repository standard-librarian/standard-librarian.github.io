"use client";

import { useState } from "react";
import { copyTextReliably } from "@/lib/clipboard";
import "./post-article.css";

type ShareButtonsProps = {
  title: string;
  url: string;
};

export function ShareButtons({ title, url }: ShareButtonsProps) {
  const [copied, setCopied] = useState(false);
  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title);

  async function handleCopy() {
    const ok = await copyTextReliably(url);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  }

  return (
    <div className="share-buttons" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
      <button type="button" onClick={handleCopy} className="share-btn">
        {copied ? "Link copied ✓" : "Copy link"}
      </button>
      <a
        href={`https://x.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        className="share-btn"
      >
        Share on X
      </a>
      <a
        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        className="share-btn"
      >
        LinkedIn
      </a>
    </div>
  );
}
