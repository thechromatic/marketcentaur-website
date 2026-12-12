/*
 * MarketCentaur Studio brief forms (pages under /studio).
 * Runs before forms.js sends the form: checks required checkbox groups, adds an order ref,
 * and writes every answer into one readable "message" field, so the email, the leads
 * workbook and the Studio quotes scenario in Make.com all get the full brief.
 */
(function () {
  "use strict";

  function ref() {
    var d = new Date();
    var ymd = String(d.getFullYear()).slice(2) + ("0" + (d.getMonth() + 1)).slice(-2) + ("0" + d.getDate()).slice(-2);
    var chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", r = "";
    for (var i = 0; i < 4; i++) r += chars.charAt(Math.floor(Math.random() * chars.length));
    return "MCS-" + ymd + "-" + r;
  }

  function summary(form) {
    var lines = [];
    form.querySelectorAll("[data-label]").forEach(function (el) {
      var label = el.getAttribute("data-label"), value = "";
      if (el.tagName === "FIELDSET") {
        value = Array.prototype.map.call(el.querySelectorAll("input:checked"), function (c) { return c.value; }).join(", ");
      } else {
        value = (el.value || "").trim();
      }
      if (value) lines.push(label + ": " + value);
    });
    return lines.join("\n");
  }

  // Capture phase, so this runs before forms.js (which listens in the bubble phase).
  document.addEventListener("submit", function (event) {
    var form = event.target;
    if (!form || !form.hasAttribute || !form.hasAttribute("data-mc-studio")) return;

    var missing = null;
    form.querySelectorAll("fieldset[data-required]").forEach(function (fs) {
      if (!missing && !fs.querySelector("input:checked")) missing = fs;
    });
    if (missing) {
      event.preventDefault();
      event.stopImmediatePropagation();
      var first = missing.querySelector("input");
      if (first) {
        first.setCustomValidity("Please choose at least one option.");
        first.reportValidity();
        missing.addEventListener("change", function () { first.setCustomValidity(""); }, { once: true });
      }
      return;
    }

    // Localized brief pages (/<lang>/studio/brief) pick the service from a list: copy its English name into the
    // hidden fields the English offer pages fill in, so email, leads sheet and Make read every brief alike.
    var pickOffer = form.querySelector("select[name=offer_id]");
    if (pickOffer && pickOffer.selectedOptions && pickOffer.selectedOptions[0]) {
      var en = pickOffer.selectedOptions[0].getAttribute("data-name") || pickOffer.value;
      ["offer", "service"].forEach(function (n) {
        var h = form.querySelector("input[name=" + n + "]");
        if (h) h.value = (n === "service" ? "Studio: " : "") + en;
      });
      var subj = form.querySelector("input[name=_subject]");
      if (subj && subj.value.indexOf(en) < 0) subj.value = "Studio brief: " + en + " " + subj.value.replace(/^Studio brief\s*/, "");
    }

    var refInput = form.querySelector("input[name=order_ref]");
    if (refInput && !refInput.value) refInput.value = ref();
    var msg = form.querySelector("input[name=message]");
    if (msg) msg.value = summary(form);
  }, true);

  document.addEventListener("mc:sent", function (event) {
    var form = event.target;
    if (!form.hasAttribute("data-mc-studio")) return;
    var box = form.parentNode.querySelector(".sent");
    var refInput = form.querySelector("input[name=order_ref]");
    if (box) {
      var r = box.querySelector(".ref");
      if (r && refInput) r.textContent = refInput.value;
      form.setAttribute("style", "display:none"); // not form.style: a field named "style" would shadow it
      box.style.display = "block";
      box.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  });
})();

// Preselect package and edition from ?package= / ?edition= (links on package cards and /studio/for pages),
// and from the "Choose" buttons without reloading the page.
(function () {
  "use strict";
  function pick(name, value) {
    if (!value) return;
    document.querySelectorAll("form[data-mc-studio] select[name=" + name + "]").forEach(function (sel) {
      Array.prototype.forEach.call(sel.options, function (o) { if (o.value === value || o.text === value) sel.value = o.value; });
    });
  }
  function fromUrl() {
    var q = new URLSearchParams(location.search);
    pick("offer_id", q.get("offer"));
    pick("country", q.get("country"));
    pick("studio_package", q.get("package"));
    pick("edition", q.get("edition"));
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("[data-pick-package],[data-pick-edition]");
    if (!a) return;
    e.preventDefault();
    pick("studio_package", a.getAttribute("data-pick-package"));
    pick("edition", a.getAttribute("data-pick-edition"));
    var brief = document.getElementById("brief");
    if (brief) brief.scrollIntoView({ behavior: "smooth", block: "start" });
    if (history.replaceState) history.replaceState(null, "", a.getAttribute("href"));
  });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fromUrl); else fromUrl();
})();

// Localized brief pages: show country names in the page language (values stay in English for the quote scenario).
(function () {
  "use strict";
  function run() {
    document.querySelectorAll("select[data-localize-regions]").forEach(function (sel) {
      var names;
      try { names = new Intl.DisplayNames([sel.getAttribute("data-localize-regions")], { type: "region" }); } catch (e) { return; }
      var opts = Array.prototype.slice.call(sel.options).filter(function (o) { return o.getAttribute("data-cc"); });
      opts.forEach(function (o) { try { o.text = names.of(o.getAttribute("data-cc")) || o.text; } catch (e) { /* keep English */ } });
      var other = Array.prototype.slice.call(sel.options).filter(function (o) { return o.value === "Other"; })[0];
      var coll = typeof Intl.Collator === "function" ? new Intl.Collator(sel.getAttribute("data-localize-regions")) : null;
      opts.sort(function (a, b) { return coll ? coll.compare(a.text, b.text) : (a.text < b.text ? -1 : 1); })
        .forEach(function (o) { sel.insertBefore(o, other || null); });
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run); else run();
})();
