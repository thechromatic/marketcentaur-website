// Canonical site footer: grouped link columns, one language menu, short note.
// Used by scripts/nav/apply-nav.mjs (every static page + Insights templates), scripts/build-catalog.mjs
// and scripts/build-studio.mjs. The Python builders copy it from an already-built page.
// To change the footer: edit COLUMNS or LANGS below, then run `node scripts/nav/apply-nav.mjs`.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SITE = 'https://marketcentaur.com';

export const COLUMNS = [
  ['Services', [
    ['/studio', 'Studio for individuals'],
    ['/services', 'All services'],
    ['/practices/', 'Practices'],
    ['/industries', 'Industries'],
    ['/use-cases', 'Use cases'],
    ['/recurring-services', 'Ongoing support'],
    ['/local-business', 'Local businesses, freelancers and gig workers'],
    ['/regions', 'Regions we serve'],
    ['/labs', 'Labs'],
    ['/partners', 'Partners'],
  ]],
  ['Free tools', [
    ['/ai-readiness-score', 'AI Readiness Score'],
    ['/ai-visibility-check', 'AI visibility check'],
    ['/website-enquiry-readiness', 'Website check'],
    ['/growth-check', 'Growth checks'],
    ['/automation-payback-calculator', 'Automation payback calculator'],
    ['/toolkit', 'Free toolkit'],
    ['/tools-we-use', 'Tools we use'],
    ['/briefings', 'Briefings'],
    ['/insights/', 'Insights'],
  ]],
  ['Company', [
    ['/about', 'About'],
    ['/how-it-works', 'How we engage'],
    ['/samples', 'Samples'],
    ['/faq', 'FAQs'],
    ['/press', 'Press'],
    ['/contact', 'Contact'],
  ]],
];

const LEGAL = [
  ['/privacy-policy', 'Privacy'],
  ['#cookie-settings', 'Cookie settings', ' data-cookie-settings'],
  ['/terms-of-service', 'Terms'],
  ['/refund-policy', 'Refunds'],
  ['/affiliate-disclosure', 'Affiliate disclosure'],
];

const SOCIAL = [
  ['https://www.linkedin.com/company/marketcentaur', 'LinkedIn'],
  ['https://www.instagram.com/marketcentaur', 'Instagram'],
  ['https://x.com/marketcentaur', 'X'],
];

// Versions we wrote (curated) — keep in step with LANGS in scripts/local/build.py.
export const LANGS = [
  ['/', 'en', 'English'],
  ['/es/', 'es', 'Español (Latinoamérica)'],
  ['/es-es/', 'es-ES', 'Español (España)'],
  ['/pt/', 'pt', 'Português (Brasil)'],
  ['/pt-pt/', 'pt-PT', 'Português (Portugal)'],
  ['/fr/', 'fr', 'Français'],
  ['/it/', 'it', 'Italiano'],
  ['/de/', 'de', 'Deutsch'],
  ['/hi/', 'hi', 'हिन्दी'],
  ['/bn/', 'bn', 'বাংলা'],
  ['/ur/', 'ur', 'اردو'],
  ['/ar/', 'ar', 'العربية'],
  ['/zh/', 'zh-Hans', '简体中文'],
  ['/ja/', 'ja', '日本語'],
  ['/ru/', 'ru', 'Русский'],
  ['/id/', 'id', 'Bahasa Indonesia'],
  // Indian languages, machine-translated by scripts/translate/translate.py; listed once their home page exists.
  ['/mr/', 'mr', 'मराठी'],
  ['/te/', 'te', 'తెలుగు'],
  ['/ta/', 'ta', 'தமிழ்'],
  ['/gu/', 'gu', 'ગુજરાતી'],
  ['/kn/', 'kn', 'ಕನ್ನಡ'],
  ['/ml/', 'ml', 'മലയാളം'],
  ['/pa/', 'pa', 'ਪੰਜਾਬੀ'],
  ['/or/', 'or', 'ଓଡ଼ିଆ'],
].filter(([href]) => href === '/' || fs.existsSync(path.join(ROOT_DIR, href, 'index.html')));

// Machine translation of the current page via Google Translate (target codes).
const MT = [
  ['es', 'Español'], ['fr', 'Français'], ['de', 'Deutsch'], ['pt', 'Português'], ['it', 'Italiano'],
  ['nl', 'Nederlands'], ['hi', 'हिन्दी'], ['ar', 'العربية'], ['zh-CN', '中文（简体）'], ['ja', '日本語'],
  ['ko', '한국어'], ['tr', 'Türkçe'], ['vi', 'Tiếng Việt'], ['th', 'ไทย'], ['sw', 'Kiswahili'],
];

const GLOBE = '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19M12 2.5c2.6 2.6 4 6 4 9.5s-1.4 6.9-4 9.5c-2.6-2.6-4-6-4-9.5s1.4-6.9 4-9.5z"/></svg>';

const list = (items) => '<ul>' + items.map(([href, label, attr = '']) => {
  const ext = href.startsWith('http') ? ' rel="noopener" target="_blank"' : '';
  return `<li><a href="${href}"${attr}${ext}>${label}</a></li>`;
}).join('') + '</ul>';

const col = (title, items) => `<div class="mcf-col"><h2 class="mcf-h">${title}</h2>${list(items)}</div>`;

/** urlPath: the page's own path (e.g. /about, /es/studio). Used as the no-JS fallback for machine translation. */
export function renderFooter(urlPath = '/') {
  const pageUrl = SITE + (urlPath || '/');
  const curated = LANGS.map(([href, hl, label]) =>
    `<li><a href="${href}" hreflang="${hl}" lang="${hl}">${label}</a></li>`).join('');
  const mt = MT.map(([v, l]) => `<option value="${v}">${l}</option>`).join('');
  return `<footer class="footer mc-footer">
    <div class="mcf-brand">
      <strong>MarketCentaur</strong>
      <p>AI-led transformation for every business. Serving businesses and individuals worldwide.</p>
      <p><a href="mailto:hello@marketcentaur.com">hello@marketcentaur.com</a></p>
      <details class="mcf-lang">
        <summary aria-label="Choose a language">${GLOBE}<span>Language</span></summary>
        <div class="mcf-lang-panel">
          <p class="mcf-lang-h">Written in your language</p>
          <ul class="mcf-lang-list">${curated}</ul>
          <form class="mcf-mt" action="https://translate.google.com/translate" method="get" target="_blank" rel="noopener">
            <label class="mcf-lang-h" for="mcf-mt-select">Machine-translate this page</label>
            <input type="hidden" name="sl" value="auto"><input type="hidden" name="u" value="${pageUrl}">
            <div class="mcf-mt-row"><select id="mcf-mt-select" name="tl">${mt}</select><button type="submit">Translate</button></div>
            <p class="mcf-mt-note">Opens in Google Translate.</p>
          </form>
        </div>
      </details>
      <p class="footnote">AI-assisted work, reviewed by a person before it reaches you. Scope and timelines agreed in writing.</p>
    </div>
    <nav class="mcf-cols" aria-label="Footer">
      ${COLUMNS.map(([t, items]) => col(t, items)).join('\n      ')}
      <div class="mcf-col">${'<h2 class="mcf-h">Legal</h2>' + list(LEGAL)}<h2 class="mcf-h mcf-h2">Follow us</h2>${list(SOCIAL)}</div>
    </nav>
  </footer>`;
}
