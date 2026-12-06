// Footer language menu (markup from scripts/nav/footer.mjs): curated language versions are plain links;
// the machine-translation form sends the current page to Google Translate.
(() => {
  "use strict";
  document.querySelectorAll("footer .mcf-lang").forEach((menu) => {
    const form = menu.querySelector(".mcf-mt");
    if (form) {
      const u = form.querySelector('input[name="u"]');
      if (u && /^https?:/.test(location.href)) u.value = location.href.split("#")[0];
      const sel = form.querySelector("select");
      if (sel) sel.addEventListener("change", () => form.submit());
    }
    // Close on Escape or a click outside.
    document.addEventListener("click", (e) => { if (menu.open && !menu.contains(e.target)) menu.open = false; });
    menu.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && menu.open) { menu.open = false; menu.querySelector("summary").focus(); }
    });
  });
})();
