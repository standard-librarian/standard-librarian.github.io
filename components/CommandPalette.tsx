"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type FuseType from "fuse.js";
import type { SearchItem } from "@/lib/search";

type CommandPaletteProps = {
  items?: SearchItem[];
  defaultOpen?: boolean;
};

const MAX_RESULTS = 8;

const STATIC_PAGES: SearchItem[] = [
  { id: "page:hire", title: "Hire Me — Consulting", summary: "Go backends, AI agents, custom MCP servers & SFTPGo.", type: "page", url: "/hire" },
  { id: "page:resume", title: "Resume", summary: "Experience, projects, and print-ready PDF view.", type: "page", url: "/resume" },
  { id: "page:oss", title: "Open Source (OSS)", summary: "Featured GitHub repos and PR activity.", type: "page", url: "/oss" },
  { id: "page:mcp", title: "MCP Server (/api/mcp)", summary: "Live Streamable HTTP MCP endpoint for agents.", type: "page", url: "/api/mcp" },
  { id: "page:posts", title: "All posts", summary: "Browse every blog post.", type: "page", url: "/posts" },
  { id: "page:foods", title: "Foods", summary: "Latest 7 days of food logs and pantry macros.", type: "page", url: "/foods" },
  { id: "page:foods-latest", title: "Latest 7 days (Food log)", summary: "Shareable rolling 7-day nutrition log.", type: "page", url: "/foods/latest" },
  { id: "page:weight", title: "Weight progress", summary: "Relative weight-loss progress and pace.", type: "page", url: "/weight" },
  { id: "page:days", title: "Daily food archive", summary: "Day-by-day food log archive.", type: "page", url: "/days" },
  { id: "page:about", title: "About", summary: "Background and focus areas.", type: "page", url: "/about" },
  { id: "page:now", title: "Now", summary: "Current focus and priorities.", type: "page", url: "/now" },
];

export function CommandPalette({ items: initialItems, defaultOpen = false }: CommandPaletteProps) {
  const router = useRouter();
  const [open, setOpen] = useState(defaultOpen);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [items, setItems] = useState<SearchItem[]>(initialItems ?? STATIC_PAGES);
  const [fuse, setFuse] = useState<FuseType<SearchItem> | null>(null);
  const fetchedRef = useRef(Boolean(initialItems));

  // Lazily load /api/search + fuse.js ONLY when user actually opens the palette
  useEffect(() => {
    if (!open) return;

    let cancelled = false;

    async function hydrate() {
      let latestItems = items;
      if (!fetchedRef.current) {
        fetchedRef.current = true;
        try {
          const res = await fetch("/api/search");
          if (res.ok) {
            const data = (await res.json()) as { items?: SearchItem[] };
            if (!cancelled && Array.isArray(data.items) && data.items.length > 0) {
              latestItems = data.items;
              setItems(data.items);
            }
          }
        } catch {
          // keep STATIC_PAGES fallback
        }
      }

      const { default: Fuse } = await import("fuse.js");
      if (!cancelled) {
        setFuse(
          new Fuse(latestItems, {
            keys: ["title", "summary", "tags"],
            includeScore: true,
            threshold: 0.35,
          })
        );
      }
    }

    hydrate();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const results = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      return items.slice(0, MAX_RESULTS);
    }
    if (fuse) {
      return fuse.search(trimmed).map((res) => res.item).slice(0, MAX_RESULTS);
    }
    const q = trimmed.toLowerCase();
    return items
      .filter(
        (it) =>
          it.title.toLowerCase().includes(q) ||
          (it.summary && it.summary.toLowerCase().includes(q)) ||
          (it.tags && it.tags.some((t) => t.toLowerCase().includes(q)))
      )
      .slice(0, MAX_RESULTS);
  }, [items, fuse, query]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((prev) => !prev);
        return;
      }

      if (!open) return;

      if (event.key === "Escape") {
        setOpen(false);
      } else if (event.key === "ArrowDown") {
        event.preventDefault();
        if (results.length > 0) {
          setActiveIndex((prev) => Math.min(prev + 1, results.length - 1));
        }
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        if (results.length > 0) {
          setActiveIndex((prev) => Math.max(prev - 1, 0));
        }
      } else if (event.key === "Enter") {
        const selected = results[activeIndex];
        if (selected) {
          setOpen(false);
          router.push(selected.url);
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, results, activeIndex, router]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    function handleOpen() {
      setOpen(true);
    }

    window.addEventListener("cmdk:open", handleOpen);
    return () => window.removeEventListener("cmdk:open", handleOpen);
  }, []);

  if (!open) {
    return null;
  }

  return (
    <div className="cmdk-overlay" onClick={() => setOpen(false)}>
      <div
        className="cmdk"
        role="dialog"
        aria-modal="true"
        aria-label="Search posts and pages"
        onClick={(event) => event.stopPropagation()}
      >
        <input
          className="cmdk-input"
          autoFocus
          placeholder="Search posts and pages..."
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <div className="cmdk-results">
          {results.length === 0 && (
            <div className="cmdk-empty">No matches found.</div>
          )}
          {results.map((item, index) => (
            <button
              key={item.id}
              className={`cmdk-item ${index === activeIndex ? "cmdk-item-active" : ""}`}
              onClick={() => {
                setOpen(false);
                router.push(item.url);
              }}
              type="button"
            >
              <div className="cmdk-item-text">
                <div className="cmdk-title">{item.title}</div>
                {item.summary && <div className="cmdk-meta">{item.summary}</div>}
              </div>
              <span className="cmdk-type">{item.type}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
