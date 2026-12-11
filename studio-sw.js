// MarketCentaur app service worker (scope /). Kept deliberately small: pages always come from the
// network, so prices and forms are never stale. Only the app start screen and the Studio hub are
// cached, as an offline fallback. Forms (POST) and other sites are never touched.
const CACHE = 'mc-app-v2';
const OFFLINE_URLS = ['/app', '/studio'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(OFFLINE_URLS)).catch(() => {}).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('mc-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || req.mode !== 'navigate') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok && OFFLINE_URLS.includes(url.pathname)) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(url.pathname, copy)).catch(() => {}); }
        return res;
      })
      .catch(() => caches.match(url.pathname).then((hit) => hit || caches.match('/app')).then((hit) => hit || new Response(
        '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline | MarketCentaur</title><body style="font-family:system-ui;background:#020C24;color:#f5f7fa;padding:32px"><h1>You are offline</h1><p>Reconnect to browse our services and send a brief.</p></body>',
        { headers: { 'Content-Type': 'text/html; charset=utf-8' } },
      ))),
  );
});
