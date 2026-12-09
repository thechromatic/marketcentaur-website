/*
 * Display ads for marketcentaur.com (decided 9 Dec 2026). Loaded only by the Insights article
 * template (scripts/templates/post.html), so ads never appear on Studio, service, contact, quote,
 * free-tool or legal pages.
 *
 * Nothing loads unless ALL of these hold:
 * - CONFIG has an AdSense client and slot (set in content/monetization.json, written here by
 *   scripts/monetization/build.mjs; both are empty until the owner's AdSense account is approved),
 * - the visitor accepted advertising cookies in the cookie banner (assets/consent.js stores
 *   {ads: "granted"} under "mc-consent"); rejecting or not choosing means no ad code at all,
 * - the article is long enough (4+ sections), so the one ad sits mid-article, away from the
 *   "How MarketCentaur helps" block, the FAQ and the call to action.
 */
(function () {
  var CONFIG = {"client":"ca-pub-1971452302392142","slot":""}; // generated from content/monetization.json
  var MAX_AGE = 15724800000; // 182 days in ms; keep in sync with assets/consent.js
  if (!CONFIG.client || !CONFIG.slot) return;
  if (!/^\/insights\/[^/]+/.test(location.pathname)) return;

  function adsGranted() {
    try {
      var o = JSON.parse(localStorage.getItem('mc-consent') || 'null');
      return !!(o && o.v === 1 && o.ads === 'granted' && Date.now() - o.t < MAX_AGE);
    } catch (e) { return false; }
  }

  var done = false;
  function place() {
    if (done || !adsGranted()) return;
    var body = document.querySelector('.article-body');
    if (!body) return;
    var heads = Array.prototype.filter.call(body.querySelectorAll('h2'), function (h) {
      return !h.closest('.mc-helps') && !/^(faqs?|frequently asked questions)$/i.test(h.textContent.trim());
    });
    if (heads.length < 4) return;
    done = true;
    if (typeof window.gtag === 'function') window.gtag('consent', 'update', { ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted' });
    var box = document.createElement('aside');
    box.className = 'mc-ad';
    box.setAttribute('aria-label', 'Advertisement');
    box.innerHTML = '<span class="mc-ad-label">Advertisement</span>' +
      '<ins class="adsbygoogle" style="display:block;text-align:center" data-ad-layout="in-article" data-ad-format="fluid"' +
      ' data-ad-client="' + CONFIG.client + '" data-ad-slot="' + CONFIG.slot + '"></ins>';
    var st = document.createElement('style');
    st.textContent = '.mc-ad{margin:28px 0;padding:10px 0 14px;border-top:1px solid #1B3368;border-bottom:1px solid #1B3368;min-height:120px}' +
      '.mc-ad-label{display:block;margin-bottom:6px;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#94a3b8}';
    document.head.appendChild(st);
    heads[2].parentNode.insertBefore(box, heads[2]);
    var s = document.createElement('script');
    s.async = true;
    s.crossOrigin = 'anonymous';
    s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(CONFIG.client);
    document.head.appendChild(s);
    (window.adsbygoogle = window.adsbygoogle || []).push({});
  }

  window.addEventListener('mc-consent-change', place);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', place);
  else place();
})();
