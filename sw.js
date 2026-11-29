// 모아쓰기 오프라인 지원
// 같은 사이트 파일은 "네트워크 먼저, 안 되면 저장본" 방식이라 업데이트는 바로 반영되고,
// 인터넷이 끊겨도 마지막으로 받은 버전으로 오늘의 문제·무한 연습을 할 수 있음.
// 다른 사이트 요청(글꼴, 통계, 대결 서버)은 건드리지 않음.
const CACHE = 'moa-v1';
const CORE = ['/', '/index.html', '/dict.txt', '/about.html', '/privacy.html', '/favicon.svg', '/favicon.ico',
  '/apple-touch-icon.png', '/icon-192.png', '/icon-512.png', '/manifest.webmanifest'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok && res.type === 'basic') {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy));
      }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true })
      .then(hit => hit || (req.mode === 'navigate' ? caches.match('/') : Response.error())))
  );
});
