/* eslint-disable no-restricted-globals */
/**
 * mdht.me v2 Offline-First & Sub-Millisecond SWR Service Worker
 *
 * Martial-arts optimizations:
 *   - Partitioned caches (static / html / rsc / api) prevent HTML/RSC collisions
 *   - Navigation Preload eliminates cold SW boot latency
 *   - Fast FNV-1a content diffing detects updates even on ETag-less Next.js RSC streams
 *   - Instant INVALIDATE_PREFIXES + background rewarm right after mutations (0 stale flash!)
 *   - Strict Network-Only bypass for auth, /admin, /days/ingest, mutations, and ?fresh=1
 */

const VERSION = "v2";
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

const CORE_PREWARM_APIS = ["/api/search", "/api/weights"];

function fnv1a(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16);
}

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

async function hasResponseChanged(prevRes, nextRes) {
  if (!prevRes || !nextRes) return false;
  const prevEtag = prevRes.headers.get("etag");
  const nextEtag = nextRes.headers.get("etag");
  if (prevEtag && nextEtag) return prevEtag !== nextEtag;
  try {
    const [a, b] = await Promise.all([prevRes.clone().text(), nextRes.clone().text()]);
    if (a.length !== b.length) return true;
    return fnv1a(a) !== fnv1a(b);
  } catch {
    return false;
  }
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

  const networkPromise = (async () => {
    try {
      // Use Navigation Preload response if browser already started fetching in parallel with SW boot
      const preloaded = request.mode === "navigate" ? await event.preloadResponse : null;
      const fresh = preloaded || (await fetch(request));
      if (fresh && fresh.ok && fresh.type === "basic") {
        const changed = cached && broadcastPath ? await hasResponseChanged(cached, fresh) : false;
        await cache.put(cacheKey, fresh.clone());
        if (changed) {
          notifyClients({ type: "mdht:sw-updated", path: broadcastPath });
        }
      }
      return fresh;
    } catch {
      return null;
    }
  })();

  if (cached) {
    event.waitUntil(networkPromise);
    return cached;
  }

  const net = await networkPromise;
  if (net) return net;

  if (request.mode === "navigate") {
    const htmlCache = await caches.open(HTML_CACHE);
    const home = await htmlCache.match(new Request(`${self.location.origin}/`));
    if (home) return home;
    return new Response(
      "<!doctype html><html><body style='background:#000;color:#fff;font-family:system-ui;padding:40px'><h2>Offline</h2><p>This page wasn’t cached yet. Reconnect once to store it locally.</p></body></html>",
      { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } }
    );
  }

  return new Response("Offline", { status: 503 });
}

async function prewarmUrls(urls, forceRefresh = false) {
  const htmlCache = await caches.open(HTML_CACHE);
  const apiCache = await caches.open(API_CACHE);

  await Promise.all(
    urls.map(async (rawPath) => {
      try {
        const url = new URL(rawPath, self.location.origin);
        if (url.origin !== self.location.origin || isBypassPath(url)) return;

        if (isPublicApi(url)) {
          if (!forceRefresh && (await apiCache.match(url.href))) return;
          const res = await fetch(url.href, { credentials: "same-origin", cache: "no-cache" });
          if (res.ok && res.type === "basic") await apiCache.put(url.href, res);
        } else {
          const key = new Request(url.href, { method: "GET" });
          if (!forceRefresh && (await htmlCache.match(key))) return;
          const res = await fetch(url.href, {
            credentials: "same-origin",
            cache: "no-cache",
            headers: { Accept: "text/html" },
          });
          if (res.ok && res.type === "basic") await htmlCache.put(key, res);
        }
      } catch {
        // ignore offline/aborted prewarms
      }
    })
  );
}

async function invalidatePrefixes(prefixes, rewarm) {
  const targetCaches = [HTML_CACHE, RSC_CACHE, API_CACHE];
  await Promise.all(
    targetCaches.map(async (name) => {
      const cache = await caches.open(name);
      const keys = await cache.keys();
      await Promise.all(
        keys.map((req) => {
          const p = new URL(req.url).pathname;
          if (prefixes.some((prefix) => p === prefix || p.startsWith(prefix))) {
            return cache.delete(req);
          }
          return Promise.resolve(false);
        })
      );
    })
  );

  if (Array.isArray(rewarm) && rewarm.length > 0) {
    await prewarmUrls(rewarm, true);
  }
}

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(HTML_CACHE).then((cache) => cache.addAll(["/"]).catch(() => {}))
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names.filter((n) => n.startsWith("mdht-") && !ALL_CACHES.has(n)).map((n) => caches.delete(n))
      );
      if (self.registration.navigationPreload) {
        try {
          await self.registration.navigationPreload.enable();
        } catch {
          // ignore if unsupported
        }
      }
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
    event.waitUntil(prewarmUrls(urls, Boolean(data.force)));
    return;
  }

  if (data.type === "INVALIDATE_PREFIXES" && Array.isArray(data.prefixes)) {
    event.waitUntil(invalidatePrefixes(data.prefixes, data.rewarm));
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

  // 2. Next.js App Router RSC Flight transitions -> isolated SWR cache + content-hash diff
  if (request.headers.get("rsc") === "1") {
    const key = buildRscCacheKey(request, url);
    const isPrefetch = request.headers.get("next-router-prefetch") === "1";
    event.respondWith(
      staleWhileRevalidate(event, request, RSC_CACHE, key, isPrefetch ? null : url.pathname)
    );
    return;
  }

  // 3. Full document navigations -> isolated HTML SWR cache + Navigation Preload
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
