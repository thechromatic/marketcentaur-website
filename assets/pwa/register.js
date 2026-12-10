// Makes /studio installable as an app ("Add to Home screen"). Registers the Studio service worker.
if ('serviceWorker' in navigator && window.isSecureContext) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('/studio-sw.js', { scope: '/studio' }).catch(() => {}); });
}
