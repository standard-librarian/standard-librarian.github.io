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

function isPrefetchablePath(href: string): boolean {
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
 * Invisible sub-10ms performance & offline-first engine:
 * 1. Registers /sw.js for local Cache Storage SWR + offline browsing.
 * 2. Idle pre-warms all core routes into both Next.js RSC memory & SW Cache Storage.
 * 3. Intent-predictive prefetch on pointer hover (40ms) and touchstart (~100ms before click).
 * 4. Silently refreshes the active route if background SWR detects a newer ETag.
 * 5. Exposes window.__mdhtPerf() in DevTools Console to inspect cache & timing metrics.
 */
export function InstantEngine() {
  const router = useRouter();
  const pathname = usePathname();
  const prefetchedRef = useRef<Set<string>>(new Set());
  const pathnameRef = useRef(pathname);
  pathnameRef.current = pathname;

  useEffect(() => {
    if (typeof window === "undefined") return;

    const prefetchRoute = (path: string) => {
      if (!isPrefetchablePath(path) || prefetchedRef.current.has(path)) return;
      prefetchedRef.current.add(path);
      try {
        router.prefetch(path);
      } catch {
        // ignore prefetch errors
      }
    };

    // 1. Register Service Worker for offline-first SWR caching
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
              setTimeout(warmSw, 1200);
            } else {
              navigator.serviceWorker.ready.then(() => setTimeout(warmSw, 1200));
            }
          }
        })
        .catch(() => {
          // ignore SW registration failure in restricted environments
        });
    }

    // 2. Listen for background SWR freshness updates
    const onSwMessage = (event: MessageEvent) => {
      const data = event.data as { type?: string; path?: string } | null;
      if (!data || data.type !== "mdht:sw-updated") return;
      if (data.path !== pathnameRef.current) return;
      // Don't disrupt active form input
      const activeTag = document.activeElement?.tagName;
      if (activeTag === "INPUT" || activeTag === "TEXTAREA" || activeTag === "SELECT") return;
      router.refresh();
    };
    navigator.serviceWorker?.addEventListener("message", onSwMessage);

    // 3. Idle-warm Next.js in-memory RSC cache for core navigation routes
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
        idleHandle = ric(warmRouter, { timeout: 2000 });
      } else {
        idleHandle = window.setTimeout(warmRouter, 900);
      }
    }

    // 4. Intent-predictive prefetch on hover (40ms) and touchstart (~100ms before click)
    let hoverTimer: number | null = null;
    const resolveHref = (target: EventTarget | null): string | null => {
      if (!(target instanceof Element)) return null;
      const anchor = target.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return null;
      if (anchor.target && anchor.target !== "_self") return null;
      if (anchor.origin !== window.location.origin) return null;
      const path = anchor.pathname + anchor.search;
      return isPrefetchablePath(path) ? path : null;
    };

    const onPointerOver = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !shouldPrewarm()) return;
      const path = resolveHref(e.target);
      if (!path || prefetchedRef.current.has(path)) return;
      if (hoverTimer) window.clearTimeout(hoverTimer);
      hoverTimer = window.setTimeout(() => {
        prefetchRoute(path);
        const worker = swReg?.active || navigator.serviceWorker?.controller;
        worker?.postMessage({ type: "PREWARM", urls: [path] });
      }, 40);
    };

    const onTouchStart = (e: TouchEvent) => {
      if (!shouldPrewarm()) return;
      const path = resolveHref(e.target);
      if (path) prefetchRoute(path);
    };

    document.addEventListener("pointerover", onPointerOver, { passive: true });
    document.addEventListener("touchstart", onTouchStart, { passive: true });

    // 5. DevTools diagnostic helper: window.__mdhtPerf()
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
          setTimeout(() => resolve(null), 1000);
          worker.postMessage({ type: "STATS" }, [ch.port2]);
        });
      }
      return {
        prerendered: Boolean(nav && (nav.activationStart ?? 0) > 0),
        ttfbMs: nav ? Math.round(nav.responseStart - nav.requestStart) : null,
        domInteractiveMs: nav ? Math.round(nav.domInteractive) : null,
        rscPrefetchedCount: prefetchedRef.current.size,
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
      document.removeEventListener("pointerover", onPointerOver);
      document.removeEventListener("touchstart", onTouchStart);
      navigator.serviceWorker?.removeEventListener("message", onSwMessage);
    };
  }, [router]);

  return null;
}
