/* MarketCentaur header behaviour: mega-menu toggles, mobile menu, sticky-header state,
   and visible breadcrumbs built from the page's BreadcrumbList JSON-LD. */
(function () {
  "use strict";
  var nav = document.querySelector(".mc-nav");
  if (!nav) return;
  var header = nav.closest(".mc-header");
  var burger = nav.querySelector(".mc-burger");
  var items = Array.prototype.slice.call(nav.querySelectorAll(".mc-has-panel"));
  var mobile = window.matchMedia("(max-width: 999px)");

  function setItem(item, open) {
    item.classList.toggle("mc-open", open);
    var caret = item.querySelector(".mc-caret");
    if (caret) caret.setAttribute("aria-expanded", String(open));
  }
  function closeAll(except) { items.forEach(function (i) { if (i !== except) setItem(i, false); }); }
  function setMenu(open) {
    nav.classList.toggle("mc-menu-open", open);
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    document.body.classList.toggle("mc-lock", open && mobile.matches);
    if (!open) closeAll();
  }

  items.forEach(function (item) {
    var caret = item.querySelector(".mc-caret");
    caret.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = !item.classList.contains("mc-open");
      if (!mobile.matches) closeAll(item);
      setItem(item, open);
      if (open && !mobile.matches) {
        var first = item.querySelector(".mc-panel a");
        if (first && e.detail === 0) first.focus(); // keyboard activation: move into the panel
      }
    });
    // Desktop: a hover-opened panel closes when the pointer leaves.
    item.addEventListener("mouseleave", function () { if (!mobile.matches) setItem(item, false); });
  });

  burger.addEventListener("click", function () { setMenu(!nav.classList.contains("mc-menu-open")); });

  document.addEventListener("click", function (e) { if (!nav.contains(e.target)) { closeAll(); if (mobile.matches) setMenu(false); } });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    var openItem = items.filter(function (i) { return i.classList.contains("mc-open"); })[0];
    if (openItem) { setItem(openItem, false); openItem.querySelector(".mc-caret").focus(); }
    else if (nav.classList.contains("mc-menu-open")) { setMenu(false); burger.focus(); }
  });
  // Tabbing out of an open panel closes it.
  nav.addEventListener("focusout", function (e) {
    items.forEach(function (i) { if (i.classList.contains("mc-open") && !i.contains(e.relatedTarget) && !mobile.matches) setItem(i, false); });
  });
  var onMq = function () { setMenu(false); };
  if (mobile.addEventListener) mobile.addEventListener("change", onMq); else mobile.addListener(onMq);

  if (header) {
    var onScroll = function () { header.classList.toggle("mc-scrolled", window.scrollY > 8); };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    // Expose the header height so in-page menus can stick just below it.
    var setH = function () { document.documentElement.style.setProperty("--mc-header-h", header.offsetHeight + "px"); };
    setH(); window.addEventListener("resize", setH);
  }

  // Scrollbar width, so full-width bands don't overflow on desktop.
  var setSbw = function () { document.documentElement.style.setProperty("--mc-sbw", (window.innerWidth - document.documentElement.clientWidth) + "px"); };
  setSbw(); window.addEventListener("resize", setSbw);

  // Linking to something inside a collapsed <details> opens it first.
  function revealHash() {
    if (!location.hash) return;
    var t; try { t = document.querySelector(location.hash); } catch (err) { return; }
    if (!t) return;
    var d = t.tagName === "DETAILS" ? t : null, n = t;
    while (n) { if (n.tagName === "DETAILS") n.open = true; n = n.parentElement; }
    if (t.tagName === "SECTION") Array.prototype.forEach.call(t.querySelectorAll("details.more-lg"), function (x) { x.open = true; });
    if (d) d.open = true;
  }
  revealHash();
  window.addEventListener("hashchange", revealHash);

  // Filter chips: <div class="mc-filter" data-filter-target="ID"> with buttons [data-filter]; items carry data-group.
  Array.prototype.forEach.call(document.querySelectorAll(".mc-filter[data-filter-target]"), function (bar) {
    var grid = document.getElementById(bar.getAttribute("data-filter-target"));
    var status = document.getElementById(bar.getAttribute("data-filter-target") + "-status");
    if (!grid) return;
    var btns = Array.prototype.slice.call(bar.querySelectorAll("button[data-filter]"));
    bar.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-filter]"); if (!b) return;
      var f = b.getAttribute("data-filter"), shown = 0;
      btns.forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      Array.prototype.forEach.call(grid.querySelectorAll("[data-group]"), function (item) {
        var on = f === "all" || item.getAttribute("data-group") === f;
        item.hidden = !on; if (on) shown++;
      });
      if (status) status.textContent = "Showing " + shown + (f === "all" ? " sectors" : " sectors in " + b.firstChild.textContent.trim());
    });
  });

  // In-page section menu: highlight the section currently in view.
  Array.prototype.forEach.call(document.querySelectorAll(".mc-subnav"), function (sub) {
    var links = Array.prototype.slice.call(sub.querySelectorAll('a[href^="#"]'));
    var targets = links.map(function (a) { return document.getElementById(a.getAttribute("href").slice(1)); });
    if (!("IntersectionObserver" in window)) return;
    var visible = {};
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { visible[e.target.id] = e.isIntersecting; });
      var current = null;
      targets.forEach(function (t) { if (t && visible[t.id] && !current) current = t.id; });
      links.forEach(function (a) {
        var on = current && a.getAttribute("href") === "#" + current;
        a.classList.toggle("is-active", !!on);
        if (on) { a.setAttribute("aria-current", "true"); if (sub.scrollWidth > sub.clientWidth) sub.scrollTo({ left: a.offsetLeft - 16, behavior: "smooth" }); }
        else a.removeAttribute("aria-current");
      });
    }, { rootMargin: "-140px 0px -55% 0px" });
    targets.forEach(function (t) { if (t) io.observe(t); });
  });

  // Visible breadcrumbs for pages two or more levels deep.
  try {
    if (document.querySelector(".mc-crumbs")) return;
    var crumbs = null;
    Array.prototype.forEach.call(document.querySelectorAll('script[type="application/ld+json"]'), function (s) {
      if (crumbs) return;
      var data; try { data = JSON.parse(s.textContent); } catch (err) { return; }
      var stack = [data];
      while (stack.length && !crumbs) {
        var node = stack.pop();
        if (Array.isArray(node)) { stack.push.apply(stack, node); continue; }
        if (!node || typeof node !== "object") continue;
        if (node["@type"] === "BreadcrumbList" && Array.isArray(node.itemListElement)) { crumbs = node.itemListElement; break; }
        if (node["@graph"]) stack.push(node["@graph"]);
      }
    });
    if (!crumbs || crumbs.length < 3) return;
    crumbs = crumbs.slice().sort(function (a, b) { return (a.position || 0) - (b.position || 0); });
    var host = document.querySelector("main .wrap") || document.querySelector("main");
    if (!host) return;
    var el = document.createElement("nav");
    el.className = "mc-crumbs"; el.setAttribute("aria-label", "Breadcrumb");
    var ol = document.createElement("ol");
    crumbs.forEach(function (c, idx) {
      var li = document.createElement("li");
      var name = c.name || (c.item && c.item.name) || "";
      var href = typeof c.item === "string" ? c.item : (c.item && (c.item["@id"] || c.item.url));
      if (idx < crumbs.length - 1 && href) {
        var a = document.createElement("a");
        try { var u = new URL(href, location.href); a.href = u.origin === location.origin || /marketcentaur\.com$/.test(u.hostname) ? u.pathname + u.hash : u.href; } catch (err) { a.href = href; }
        a.textContent = name; li.appendChild(a);
      } else {
        var span = document.createElement("span"); span.setAttribute("aria-current", "page"); span.textContent = name; li.appendChild(span);
      }
      ol.appendChild(li);
    });
    el.appendChild(ol);
    host.insertBefore(el, host.firstChild);
  } catch (err) { /* breadcrumbs are an enhancement only */ }
})();

/* "Find a service" finder: the search button in the header opens a dialog that searches
   /assets/search-index.json (built by scripts/nav/build-search-index.mjs). Loaded on first open only. */
(function () {
  "use strict";
  var btn = document.querySelector(".mc-search-btn");
  if (!btn) return;
  var index = null, loading = null, dlg, input, list, status, active = -1, results = [], lastFocus;
  var SYN = { cv: "resume career", resume: "cv career", job: "career resume", wedding: "occasion invite celebration", invite: "invitation occasion video", invitation: "invite occasion video", birthday: "occasion celebration", whatsapp: "front desk chat", seo: "search visibility", geo: "ai search visibility", website: "web site conversion", translate: "localization language", translation: "localization language", leads: "lead generation sales enquiries", bookkeeping: "finance invoices", invoice: "finance document", student: "study students", exam: "study packs students", travel: "trip", holiday: "trip travel", kids: "children storybook family", linkedin: "profile career", dating: "profile", youtube: "creator channel video", logo: "brand creative", speech: "speeches vows toast", visa: "abroad", abroad: "study abroad moving", christmas: "holiday new year festive greeting", card: "greeting holiday", cards: "greeting holiday", festive: "holiday new year", holidays: "holiday new year", diwali: "festival greeting holiday", eid: "festival greeting holiday", resolution: "new year", gift: "occasion storybook life story personalised", present: "gift occasion storybook", grandmother: "life story family", grandfather: "life story family", grandparent: "life story family", memoir: "life story", toast: "speeches vows", bio: "profile", instagram: "profile creator", tiktok: "creator channel", dental: "clinic healthcare front desk", dentist: "clinic healthcare front desk", clinic: "front desk healthcare clinics", doctor: "clinic healthcare", restaurant: "hospitality local", hotel: "hospitality", shop: "local business ecommerce", chatbot: "chat conversational assistant front desk", receptionist: "front desk", calls: "front desk voice", itinerary: "trip", honeymoon: "trip wedding", sop: "study abroad statement", essay: "study abroad", homework: "study", tutor: "study coaching" };
  var STOP = {}; "a an and the for of to in on my our me we i need want help with get some please who can do you your is are how what best service services ai write writing make making create someone looking idea ideas".split(" ").forEach(function (w) { STOP[w] = 1; });
  var POPULAR = [
    ["For you", [["Occasion videos", "/studio/occasion-videos"], ["Career makeover", "/studio/career-makeover"], ["Speeches and vows", "/studio/speeches-and-vows"], ["Trip plans", "/studio/trip-plans"], ["All Studio services", "/studio#services"]]],
    ["For your business", [["AI Front Desk", "/services/ai-front-desk"], ["AI Search Visibility", "/services/ai-search-visibility"], ["Website Conversion Sprint", "/services#conversion-sprint"], ["Free AI visibility check", "/ai-visibility-check"], ["All 17 practices", "/practices/"]]]
  ];

  function norm(s) { return (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9\u0080-￿]+/g, " ").trim(); }
  function stem(w) { return w.length > 4 && /s$/.test(w) && !/ss$/.test(w) ? w.slice(0, -1) : w; }

  function load() {
    if (index) return Promise.resolve(index);
    if (!loading) loading = fetch("/assets/search-index.json", { credentials: "same-origin" })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        index = (j.items || []).map(function (it) { it._n = norm(it.n + " " + (it.s || "")); it._k = norm(it.k + " " + it.t); it._d = norm(it.d); return it; });
        return index;
      }).catch(function () { loading = null; return []; });
    return loading;
  }

  function search(q) {
    var words = norm(q).split(" ").filter(function (w) { return (w.length > 1 || /\d/.test(w)) && !STOP[w]; }).map(stem);
    if (!words.length) return [];
    var out = [], best = 0;
    index.forEach(function (it) {
      var score = 0, hits = 0;
      words.forEach(function (w) {
        var s = 0, re = new RegExp("(^| )" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
        if (re.test(it._n)) s = 8; else if (it._n.indexOf(w) > -1) s = 3;
        else if (re.test(it._k)) s = 3; else if (it._d.indexOf(w) > -1 || it._k.indexOf(w) > -1) s = 2;
        var syn = SYN[w] || SYN[w + "s"];
        if (!s && syn) syn.split(" ").forEach(function (x) { if (!s && (it._n.indexOf(x) > -1 || it._k.indexOf(x) > -1)) s = 2; });
        if (s) hits++; score += s;
      });
      if (!hits) return;
      if (/^Studio service|^Business service$|^Practice$|^Studio: life moment$/.test(it.t)) score += 1.5;
      if (it.t === "Insights article") score -= 1;
      if (hits > best) best = hits;
      out.push([score + hits * 20, it, hits]);
    });
    // Every word should match; when nothing matches them all, show the closest partial matches.
    var need = best === words.length ? best : Math.max(1, Math.ceil(words.length / 2));
    out = out.filter(function (x) { return x[2] >= need; });
    out.sort(function (a, b) { return b[0] - a[0]; });
    return out.slice(0, 8).map(function (x) { return x[1]; });
  }

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  function renderPopular() {
    list.innerHTML = ""; results = []; active = -1;
    POPULAR.forEach(function (g) {
      var box = el("div", "mcs-group"); box.appendChild(el("p", "mcs-group-title", g[0]));
      var row = el("div", "mcs-chips");
      g[1].forEach(function (l) { var a = el("a", "mcs-chip", l[0]); a.href = l[1]; row.appendChild(a); });
      box.appendChild(row); list.appendChild(box);
    });
    status.textContent = "";
  }

  function render(q) {
    if (!norm(q)) { renderPopular(); return; }
    results = search(q); active = -1; list.innerHTML = "";
    if (!results.length) {
      var none = el("div", "mcs-empty");
      none.appendChild(el("p", null, "Nothing matched “" + q + "”. Tell us what you need and we will point you to the right service."));
      var row = el("div", "mcs-chips");
      [["Tell us what you need", "/contact"], ["Browse Studio services", "/studio#services"], ["Browse business services", "/practices/"]].forEach(function (l) { var a = el("a", "mcs-chip", l[0]); a.href = l[1]; row.appendChild(a); });
      none.appendChild(row); list.appendChild(none);
      status.textContent = "No results";
      return;
    }
    var ul = el("ul", "mcs-results"); ul.setAttribute("role", "listbox"); ul.id = "mcs-listbox";
    results.forEach(function (it, i) {
      var li = el("li"); li.setAttribute("role", "option"); li.id = "mcs-opt-" + i;
      var a = el("a"); a.href = it.u; a.tabIndex = -1;
      a.appendChild(el("span", "mcs-type", it.t));
      a.appendChild(el("span", "mcs-name", it.n));
      if (it.d) a.appendChild(el("span", "mcs-desc", it.d));
      a.addEventListener("click", function () { track(q, it.u); });
      li.appendChild(a); ul.appendChild(li);
    });
    list.appendChild(ul);
    status.textContent = results.length + " results";
  }

  function setActive(i) {
    var opts = list.querySelectorAll("[role=option]");
    if (!opts.length) return;
    active = (i + opts.length) % opts.length;
    Array.prototype.forEach.call(opts, function (o, j) { o.setAttribute("aria-selected", String(j === active)); });
    input.setAttribute("aria-activedescendant", opts[active].id);
    opts[active].scrollIntoView({ block: "nearest" });
  }

  function track(q, url) {
    try { if (typeof window.gtag === "function") window.gtag("event", "search", { search_term: q, link_url: url }); } catch (e) {}
  }

  function build() {
    dlg = el("div", "mcs"); dlg.setAttribute("role", "dialog"); dlg.setAttribute("aria-modal", "true"); dlg.setAttribute("aria-label", "Find a service"); dlg.hidden = true;
    var panel = el("div", "mcs-panel");
    var top = el("div", "mcs-top");
    input = el("input", "mcs-input"); input.type = "search"; input.placeholder = "What do you need help with? e.g. wedding video, CV, WhatsApp bot";
    input.setAttribute("aria-label", "Search services"); input.setAttribute("role", "combobox"); input.setAttribute("aria-controls", "mcs-listbox"); input.setAttribute("aria-expanded", "true"); input.autocomplete = "off";
    var close = el("button", "mcs-close", "Close"); close.type = "button";
    top.appendChild(input); top.appendChild(close);
    status = el("p", "mcs-status"); status.setAttribute("aria-live", "polite");
    list = el("div", "mcs-list");
    var foot = el("p", "mcs-foot");
    foot.appendChild(document.createTextNode("Can't find it? "));
    var ask = el("a", null, "Tell us what you need"); ask.href = "/contact"; foot.appendChild(ask);
    foot.appendChild(document.createTextNode(" and we reply with the right service."));
    panel.appendChild(top); panel.appendChild(status); panel.appendChild(list); panel.appendChild(foot);
    dlg.appendChild(panel); document.body.appendChild(dlg);

    var timer;
    input.addEventListener("input", function () { clearTimeout(timer); timer = setTimeout(function () { load().then(function () { render(input.value); }); }, 80); });
    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); setActive(active + 1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); setActive(active - 1); }
      else if (e.key === "Enter") {
        var pick = results[active > -1 ? active : 0];
        if (pick) { e.preventDefault(); track(input.value, pick.u); location.href = pick.u; }
      }
    });
    close.addEventListener("click", hide);
    dlg.addEventListener("click", function (e) { if (e.target === dlg) hide(); });
    dlg.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { e.stopPropagation(); hide(); }
      if (e.key === "Tab") { // keep focus inside the dialog
        var f = dlg.querySelectorAll("input,button,a[href]:not([tabindex='-1'])"), first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  function show() {
    if (!dlg) build();
    lastFocus = document.activeElement;
    dlg.hidden = false; document.body.classList.add("mcs-lock");
    if (!input.value) renderPopular(); else load().then(function () { render(input.value); });
    input.focus(); load();
  }
  function hide() {
    dlg.hidden = true; document.body.classList.remove("mcs-lock");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  btn.addEventListener("click", function (e) { e.stopPropagation(); show(); });
  document.addEventListener("keydown", function (e) {
    var t = e.target, typing = t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable);
    if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) { e.preventDefault(); show(); }
  });
  // Deep link: any page with ?find=<words> opens the finder with that query.
  try {
    var qp = new URLSearchParams(location.search).get("find");
    if (qp) { show(); input.value = qp; load().then(function () { render(qp); }); }
  } catch (e) {}
})();
