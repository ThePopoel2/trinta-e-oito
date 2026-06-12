/* 38-0 service worker: instant database loads + offline play.
   - clubs.json: cache-first (12MB fetched once per version, then instant)
   - hashed build assets: cache-first (immutable by name)
   - documents: network-first with cache fallback (offline keeps working) */
const VERSION = "v1";
const DATA_CACHE = `t38-data-${VERSION}`;
const ASSET_CACHE = `t38-assets-${VERSION}`;
const PAGE_CACHE = `t38-pages-${VERSION}`;

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k.startsWith("t38-") && !k.endsWith(VERSION))
          .map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;

  if (url.pathname === "/clubs.json") {
    // stale-while-revalidate: instant from cache, silently refreshed behind
    e.respondWith(
      caches.open(DATA_CACHE).then(async (cache) => {
        const hit = await cache.match(e.request);
        const refresh = fetch(e.request)
          .then((res) => {
            if (res.ok) cache.put(e.request, res.clone());
            return res;
          })
          .catch(() => hit);
        return hit ?? refresh;
      })
    );
    return;
  }

  if (url.pathname.startsWith("/_next/static/")) {
    e.respondWith(
      caches.open(ASSET_CACHE).then(async (cache) => {
        const hit = await cache.match(e.request);
        if (hit) return hit;
        const res = await fetch(e.request);
        if (res.ok) cache.put(e.request, res.clone());
        return res;
      })
    );
    return;
  }

  if (e.request.mode === "navigate") {
    e.respondWith(
      fetch(e.request)
        .then((res) => {
          const copy = res.clone();
          caches.open(PAGE_CACHE).then((c) => c.put(e.request, copy));
          return res;
        })
        .catch(async () => {
          const hit = await caches.match(e.request);
          return hit ?? caches.match("/");
        })
    );
  }
});
