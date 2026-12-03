// Offline support: the app's files are cached so it opens without a connection.
// Pages: network first (always fresh), cached copy when offline.
// Build files (/_next/static, icons): cache first; their names change on every release.
const CACHE = "dress-room-v1";

self.addEventListener("install", (event) => {
    event.waitUntil(caches.open(CACHE).then((c) => c.addAll(["/", "/today/", "/wardrobe/", "/plans/", "/shop/", "/me/", "/start/"])).catch(() => {}));
    self.skipWaiting();
});

self.addEventListener("activate", (event) => {
    event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))));
    self.clients.claim();
});

self.addEventListener("fetch", (event) => {
    const req = event.request;
    const url = new URL(req.url);
    // Only this site's own GET requests; weather, calendar and AI calls go straight to the network.
    if (req.method !== "GET" || url.origin !== self.location.origin) return;

    if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
        event.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
            if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
            return res;
        })));
        return;
    }

    event.respondWith(fetch(req).then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        return res;
    }).catch(() => caches.match(req).then((hit) => hit || caches.match(url.pathname.endsWith("/") ? url.pathname : `${url.pathname}/`)).then((hit) => hit || caches.match("/today/"))));
});
