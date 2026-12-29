const CACHE_NAME = 'zen-dashboard-v20261229c';
const OFFLINE_PAGE = '/404.html';
const SHELL_ASSETS = [
  '/',
  OFFLINE_PAGE,
  '/manifest.json',
  '/zen-logo.png',
  '/assets/icon-192.png',
  '/assets/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.all(
        SHELL_ASSETS.map((url) => cache.add(url).catch(() => {}))
      ))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/socket.io/')) return;

  // Network-first so updates from Vercel always appear immediately
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(async () => {
        if (req.mode === 'navigate') {
          const offline = await caches.match(OFFLINE_PAGE);
          if (offline) return offline;
        }
        const cached = await caches.match(req);
        if (cached) return cached;
        return req.mode === 'navigate' ? caches.match('/') : Response.error();
      })
  );
});
