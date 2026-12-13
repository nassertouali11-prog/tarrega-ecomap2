const V = "ecomap-v1";
const CORE = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png"];
const EXTRA = ["cdn.jsdelivr.net", "fonts.googleapis.com", "fonts.gstatic.com"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET") return;
  const u = new URL(r.url);
  const same = u.origin === location.origin;
  if (!same && !EXTRA.includes(u.hostname)) return; // mapas, teselas, etc.: directes a la xarxa

  // Xarxa primer (així les actualitzacions arriben), i la memòria cau si no hi ha connexió
  e.respondWith(
    fetch(r)
      .then(res => {
        if (res && (res.ok || res.type === "opaque")) {
          const copy = res.clone();
          caches.open(V).then(c => c.put(r, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(r).then(m => m || (r.mode === "navigate" ? caches.match("./index.html") : Response.error()))
      )
  );
});
