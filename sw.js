// Marino Group app: network first (always checks the server for changes), fall back to cache when offline.
const CACHE = "mg-v2";
const CORE = ["/", "/app/", "/models.json", "/homes/", "/areas/", "/portal/", "/img/marino_logo_transparent_gold.png", "/img/app/icon-192.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).catch(() => {})); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== location.origin || /\.mp4$/.test(new URL(r.url).pathname)) return;
  e.respondWith(fetch(r, { cache: "no-cache" }).then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(r, copy)); return res; })
    .catch(() => caches.match(r).then(m => m || caches.match("/"))));
});
