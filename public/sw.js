/* ============================================================================
 * REHMAT LAW ASSOCIATES — PWA SERVICE WORKER (/sw.js)
 * ============================================================================
 * - Enables native mobile installation ("Add to Home Screen" / Install App)
 * - NEVER caches /api/ or /uploads/ so Counsel Portal CMS, JWT auth, live
 *   case tracking, and dynamic content remain 100% fresh.
 * - Network-First for HTML navigations with offline shell fallback.
 * - Stale-While-Revalidate for static hashed bundles, icons, and images.
 * ========================================================================== */

const SHELL_CACHE = "rla-shell-v1";
const STATIC_CACHE = "rla-static-v1";
const ALLOWED_CACHES = new Set([SHELL_CACHE, STATIC_CACHE]);

const PRECACHE_URLS = [
  "/",
  "/index.html",
  "/manifest.webmanifest",
  "/favicon.svg",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) =>
        Promise.allSettled(
          PRECACHE_URLS.map((url) =>
            cache.add(new Request(url, { cache: "reload" }))
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => !ALLOWED_CACHES.has(key))
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Always bypass cache for PHP REST APIs, uploaded media, and Vite HMR endpoints
  if (
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/uploads/") ||
    url.pathname.startsWith("/@") ||
    url.pathname.startsWith("/src/") ||
    url.pathname.startsWith("/node_modules/")
  ) {
    return;
  }

  // SPA HTML navigation requests: Network-First, falling back to cached shell when offline
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(SHELL_CACHE).then((cache) => cache.put("/index.html", copy));
          }
          return response;
        })
        .catch(async () => {
          const cached =
            (await caches.match("/index.html")) || (await caches.match("/"));
          if (cached) return cached;
          return new Response(
            "<!doctype html><html lang='en'><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>Offline — Rehmat Law Associates</title><style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0A1128;color:#FAF9F6;font-family:system-ui,sans-serif;text-align:center;padding:24px}h1{color:#C5A059;font-size:22px;margin-bottom:8px}p{opacity:.8;max-width:360px;line-height:1.5;font-size:14px}</style></head><body><div><h1>Rehmat Law Associates</h1><p>You are currently offline. Please check your internet connection and tap reload.</p></div></body></html>",
            { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } }
          );
        })
    );
    return;
  }

  // Hashed Vite assets, icons, and bundled images: Stale-While-Revalidate
  const isStaticAsset =
    url.pathname.startsWith("/assets/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname.startsWith("/images/") ||
    url.pathname === "/favicon.svg";

  if (isStaticAsset) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        const networkPromise = fetch(request)
          .then((response) => {
            if (response && response.ok && response.type === "basic") {
              cache.put(request, response.clone());
            }
            return response;
          })
          .catch(() => null);

        return cached || (await networkPromise) || Response.error();
      })
    );
  }
});
