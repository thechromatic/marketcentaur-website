// MarketCentaur app: registers the service worker (so the site installs as an app) and shows a small
// "Get the app" bar to visitors whose browser offers installation (Chrome and Edge on Android and desktop).
// The bar never shows inside the installed app, and stays hidden for 30 days after "Not now".
(function () {
  if (!('serviceWorker' in navigator) || !window.isSecureContext) return;
  window.addEventListener('load', function () { navigator.serviceWorker.register('/studio-sw.js', { scope: '/' }).catch(function () {}); });

  var KEY = 'mc-app-bar';
  var standalone = window.matchMedia('(display-mode: standalone)').matches || document.referrer.indexOf('android-app://') === 0;
  if (standalone) return;
  try { var t = +localStorage.getItem(KEY); if (t && Date.now() - t < 2592000000) return; } catch (e) {}
  var deferred = null;
  function track(name) { try { if (window.gtag) window.gtag('event', name, { app_bar_page: location.pathname }); } catch (e) {} }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); deferred = e;
    if (document.querySelector('.mc-appbar')) return;
    var bar = document.createElement('div');
    bar.className = 'mc-appbar'; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'Get the MarketCentaur app');
    bar.innerHTML = '<img src="/assets/pwa/icon-192.png" alt="" width="40" height="40"><p><strong>Get the MarketCentaur app</strong><span>Studio and business services, one tap from your home screen.</span></p><button type="button" class="mc-appbar-go">Install</button><button type="button" class="mc-appbar-x" aria-label="Not now">×</button>';
    var css = document.createElement('style');
    css.textContent = '.mc-appbar{position:fixed;left:12px;right:12px;bottom:12px;z-index:60;display:flex;align-items:center;gap:12px;max-width:560px;margin:0 auto;padding:12px 14px;border:1px solid #19D3FF;border-radius:14px;background:#071A45;color:#f5f7fa;box-shadow:0 10px 30px rgba(0,0,0,.45);font:14px/1.4 Manrope,system-ui,sans-serif}.mc-appbar img{border-radius:10px;flex:none}.mc-appbar p{margin:0;flex:1;display:flex;flex-direction:column}.mc-appbar span{color:#A9B6D3;font-size:13px}.mc-appbar-go{flex:none;border:0;border-radius:999px;padding:9px 16px;background:linear-gradient(90deg,#19D3FF,#2F7BFF);color:#020C24;font-weight:800;cursor:pointer}.mc-appbar-x{flex:none;border:0;background:none;color:#A9B6D3;font-size:22px;line-height:1;cursor:pointer;padding:4px}';
    document.head.appendChild(css);
    document.body.appendChild(bar);
    track('app_bar_shown');
    bar.querySelector('.mc-appbar-go').addEventListener('click', function () {
      if (!deferred) return; deferred.prompt(); track('app_install_click');
      deferred.userChoice.then(function (c) { track(c && c.outcome === 'accepted' ? 'app_install_accepted' : 'app_install_dismissed'); }).catch(function () {});
      deferred = null; bar.remove();
    });
    bar.querySelector('.mc-appbar-x').addEventListener('click', function () { try { localStorage.setItem(KEY, String(Date.now())); } catch (e) {} bar.remove(); });
  });
  window.addEventListener('appinstalled', function () { track('app_installed'); var b = document.querySelector('.mc-appbar'); if (b) b.remove(); });
})();
