/* eslint-disable no-restricted-globals */
/**
 * mdht.me Offline-First & Sub-10ms Stale-While-Revalidate Service Worker
 *
 * Partitioned Cache Storage prevents Next.js HTML and RSC Flight payloads
 * from ever colliding on the same URL:
 *   - mdht-static-v1 : immutable /_next/static/* & images -> Cache-First (~1ms)
 *   - mdht-html-v1   : document navigations               -> SWR (~2-5ms + bg refresh)
 *   - mdht-rsc-v1    : Next.js RSC Flight requests        -> SWR (~2-5ms + bg refresh)
 *   - mdht-api-v1    : public read-only JSON APIs         -> SWR (~2-5ms + bg refresh)
 *
 * Auth, mutations, /admin, /days/ingest, and ?fresh=1/?auth=1/?full=1 ALWAYS bypass cache.
 */

const VERSION = "v1";
const STATIC_CACHE = `mdht-static-${VERSION}`;
const HTML_CACHE = `mdht-html-${VERSION}`;
const RSC_CACHE = `mdht-rsc-${VERSION}`;
const API_CACHE = `mdht-api-${VERSION}`;
const ALL_CACHES = new Set([STATIC_CACHE, HTML_CACHE, RSC_CACHE, API_CACHE]);

const CORE_PREWARM_PAGES = [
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

const CORE_PREWARM_APIS = [
  "/api/search",
  "/api/weights",
];

function isBypassPath(url) {
  const p = url.pathname;
  if (
    p.startsWith("/admin") ||
    p.startsWith("/days/ingest") ||
    p.startsWith("/api/admin") ||
    p.startsWith("/api/mcp") ||
    p.startsWith("/api/inquiries") ||
    p.startsWith("/api/cron") ||
    p === "/sw.js"
  ) {
    return true;
  }
  const sp = url.searchParams;
  if (sp.get("auth") === "1" || sp.get("fresh") === "1" || sp.get("full") === "1") {
    return true;
  }
  return false;
}

function isStaticAsset(url) {
  const p = url.pathname;
  return (
    p.startsWith("/_next/static/") ||
    p.startsWith("/days/images/") ||
    p.startsWith("/foods/images/") ||
    /\.(?:woff2?|png|jpe?g|webp|avif|svg|ico|css|js)$/i.test(p)
  );
}

function isPublicApi(url) {
  const p = url.pathname;
  return p === "/api/search" || p === "/api/weights" || p === "/api/days";
}

function buildRscCacheKey(request, url) {
  const tree = request.headers.get("next-router-state-tree") || "";
  const prefetch = request.headers.get("next-router-prefetch") || "";
  const seg = request.headers.get("next-router-segment-prefetch") || "";
  const keyUrl = new URL(url.href);
  keyUrl.searchParams.set("__sw_rsc", `${prefetch}|${seg}|${tree.slice(0, 120)}`);
  return new Request(keyUrl.href, { method: "GET" });
}

function notifyClients(message) {
  self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
    for (const client of clients) {
      client.postMessage(message);
    }
  });
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;

  const network = await fetch(request);
  if (network && network.ok && network.type === "basic") {
    cache.put(request, network.clone()).catch(() => {});
  }
  return network;
}

async function staleWhileRevalidate(event, request, cacheName, cacheKey, broadcastPath) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(cacheKey);

  const networkPromise = fetch(request)
    .then(async (fresh) => {
      if (fresh && fresh.ok && fresh.type === "basic") {
        const prevEtag = cached ? cached.headers.get("etag") : null;
        const nextEtag = fresh.headers.get("etag");
        await cache.put(cacheKey, fresh.clone());
        if (cached && broadcastPath && prevEtag && nextEtag && prevEtag !== nextEtag) {
          notifyClients({ type: "mdht:sw-updated", path: broadcastPath });
        }
      }
      return fresh;
    })
    .catch(() => null);

  if (cached) {
    event.waitUntil(networkPromise);
    return cached;
  }

  const net = await networkPromise;
  if (net) return net;

  // Offline fallback for uncached navigation routes
  if (request.mode === "navigate") {
    const htmlCache = await caches.open(HTML_CACHE);
    const home = await htmlCache.match(new Request(`${self.location.origin}/`));
    if (home) return home;
    return new Response(
      "<!doctype html><html><body style='background:#000;color:#fff;font-family:system-ui;padding:40px'><h2>Offline</h2><p>This page wasn’t cached yet. Reconnect once to cache it locally.</p></body></html>",
      { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } }
    );
  }

  return new Response("Offline", { status: 503 });
}

async function prewarmUrls(urls) {
  const htmlCache = await caches.open(HTML_CACHE);
  const apiCache = await caches.open(API_CACHE);

  for (const rawPath of urls) {
    try {
      const url = new URL(rawPath, self.location.origin);
      if (url.origin !== self.location.origin || isBypassPath(url)) continue;

      if (isPublicApi(url)) {
        const existing = await apiCache.match(url.href);
        if (!existing) {
          const res = await fetch(url.href, { credentials: "same-origin" });
          if (res.ok && res.type === "basic") await apiCache.put(url.href, res);
        }
      } else {
        const key = new Request(url.href, { method: "GET" });
        const existing = await htmlCache.match(key);
        if (!existing) {
          const res = await fetch(url.href, {
            credentials: "same-origin",
            headers: { Accept: "text/html" },
          });
          if (res.ok && res.type === "basic") await htmlCache.put(key, res);
        }
      }
    } catch {
      // ignore individual offline/aborted prewarms
    }
  }
}

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(HTML_CACHE).then((cache) =>
      cache.addAll(["/"]).catch(() => {})
    )
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names.filter((n) => n.startsWith("mdht-") && !ALL_CACHES.has(n)).map((n) => caches.delete(n))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener("message", (event) => {
  const data = event.data;
  if (!data || typeof data !== "object") return;

  if (data.type === "PREWARM") {
    const urls = Array.isArray(data.urls)
      ? data.urls
      : [...CORE_PREWARM_PAGES, ...CORE_PREWARM_APIS];
    event.waitUntil(prewarmUrls(urls));
    return;
  }

  if (data.type === "PURGE") {
    event.waitUntil(
      caches.keys().then((names) =>
        Promise.all(names.filter((n) => n.startsWith("mdht-")).map((n) => caches.delete(n)))
      )
    );
    return;
  }

  if (data.type === "STATS" && event.ports && event.ports[0]) {
    event.waitUntil(
      (async () => {
        const stats = {};
        for (const name of ALL_CACHES) {
          const c = await caches.open(name);
          const keys = await c.keys();
          stats[name] = keys.length;
        }
        event.ports[0].postMessage({ version: VERSION, caches: stats });
      })()
    );
  }
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (isBypassPath(url)) return;

  // 1. Immutable Next.js chunks, fonts, and media -> Cache-First (~1ms)
  if (isStaticAsset(url)) {
    event.respondWith(cacheFirst(request, STATIC_CACHE));
    return;
  }

  // 2. Next.js App Router RSC Flight transitions -> isolated SWR cache
  if (request.headers.get("rsc") === "1") {
    const key = buildRscCacheKey(request, url);
    event.respondWith(staleWhileRevalidate(event, request, RSC_CACHE, key, null));
    return;
  }

  // 3. Full document navigations -> isolated HTML SWR cache (~2-5ms + bg refresh)
  if (request.mode === "navigate") {
    const key = new Request(url.href, { method: "GET" });
    event.respondWith(staleWhileRevalidate(event, request, HTML_CACHE, key, url.pathname));
    return;
  }

  // 4. Public read-only JSON APIs -> isolated API SWR cache
  if (isPublicApi(url)) {
    event.respondWith(staleWhileRevalidate(event, request, API_CACHE, url.href, null));
  }
});
