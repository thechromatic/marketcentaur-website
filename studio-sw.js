// MarketCentaur Studio service worker (scope /studio). Kept deliberately small:
// pages always come from the network first, so prices and forms are never stale;
// a cached copy is shown only when the visitor is offline. Forms (POST) and other
// sites are never touched.
const CACHE = 'mc-studio-v1';
const OFFLINE_URL = '/studio';

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.add(OFFLINE_URL)).catch(() => {}).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('mc-studio-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || req.mode !== 'navigate') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith('/studio')) return;
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(url.pathname, copy)).catch(() => {}); }
        return res;
      })
      .catch(() => caches.match(url.pathname).then((hit) => hit || caches.match(OFFLINE_URL)).then((hit) => hit || new Response(
        '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline | MarketCentaur Studio</title><body style="font-family:system-ui;background:#020C24;color:#f5f7fa;padding:32px"><h1>You are offline</h1><p>Reconnect to browse Studio services and send a brief.</p></body>',
        { headers: { 'Content-Type': 'text/html; charset=utf-8' } },
      ))),
  );
});
