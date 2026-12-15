/* AI 라운지 앱 서비스워커 — 범위(/mingyeok/lounge/) 안에서만 동작
   - 목적: '앱 설치' 조건 충족 + 화면·아이콘만 오프라인 대체
   - 실시간 DB(파이어베이스)·바깥 API는 절대 캐시하지 않고 그대로 통과
   - 루트의 GMD 부산 어드민(sw.js) 캐시는 만들지도 지우지도 않음 (activate에서 캐시 정리 안 함) */
const CACHE = "ai-lounge-shell-v1";
const SHELL = [
  "./",
  "./index.html",
  "./lounge.webmanifest",
  "./lounge-icon.svg",
  "./lounge-icon-192.png",
  "./lounge-icon-512.png"
];

self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(SHELL)).catch(() => {}).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", e => {
  e.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;

  let url;
  try { url = new URL(req.url); } catch (err) { return; }

  /* 바깥 출처(파이어베이스 DB·인증, CDN 폰트 등)는 손대지 않고 그대로 */
  if (url.origin !== self.location.origin) return;
  if (/firebase|firebaseio|googleapis|gstatic/i.test(url.hostname)) return;

  /* 화면·아이콘: 네트워크 먼저, 실패하면 마지막 사본 */
  e.respondWith((async () => {
    try {
      const res = await fetch(req, { cache: "no-store" });
      if (res && res.ok && res.type === "basic") {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
      }
      return res;
    } catch (err) {
      const hit = await caches.match(req, { ignoreSearch: true });
      if (hit) return hit;
      return Response.error();
    }
  })());
});
