/*
 * Conversion events for Google Analytics 4.
 *
 * Loaded on every page from the GA4 block (scripts/seo/ga4.mjs). Events go through gtag(), so
 * they follow the cookie banner: nothing reaches Google unless the visitor accepts analytics
 * (assets/consent.js). No names, emails, messages or tool answers are ever sent; only which
 * form, tool or button was used and on which page.
 *
 * Events:
 * - generate_lead   a site form was sent successfully (fired from assets/forms.js).
 *                   form_name matches the "form" value sent to the leads sheet.
 * - tool_complete   a free tool showed a result. tool_name: ai-readiness-score,
 *                   ai-visibility-check, website-enquiry-readiness, growth-check.
 * - cta_click       a button-style link or any link to /contact was clicked.
 *                   link_text, link_url (path only), cta_location (header, footer or section id).
 * - contact_click   an email (mailto:) link was clicked. method: email.
 *
 * Lead source (first touch): on the first page of a visit, the landing page, the referring site
 * (host only) and any utm_source / utm_medium / utm_campaign are kept in sessionStorage (this tab
 * only, no cookie) as "mc_source". assets/forms.js adds them to a form only when the visitor sends
 * it, so each enquiry in the leads sheet shows which page, search engine, AI assistant or campaign
 * brought it. Nothing is sent anywhere until a form is submitted.
 *
 * In GA4, mark generate_lead as a key event (Admin → Events). To see the parameters in
 * reports, register form_name, tool_name and cta_location as custom dimensions.
 */
(function () {
  "use strict";

  function track(name, params) {
    try {
      if (typeof window.gtag !== "function") return;
      var p = { page_path: location.pathname };
      for (var k in params || {}) if (Object.prototype.hasOwnProperty.call(params, k)) p[k] = params[k];
      window.gtag("event", name, p);
    } catch (e) { /* analytics must never break the page */ }
  }
  window.mcTrack = track;

  // First-touch lead source for this visit (see the note at the top).
  var AI_HOSTS = /(^|\.)(chatgpt\.com|chat\.openai\.com|openai\.com|perplexity\.ai|gemini\.google\.com|bard\.google\.com|copilot\.microsoft\.com|claude\.ai|meta\.ai|you\.com|phind\.com|deepseek\.com|grok\.com)$/i;
  var SEARCH_HOSTS = /(^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com|yahoo\.com|yandex\.[a-z]+|ecosia\.org|baidu\.com|search\.brave\.com)$/i;
  var SOCIAL_HOSTS = /(^|\.)(linkedin\.com|lnkd\.in|x\.com|t\.co|twitter\.com|instagram\.com|facebook\.com|youtube\.com|medium\.com|threads\.net|pinterest\.[a-z.]+|pin\.it|whatsapp\.com|wa\.me)$/i;
  // Value-first answers and marketplace listings are tracked apart from our own social posts.
  var COMMUNITY_HOSTS = /(^|\.)(reddit\.com|quora\.com|indiehackers\.com|news\.ycombinator\.com|producthunt\.com|substack\.com)$/i;
  var MARKET_HOSTS = /(^|\.)(fiverr\.com|etsy\.com|gumroad\.com|payhip\.com|upwork\.com|contra\.com)$/i;
  function channelOf(ref, q) {
    var src = (q.get("utm_source") || "").toLowerCase();
    var med = (q.get("utm_medium") || "").toLowerCase();
    if (/chatgpt|openai|perplexity|gemini|copilot|claude/.test(src) || (ref && AI_HOSTS.test(ref))) return "ai-assistant";
    if (med === "email" || med === "newsletter") return "email";
    if (/cpc|paid|ads?$/.test(med)) return "paid";
    if (/^(referral|partner|pr|community|marketplace)$/.test(med)) return med;
    if (ref && COMMUNITY_HOSTS.test(ref)) return "community";
    if (ref && MARKET_HOSTS.test(ref)) return "marketplace";
    if (med === "social" || (ref && SOCIAL_HOSTS.test(ref)) || /linkedin|twitter|^x$|instagram|facebook|youtube|buffer/.test(src)) return "social";
    if (ref && SEARCH_HOSTS.test(ref)) return "search";
    if (src) return "campaign";
    if (ref) return "referral";
    return "direct";
  }
  try {
    if (window.sessionStorage && !sessionStorage.getItem("mc_source")) {
      var q = new URLSearchParams(location.search);
      var ref = "";
      try { if (document.referrer) ref = new URL(document.referrer).hostname.replace(/^www\./, ""); } catch (e) { ref = ""; }
      if (ref === location.hostname.replace(/^www\./, "")) ref = "";
      sessionStorage.setItem("mc_source", JSON.stringify({
        channel: channelOf(ref, q),
        landing_page: location.pathname.slice(0, 120),
        referrer: ref.slice(0, 80),
        campaign: ["utm_source", "utm_medium", "utm_campaign"].map(function (k) { return (q.get(k) || "").slice(0, 60); }).filter(Boolean).join(" / ")
      }));
    }
  } catch (e) { /* storage can be blocked; forms still work */ }
  window.mcSource = function () {
    try { return JSON.parse(sessionStorage.getItem("mc_source") || "{}"); } catch (e) { return {}; }
  };

  function text(el) {
    return (el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 80);
  }

  function locationOf(el) {
    if (el.closest("nav, .mc-nav, body > header")) return "header";
    if (el.closest("footer")) return "footer";
    var s = el.closest("[id]:not(main):not(body)");
    if (s && s.id) return s.id;
    if (el.closest(".hero")) return "hero";
    if (el.closest(".closer")) return "closer";
    return "page";
  }

  document.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest("a[href]") : null;
    if (!a) return;
    var href = a.getAttribute("href") || "";
    if (/^mailto:/i.test(href)) {
      track("contact_click", { method: "email", cta_location: locationOf(a) });
      return;
    }
    var isContact = /^\/contact(?:[?#/]|$)/.test(href);
    var isButton = a.classList.contains("btn") || a.classList.contains("mc-cta") || a.classList.contains("experience-btn");
    if (!isContact && !isButton) return;
    track("cta_click", {
      link_text: text(a),
      link_url: href.split("?")[0].slice(0, 100), // drop the query: it can carry tool results
      cta_location: locationOf(a)
    });
  });
})();

// Quick-path helpers (inline quick form, sticky mobile CTA, prefill, shorter Studio briefs): assets/quick-form.js.
(function () {
  if (document.querySelector('script[src*="/assets/quick-form.js"]')) return;
  var s = document.createElement("script");
  s.src = "/assets/quick-form.js?v=1"; s.defer = true;
  function add() { document.body.appendChild(s); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", add); else add();
})();
