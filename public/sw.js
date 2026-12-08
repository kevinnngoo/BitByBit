/* BitByBit service worker: makes the app open offline once visited.
 * All user data lives in localStorage, so caching the app shell is enough.
 * - Pages: network first, falling back to the cached copy when offline.
 * - Build assets (/_next/static, fonts, icons): cache first (they're content-hashed).
 * - Anything cross-origin (e.g. Supabase) is never touched.
 */
// Bump when the shell or design changes so installed apps drop old pages and fonts.
const VERSION = "v2";
const PAGES = `bitbybit-pages-${VERSION}`;
const ASSETS = `bitbybit-assets-${VERSION}`;
const SHELL = ["/", "/today", "/map", "/practice", "/challenge", "/focus", "/progress", "/profile", "/start", "/pricing"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(PAGES).then((cache) => Promise.allSettled(SHELL.map((url) => cache.add(url)))).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("bitbybit-") && k !== PAGES && k !== ASSETS).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

function isAsset(url) {
  return url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/") || /\.(woff2?|png|svg|ico)$/.test(url.pathname);
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === "/sw.js") return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(PAGES).then((c) => c.put(url.pathname, copy));
          }
          return res;
        })
        .catch(async () => {
          const cache = await caches.open(PAGES);
          // Query strings (e.g. ?daily=1) don't change the shell; trailing slashes vary with the static export.
          const path = url.pathname.replace(/\/$/, "") || "/";
          return (
            (await cache.match(url.pathname)) ||
            (await cache.match(path)) ||
            (await cache.match(`${path}/`)) ||
            (await cache.match("/today")) ||
            Response.error()
          );
        }),
    );
    return;
  }

  if (isAsset(url)) {
    event.respondWith(
      caches.open(ASSETS).then(async (cache) => {
        const hit = await cache.match(request);
        if (hit) return hit;
        const res = await fetch(request);
        if (res.ok) cache.put(request, res.clone());
        return res;
      }),
    );
  }
});
