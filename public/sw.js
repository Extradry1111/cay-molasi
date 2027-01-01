/* Работа без интернета и напоминания. */
const V = "cay-1";
const SHELL = ["/", "/style.css", "/app.js", "/content.js", "/manifest.webmanifest", "/icon-192.png",
  "/f/onest-cyrillic-wght-normal.woff2", "/f/onest-latin-wght-normal.woff2", "/f/onest-latin-ext-wght-normal.woff2"];
self.addEventListener("install", (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== V && k !== "cay-audio") await caches.delete(k);
  await self.clients.claim();
})()));

/* Safari просит звук кусками, поэтому из кеша нужно уметь отдать кусок. */
async function audio(req) {
  const c = await caches.open("cay-audio");
  const url = req.url.split("?")[0];
  let r = await c.match(url);
  if (!r) {
    r = await fetch(url);
    if (r.status !== 200) return r;
    await c.put(url, r.clone());
  }
  const range = /bytes=(\d+)-(\d*)/.exec(req.headers.get("range") || "");
  if (!range) return r;
  const b = await r.arrayBuffer();
  const s = +range[1], e = range[2] ? Math.min(+range[2], b.byteLength - 1) : b.byteLength - 1;
  return new Response(b.slice(s, e + 1), { status: 206, headers: { "Content-Type": "audio/mpeg", "Accept-Ranges": "bytes",
    "Content-Range": `bytes ${s}-${e}/${b.byteLength}`, "Content-Length": String(e - s + 1) } });
}
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.startsWith("/api/")) return;
  if (u.pathname.startsWith("/a/")) return e.respondWith(audio(e.request));
  e.respondWith((async () => {
    const c = await caches.open(V);
    const hit = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net;
  })());
});
self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data.json(); } catch {}
  e.waitUntil(self.registration.showNotification(d.title || "Çay molası", {
    body: d.body || "Пора на турецкий", icon: "/icon-192.png", badge: "/icon-192.png", tag: "cay", lang: "ru" }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil((async () => {
    for (const w of await self.clients.matchAll({ type: "window", includeUncontrolled: true })) {
      try { await w.focus(); return; } catch {}
    }
    await self.clients.openWindow("/");
  })());
});
