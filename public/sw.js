/* eslint-disable no-restricted-globals */
/**
 * mdht.me v3 Offline-First & Sub-Millisecond SWR Service Worker (Astro 5 + Svelte 5)
 *
 * Ultra-lean 3-bucket architecture (zero RSC Flight overhead):
 *   - mdht-static-v3 : immutable /_astro/* chunks, fonts, WebP/JPEG -> Cache-First (~1ms)
 *   - mdht-html-v3   : pure HTML documents -> SWR (~1-3ms + Navigation Preload + FNV-1a diff)
 *   - mdht-api-v3    : public read-only JSON APIs -> SWR (~2ms + ETag/304)
 */

const VERSION = "v17";
const STATIC_CACHE = `mdht-static-${VERSION}`;
const HTML_CACHE = `mdht-html-${VERSION}`;
const API_CACHE = `mdht-api-${VERSION}`;
const ALL_CACHES = new Set([STATIC_CACHE, HTML_CACHE, API_CACHE]);

const CORE_PREWARM = [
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
  "/api/search",
  "/api/weights",
];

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
    p.startsWith("/awwwards-") ||
    p.startsWith("/islamic-lab") ||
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
    p.startsWith("/_astro/") ||
    p.startsWith("/days/images/") ||
    p.startsWith("/foods/images/") ||
    /\.(?:woff2?|png|jpe?g|webp|avif|svg|ico|css|js)$/i.test(p)
  );
}

function isPublicApi(url) {
  const p = url.pathname;
  return p === "/api/search" || p === "/api/weights" || p === "/api/days";
}

function notifyClients(message) {
  self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
    for (const client of clients) {
      client.postMessage(message);
    }
  });
}

async function diffHash(prevRes, nextRes) {
  if (!prevRes || !nextRes) return null;
  const prevEtag = prevRes.headers.get("etag");
  const nextEtag = nextRes.headers.get("etag");
  if (prevEtag && nextEtag) return prevEtag !== nextEtag ? nextEtag : null;
  try {
    const [a, b] = await Promise.all([prevRes.clone().text(), nextRes.clone().text()]);
    const hb = fnv1a(b);
    return a.length !== b.length || fnv1a(a) !== hb ? hb : null;
  } catch {
    return null;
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
      const preloaded = request.mode === "navigate" ? await event.preloadResponse : null;
      const fresh = preloaded || (await fetch(request));
      if (fresh && fresh.ok && fresh.type === "basic") {
        const changedHash = cached && broadcastPath ? await diffHash(cached, fresh) : null;
        await cache.put(cacheKey, fresh.clone());
        if (changedHash) {
          notifyClients({ type: "mdht:sw-updated", path: broadcastPath, hash: changedHash });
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
  for (const name of [HTML_CACHE, API_CACHE]) {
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
  }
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
          // ignore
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
    const urls = Array.isArray(data.urls) ? data.urls : CORE_PREWARM;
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

  if (isStaticAsset(url)) {
    event.respondWith(cacheFirst(request, STATIC_CACHE));
    return;
  }

  if (request.mode === "navigate") {
    const key = new Request(url.href, { method: "GET" });
    event.respondWith(staleWhileRevalidate(event, request, HTML_CACHE, key, url.pathname));
    return;
  }

  if (isPublicApi(url)) {
    event.respondWith(staleWhileRevalidate(event, request, API_CACHE, url.href, null));
  }
});
