/* ============================================================================
 * REHMAT LAW ASSOCIATES — PRODUCTION PWA & TWA SERVICE WORKER (/sw.js)
 * ============================================================================
 * - Full Android WebAPK & Google Play Store TWA compliance.
 * - Cache-First strategy for hashed bundles, icons, images, and web fonts.
 * - Network-First strategy for HTML navigations with resilient offline fallback.
 * - Strictly bypasses /api/, /uploads/, /.well-known/, robots.txt & sitemap.xml.
 * ========================================================================== */

const SHELL_CACHE = "rla-shell-v6";
const STATIC_CACHE = "rla-static-v6";
const ALLOWED_CACHES = new Set([SHELL_CACHE, STATIC_CACHE]);

const PRECACHE_URLS = [
  "/",
  "/?source=pwa",
  "/index.html",
  "/pwa-init.js",
  "/manifest.webmanifest",
  "/favicon.svg",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
  "/icons/apple-touch-icon.png",
];

const OFFLINE_FALLBACK_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover" />
    <meta name="theme-color" content="#0f172a" />
    <title>Offline — Rehmat Law Associates</title>
    <style>
      body{margin:0;min-height:100dvh;display:flex;align-items:center;justify-content:center;background:#0f172a;color:#faf9f6;font-family:system-ui,-apple-system,sans-serif;text-align:center;padding:24px}
      .card{max-width:380px;border:1px solid rgba(197,160,89,.35);background:#0a1128;border-radius:6px;padding:28px 24px;box-shadow:0 20px 50px rgba(0,0,0,.45)}
      .badge{display:inline-block;font-size:10px;letter-spacing:.2em;text-transform:uppercase;color:#c5a059;font-weight:700;margin-bottom:8px}
      h1{margin:0 0 10px;font-family:Georgia,serif;font-size:22px;color:#faf9f6}
      p{margin:0 0 20px;font-size:13.5px;line-height:1.6;color:rgba(250,249,246,.78)}
      .actions{display:flex;flex-direction:column;gap:10px}
      button,a{display:inline-flex;align-items:center;justify-content:center;padding:12px 18px;border-radius:4px;font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;text-decoration:none;cursor:pointer}
      button{border:none;background:#c5a059;color:#0a1128}
      a{border:1px solid rgba(255,255,255,.22);color:#faf9f6;background:transparent}
      a.retry-btn{border:none;background:#c5a059;color:#0a1128}
    </style>
  </head>
  <body>
    <div class="card">
      <div class="badge">Rehmat Law Associates • Lahore</div>
      <h1>Connection Unavailable</h1>
      <p>You appear to be offline or on a weak mobile signal. Check your connection and tap retry to resume.</p>
      <div class="actions">
        <a href="/" class="retry-btn">Retry Connection</a>
        <a href="tel:+923004580897">Call Chambers (+92-300-4580897)</a>
      </div>
    </div>
  </body>
</html>`;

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

  // Cache-First for Google Fonts stylesheets & font files for crisp offline typography
  if (
    url.origin === "https://fonts.googleapis.com" ||
    url.origin === "https://fonts.gstatic.com"
  ) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        try {
          const response = await fetch(request);
          if (response && response.ok) {
            cache.put(request, response.clone());
          }
          return response;
        } catch {
          return Response.error();
        }
      })
    );
    return;
  }

  if (url.origin !== self.location.origin) return;

  // Never intercept PHP REST APIs, uploaded files, Digital Asset Links, SEO crawl files, or Vite HMR
  if (
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/uploads/") ||
    url.pathname.startsWith("/app/") ||
    url.pathname.startsWith("/.well-known/") ||
    url.pathname === "/robots.txt" ||
    url.pathname === "/sitemap.xml" ||
    url.pathname.startsWith("/@") ||
    url.pathname.startsWith("/src/") ||
    url.pathname.startsWith("/node_modules/")
  ) {
    return;
  }

  // Network-First for SPA HTML navigation requests with cached shell + branded offline fallback
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok && response.type === "basic") {
            const copy = response.clone();
            caches.open(SHELL_CACHE).then((cache) => {
              cache.put("/index.html", copy);
            });
          }
          return response;
        })
        .catch(async () => {
          const cached =
            (await caches.match(request)) ||
            (await caches.match("/index.html")) ||
            (await caches.match("/?source=pwa")) ||
            (await caches.match("/"));
          if (cached) return cached;
          return new Response(OFFLINE_FALLBACK_HTML, {
            status: 503,
            headers: { "Content-Type": "text/html; charset=utf-8" },
          });
        })
    );
    return;
  }

  // Cache-First strategy for immutable Vite assets, icons, and local imagery
  const isCacheFirstAsset =
    url.pathname.startsWith("/assets/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname.startsWith("/images/") ||
    url.pathname === "/favicon.svg";

  if (isCacheFirstAsset) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) {
          return cached;
        }
        try {
          const response = await fetch(request);
          if (response && response.ok && response.type === "basic") {
            cache.put(request, response.clone());
          }
          return response;
        } catch {
          return Response.error();
        }
      })
    );
  }
});
