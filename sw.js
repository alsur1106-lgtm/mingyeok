/* GMD 어드민 앱 서비스워커
   - 항상 '네트워크 먼저': 배송 데이터·화면은 늘 최신으로 받고, 인터넷이 끊겼을 때만 마지막으로 받은 화면을 보여줌
   - 다른 사이트(구글 순위표, 시세 API 등)는 건드리지 않음 */
const CACHE = "gmd-app-v3";
const CORE = ["./", "./index.html", "./play.html", "./game.html", "./story.html", "./fortune.html", "./fun.html", "./gmd-bgm.js", "./gmd-player.js",
  "./logo.png", "./icon-192.png", "./manifest.webmanifest"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE).catch(() => {})).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;
  if (url.pathname.endsWith(".mp3")) return;                 /* 음악은 브라우저 캐시에 맡김 (구간 요청) */
  e.respondWith((async () => {
    try {
      const res = await fetch(req, { cache: "no-store" });
      if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {}); }
      return res;
    } catch (err) {
      const hit = await caches.match(req, { ignoreSearch: true });
      if (hit) return hit;
      if (req.mode === "navigate") return (await caches.match("./index.html")) || Response.error();
      return Response.error();
    }
  })());
});
