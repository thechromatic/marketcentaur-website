// Language menu (markup from scripts/nav/footer.mjs): curated language versions are plain links;
// the machine-translation form sends the current page to Google Translate.
// The footer holds the menu; a copy is cloned into the header so visitors find it at the top too.
// Both copies come from the same footer markup, so they always list the same languages.
(() => {
  "use strict";
  const nav = document.querySelector(".mc-header .mc-nav");
  const source = document.querySelector("footer .mcf-lang");
  if (nav && source && !nav.querySelector(".mc-lang")) {
    const top = source.cloneNode(true);
    top.classList.add("mc-lang");
    top.open = false;
    const label = top.querySelector("summary span");
    if (label) label.classList.add("mc-lang-label");
    // Keep ids unique on the page (the footer copy keeps its own).
    top.querySelectorAll("[id]").forEach((el) => {
      const old = el.id;
      el.id = "mc-lang-" + old;
      top.querySelectorAll(`label[for="${old}"]`).forEach((l) => { l.htmlFor = el.id; });
    });
    const search = nav.querySelector(".mc-search-btn");
    const burger = nav.querySelector(".mc-burger");
    if (search) search.after(top);
    else if (burger) burger.before(top);
    else nav.appendChild(top);
    // Phones: opening the language menu closes the open site menu.
    top.addEventListener("toggle", () => {
      if (top.open && burger && nav.classList.contains("mc-menu-open")) {
        burger.click(); // site-nav.js closes the menu; the click also reaches our outside-click handler,
        top.open = true; // so open the language menu again.
      }
    });
  }

  document.querySelectorAll("footer .mcf-lang, .mc-header .mc-lang").forEach((menu) => {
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
