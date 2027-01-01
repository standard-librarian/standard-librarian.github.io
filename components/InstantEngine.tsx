"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";

const CORE_ROUTES = [
  "/",
  "/posts",
  "/foods",
  "/foods/latest",
  "/days",
  "/weight",
  "/weight/avg-dieter",
  "/oss",
  "/about",
  "/resume",
  "/hire",
];

const CORE_APIS = ["/api/search", "/api/weights"];

interface NetworkInformationLike {
  saveData?: boolean;
  effectiveType?: string;
}

function shouldPrewarm(): boolean {
  if (typeof navigator === "undefined") return false;
  const conn = (navigator as Navigator & { connection?: NetworkInformationLike }).connection;
  if (conn?.saveData) return false;
  if (conn?.effectiveType === "slow-2g" || conn?.effectiveType === "2g") return false;
  return true;
}

function isSafeInternalPath(href: string): boolean {
  if (!href.startsWith("/") || href.startsWith("//")) return false;
  if (
    href.startsWith("/admin") ||
    href.startsWith("/days/ingest") ||
    href.startsWith("/api/")
  ) {
    return false;
  }
  return true;
}

/**
 * Invisible sub-millisecond navigation & offline-first engine:
 * 1. Registers /sw.js v2 (partitioned Cache Storage + Navigation Preload + FNV-1a RSC diff).
 * 2. Idle pre-warms all core routes into Next.js RSC memory AND SW offline Cache Storage.
 * 3. Intent-predictive prefetch on hover (35ms) and touchstart (~100ms before tap).
 * 4. Negative-latency Mousedown Navigation: starts SPA transition on mouse press (~100ms before click release).
 * 5. Cross-tab BroadcastChannel("mdht-sync") + SW freshness auto-refresh (debounced, never disrupts input).
 * 6. Exposes window.__mdhtPerf() in DevTools Console.
 */
export function InstantEngine() {
  const router = useRouter();
  const pathname = usePathname();
  const prefetchedRef = useRef<Set<string>>(new Set());
  const pathnameRef = useRef(pathname);
  const lastRefreshRef = useRef<{ path: string; at: number }>({ path: "", at: 0 });
  const mousedownNavRef = useRef<{ href: string; at: number } | null>(null);
  pathnameRef.current = pathname;

  useEffect(() => {
    if (typeof window === "undefined") return;

    const prefetchRoute = (path: string) => {
      if (!isSafeInternalPath(path) || prefetchedRef.current.has(path)) return;
      prefetchedRef.current.add(path);
      try {
        router.prefetch(path);
      } catch {
        // ignore prefetch errors
      }
    };

    const safeRefresh = (targetPath?: string) => {
      if (targetPath && targetPath !== pathnameRef.current) return;
      const activeTag = document.activeElement?.tagName;
      if (activeTag === "INPUT" || activeTag === "TEXTAREA" || activeTag === "SELECT") return;
      const now = Date.now();
      if (
        lastRefreshRef.current.path === pathnameRef.current &&
        now - lastRefreshRef.current.at < 1500
      ) {
        return;
      }
      lastRefreshRef.current = { path: pathnameRef.current, at: now };
      router.refresh();
    };

    // 1. Register Service Worker v2
    let swReg: ServiceWorkerRegistration | null = null;
    if ("serviceWorker" in navigator && window.location.protocol === "https:") {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/", updateViaCache: "none" })
        .then((reg) => {
          swReg = reg;
          if (shouldPrewarm()) {
            const warmSw = () => {
              const worker = reg.active || navigator.serviceWorker.controller;
              worker?.postMessage({
                type: "PREWARM",
                urls: [...CORE_ROUTES, ...CORE_APIS],
              });
            };
            if (reg.active) {
              window.setTimeout(warmSw, 1000);
            } else {
              navigator.serviceWorker.ready.then(() => window.setTimeout(warmSw, 1000));
            }
          }
        })
        .catch(() => {
          // ignore restricted environments
        });
    }

    // 2. Listen for SW background freshness diffs (HTML + RSC!)
    const onSwMessage = (event: MessageEvent) => {
      const data = event.data as { type?: string; path?: string } | null;
      if (!data || data.type !== "mdht:sw-updated") return;
      safeRefresh(data.path);
    };
    navigator.serviceWorker?.addEventListener("message", onSwMessage);

    // 3. Cross-tab instant mutation sync (e.g. saving in /days/ingest refreshes open /foods tabs immediately)
    let syncChannel: BroadcastChannel | null = null;
    if ("BroadcastChannel" in window) {
      try {
        syncChannel = new BroadcastChannel("mdht-sync");
        syncChannel.onmessage = (ev: MessageEvent) => {
          const msg = ev.data as { type?: string } | null;
          if (!msg) return;
          if (msg.type === "food-updated") {
            prefetchedRef.current.clear();
            const p = pathnameRef.current;
            if (
              p.startsWith("/foods") ||
              p.startsWith("/days") ||
              p.startsWith("/this-week") ||
              p.startsWith("/last-week") ||
              /^\/\d{4}\/\d{2}\/\d{2}/.test(p)
            ) {
              safeRefresh();
            }
          }
        };
      } catch {
        // ignore if blocked
      }
    }

    // 4. Idle-warm Next.js in-memory RSC cache for core navigation routes
    let idleHandle: number | null = null;
    if (shouldPrewarm()) {
      const warmRouter = () => {
        for (const route of CORE_ROUTES) {
          if (route !== pathnameRef.current) prefetchRoute(route);
        }
      };
      const ric = (
        window as Window & {
          requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
        }
      ).requestIdleCallback;
      if (typeof ric === "function") {
        idleHandle = ric(warmRouter, { timeout: 1800 });
      } else {
        idleHandle = window.setTimeout(warmRouter, 800);
      }
    }

    const resolveAnchor = (target: EventTarget | null): { anchor: HTMLAnchorElement; path: string } | null => {
      if (!(target instanceof Element)) return null;
      const anchor = target.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return null;
      if (anchor.hasAttribute("download")) return null;
      if (anchor.target && anchor.target !== "_self") return null;
      if (anchor.origin !== window.location.origin) return null;
      // Skip same-page hash-only jumps
      if (
        anchor.pathname === window.location.pathname &&
        anchor.search === window.location.search &&
        anchor.hash
      ) {
        return null;
      }
      const path = anchor.pathname + anchor.search + anchor.hash;
      return isSafeInternalPath(path) ? { anchor, path } : null;
    };

    // 5. Intent-predictive prefetch on hover (35ms) and touchstart (~100ms before tap)
    let hoverTimer: number | null = null;
    const onPointerOver = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !shouldPrewarm()) return;
      const hit = resolveAnchor(e.target);
      if (!hit || prefetchedRef.current.has(hit.path)) return;
      if (hoverTimer) window.clearTimeout(hoverTimer);
      hoverTimer = window.setTimeout(() => {
        prefetchRoute(hit.path);
        const worker = swReg?.active || navigator.serviceWorker?.controller;
        worker?.postMessage({ type: "PREWARM", urls: [hit.anchor.pathname] });
      }, 35);
    };

    const onTouchStart = (e: TouchEvent) => {
      if (!shouldPrewarm()) return;
      const hit = resolveAnchor(e.target);
      if (hit) prefetchRoute(hit.path);
    };

    // 6. Negative-latency Mousedown Navigation (~100ms head-start before click release!)
    const onMouseDown = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (e.defaultPrevented) return;
      const hit = resolveAnchor(e.target);
      if (!hit) return;
      if (hit.anchor.pathname + hit.anchor.search === window.location.pathname + window.location.search) {
        return;
      }
      mousedownNavRef.current = { href: hit.path, at: Date.now() };
      router.push(hit.path);
    };

    const onClickCapture = (e: MouseEvent) => {
      const pending = mousedownNavRef.current;
      if (!pending) return;
      mousedownNavRef.current = null;
      if (Date.now() - pending.at > 600) return;
      const hit = resolveAnchor(e.target);
      if (hit && hit.path === pending.href) {
        e.preventDefault();
      }
    };

    document.addEventListener("pointerover", onPointerOver, { passive: true });
    document.addEventListener("touchstart", onTouchStart, { passive: true });
    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("click", onClickCapture, true);

    // 7. DevTools diagnostic helper: window.__mdhtPerf()
    const win = window as unknown as {
      __mdhtPerf?: () => Promise<Record<string, unknown>>;
    };
    win.__mdhtPerf = async () => {
      const nav = performance.getEntriesByType("navigation")[0] as
        | (PerformanceNavigationTiming & { activationStart?: number })
        | undefined;
      let swStats: unknown = null;
      const worker = swReg?.active || navigator.serviceWorker?.controller;
      if (worker) {
        swStats = await new Promise((resolve) => {
          const ch = new MessageChannel();
          ch.port1.onmessage = (ev) => resolve(ev.data);
          window.setTimeout(() => resolve(null), 1000);
          worker.postMessage({ type: "STATS" }, [ch.port2]);
        });
      }
      return {
        prerendered: Boolean(nav && (nav.activationStart ?? 0) > 0),
        ttfbMs: nav ? Math.round(nav.responseStart - nav.requestStart) : null,
        domInteractiveMs: nav ? Math.round(nav.domInteractive) : null,
        rscPrefetchedCount: prefetchedRef.current.size,
        mousedownNav: true,
        sw: swStats,
      };
    };

    return () => {
      if (hoverTimer) window.clearTimeout(hoverTimer);
      if (idleHandle !== null) {
        const cic = (
          window as Window & { cancelIdleCallback?: (id: number) => void }
        ).cancelIdleCallback;
        if (typeof cic === "function") {
          cic(idleHandle);
        } else {
          window.clearTimeout(idleHandle);
        }
      }
      syncChannel?.close();
      document.removeEventListener("pointerover", onPointerOver);
      document.removeEventListener("touchstart", onTouchStart);
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("click", onClickCapture, true);
      navigator.serviceWorker?.removeEventListener("message", onSwMessage);
    };
  }, [router]);

  return null;
}
