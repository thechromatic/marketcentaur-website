#!/usr/bin/env node
// Builds the free Studio kits (email-gated lead magnets) from content/studio/free-kits.json:
//   /free-kits                    hub page                     -> free-kits.html
//   /free-kits/<slug>             landing page with the form   -> free-kits/<slug>.html
//   /free-kits/<slug>/download    thank-you page (noindex)     -> free-kits/<slug>/download.html
//   free-kits/files/<file>.csv    the kit's spreadsheet, written from the JSON
// PDFs (free-kits/files/<slug>.pdf) are rendered by scripts/free-kits/render-pdfs.mjs (needs Playwright),
// so run that after changing a kit's sections.
//
// It also adds a "Free kit" capture block to the matching /studio/for/<collection> page, a short link
// on the kit's Studio offer page and a strip on the Studio hub. Each block sits between
// <!-- free-kits:start --> / <!-- free-kits:end --> markers, so re-running is safe. Run after
// build-studio.mjs and build-bundles.mjs (the nightly Build Insights workflow does).
//
//   node scripts/build-free-kits.mjs
//
// The form posts like every site form (assets/forms.js: email to hello@ plus the Make leads webhook)
// with form name "free-kit", request_type "Free kit: <name>", kit and nudge_offer fields and an
// unticked nurture_opt_in box. Only people who tick it get the follow-up emails.
// Prices: the "from" price is the Essential package from content/studio/prices.json (USD only).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GA4_BLOCK } from './seo/ga4.mjs';
import { renderNav } from './nav/nav.mjs';
import { renderFooter } from './nav/footer.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://marketcentaur.com';
const TODAY = process.env.BUILD_DATE || new Date().toISOString().slice(0, 10);
const read = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
const fail = (msg) => { console.error(`build-free-kits: ${msg}`); process.exit(1); };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const jsonld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;

const { kits } = read('content/studio/free-kits.json');
const offersRaw = read('content/studio/offers.json');
const OFFERS = new Map((Array.isArray(offersRaw) ? offersRaw : offersRaw.offers).map((o) => [o.id, o]));
const NAMES = read('content/names.json').studio || {};
const brandOf = (id) => { const n = NAMES[id]; return typeof n === 'string' ? n : n?.name || ''; };
const PRICES = fs.existsSync(path.join(ROOT, 'content/studio/prices.json')) ? read('content/studio/prices.json') : null;
const SYM = PRICES?.currency?.symbol || 'US$';
const fromPrice = (id) => { const p = PRICES?.offers?.[id]?.Essential; const usd = Array.isArray(p) ? p[0] : p?.usd; return usd ? `${SYM}${usd}` : ''; };
const { collections } = read('content/studio/collections.json');
const COLL = new Map(collections.map((c) => [c.slug, c]));

const PRICE = /(US\$|\$|₹|€|£)\s?\d|\d+\s?% off/i;
for (const k of kits) {
  if (!OFFERS.has(k.offer)) fail(`kit "${k.slug}" names unknown offer "${k.offer}"`);
  if (!COLL.has(k.collection)) fail(`kit "${k.slug}" names unknown collection "${k.collection}"`);
  if (PRICE.test(JSON.stringify(k))) fail(`price-like text in kit "${k.slug}" (prices come from prices.json only)`);
}

const pdfOf = (k) => `/free-kits/files/${k.slug}.pdf`;
const csvOf = (k) => (k.csv ? `/free-kits/files/${k.csv.file}` : '');
const promptCount = (k) => k.sections.filter((s) => s.kind === 'prompts').reduce((n, s) => n + s.items.length, 0);
const checkCount = (k) => k.sections.filter((s) => s.kind === 'checklist').reduce((n, s) => n + s.items.length, 0);
const inside = (k) => [
  `PDF: ${promptCount(k)} copy-and-paste AI prompts${checkCount(k) ? ` and a ${checkCount(k)}-point checklist` : ''}`,
  ...(k.csv ? [`Spreadsheet: ${k.csv.file.replace(/\.csv$/, '').replace(/-/g, ' ')} (CSV for Excel, Google Sheets or Numbers)`] : []),
];

// ---------- page shell ----------
const STYLE = `<style>
.capture{background:var(--surface2);border:1px solid var(--line);border-radius:18px;padding:30px;display:grid;grid-template-columns:1.1fr 1fr;gap:30px;align-items:start}
.capture h2{margin:0 0 10px}.capture p{color:var(--muted)}.capture ul{color:var(--muted);line-height:1.7;padding-left:18px;margin:12px 0 0}
.leadform .check{display:flex;gap:10px;align-items:flex-start;font-size:13px;color:var(--muted);line-height:1.5}.leadform .check input{width:auto;margin-top:3px}
.sent{display:none;padding:16px 18px;border:1px solid var(--accent);border-radius:12px;font-size:15px;line-height:1.6}
.fk-sec{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:22px 24px}
.fk-sec h3{margin:0 0 10px;font-size:18px}.fk-sec ol,.fk-sec ul{margin:0;padding-left:20px;color:var(--muted);line-height:1.65;font-size:14px}.fk-sec li{margin:0 0 8px}
.fk-offer{background:var(--surface);border:1px solid var(--accent);border-radius:16px;padding:24px 26px;display:flex;flex-wrap:wrap;gap:18px;align-items:center;justify-content:space-between}
.fk-offer p{color:var(--muted);margin:6px 0 0;max-width:640px}.fk-offer .meta{color:var(--accent);font-weight:750;font-size:13px;margin:0}
.faq details{border-top:1px solid var(--line);padding:16px 0}.faq summary{font-weight:750;cursor:pointer}.faq details p{color:var(--muted);margin:10px 0 0}
@media (max-width:820px){.capture{grid-template-columns:1fr;padding:22px}}
</style>`;

function head({ title, description, url, ogName, ld, noindex }) {
  return `<!doctype html>
<html lang="en-US">
<head>
<meta charset="utf-8">
${GA4_BLOCK}
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="${noindex ? 'noindex,follow' : 'index,follow,max-image-preview:large,max-snippet:-1'}">
<meta name="theme-color" content="#020C24">
<link rel="canonical" href="${SITE}${url}">
<link rel="icon" type="image/png" href="/assets/marketcentaur-mc-option-4-favicon.png">
<meta property="og:type" content="website">
<meta property="og:site_name" content="MarketCentaur">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${SITE}${url}">
<meta property="og:image" content="${SITE}/assets/og/${ogName}.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(title)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${SITE}/assets/og/${ogName}.png">
<link rel="stylesheet" href="/assets/site.css">
<link rel="preload" href="/assets/fonts/manrope-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/site-nav.css">
${STYLE}
${ld ? jsonld(ld) : ''}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<!-- mc-nav: generated by scripts/nav/apply-nav.mjs -->
<div class="mc-header"><div class="wrap">${renderNav(url)}</div></div>
<!-- /mc-nav -->
`;
}
const TAIL = `<div class="wrap">
  ${renderFooter()}
</div>
<script src="/assets/language-selector.js" defer></script>
<script src="/assets/site-nav.js" defer></script>
<script src="/assets/forms.js" defer></script>
</body>
</html>
`;
const crumbs = (items) => ({ '@type': 'BreadcrumbList', itemListElement: items.map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + url })) });
const faqLd = (faq) => ({ '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
const faqHtml = (faq) => faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('');

// The form, shared by the landing page and the blocks on Studio pages.
function kitForm(k, idp) {
  return `<form class="leadform" data-mc-form="free-kit" action="https://formsubmit.co/hello@marketcentaur.com" method="POST">
        <input type="hidden" name="_subject" value="Free kit: ${esc(k.name)}">
        <input type="hidden" name="_next" value="/free-kits/${k.slug}/download">
        <input type="hidden" name="request_type" value="Free kit: ${esc(k.name)}">
        <input type="hidden" name="kit" value="${k.slug}">
        <input type="hidden" name="nudge_offer" value="${k.offer}">
        <input type="text" name="_honey" style="display:none" tabindex="-1" autocomplete="off">
        <label class="small" for="${idp}-email">Email *</label>
        <input id="${idp}-email" type="email" name="email" placeholder="you@example.com" required autocomplete="email">
        <label class="small" for="${idp}-name">First name</label>
        <input id="${idp}-name" type="text" name="name" autocomplete="given-name">
        <label class="check"><input type="checkbox" name="nurture_opt_in" value="yes"> Also send me three short emails with tips for this kit and how our ${esc(brandOf(k.offer) || OFFERS.get(k.offer).short)} service can help. Unsubscribe any time.</label>
        <button class="btn primary" type="submit">Get the free kit</button>
        <p class="fine">The download page opens straight away. <a href="/privacy-policy">Privacy policy</a>.</p>
      </form>`;
}

function offerBox(k) {
  const o = OFFERS.get(k.offer); const brand = brandOf(k.offer); const from = fromPrice(k.offer);
  return `<div class="fk-offer"><div><p class="meta">Want it done for you?${from ? ` · from ${from}` : ''}</p><h3 style="margin:6px 0 0">${brand ? `${esc(brand)}: ` : ''}${esc(o.name)}</h3><p>${esc(o.card)} Made with AI tools and reviewed by a person, with a free first-draft redo.</p></div>
      <div class="actions"><a class="btn primary" href="/studio/${k.offer}#brief">Send a brief</a><a class="textlink" href="/studio/for/${k.collection}">More for ${esc(COLL.get(k.collection).name.toLowerCase())} →</a></div></div>`;
}

function kitPage(k) {
  const url = `/free-kits/${k.slug}`;
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebPage', name: k.title, description: k.description, url: SITE + url, publisher: { '@id': `${SITE}/#organization` },
      mainEntity: { '@type': 'DigitalDocument', name: k.name, description: k.short, isAccessibleForFree: true, encodingFormat: 'application/pdf', publisher: { '@id': `${SITE}/#organization` } } },
    crumbs([['Home', '/'], ['Studio', '/studio'], ['Free kits', '/free-kits'], [k.name, url]]),
    faqLd(k.faq),
  ] };
  return `${head({ title: k.title, description: k.description, url, ogName: `free-kit-${k.slug}`, ld })}
<main id="main"><div class="wrap">
  <header class="hero">
    <div class="eyebrow">Free kit · ${esc(k.tag)}</div>
    <h1>${esc(k.h1)}</h1>
    <p class="lead">${esc(k.lead)}</p>
    <div class="actions"><a class="btn primary" href="#get">Get the free kit</a><a class="textlink" href="/free-kits">All free kits →</a></div>
  </header>

  <section aria-label="In short" style="border-top:0;padding-top:0"><p class="short">${esc(k.short)}</p></section>

  <section aria-labelledby="inside-heading">
    <div class="sectionhead"><div class="eyebrow">What's inside</div><h2 id="inside-heading">What's in the ${esc(k.name.toLowerCase())}?</h2>
      <p>${inside(k).map(esc).join('. ')}. Here is a preview of each part.</p></div>
    <div class="grid g2">${k.sections.map((s) => `<div class="fk-sec"><h3>${esc(s.h)}</h3><${s.kind === 'checklist' ? 'ul' : 'ol'}>${s.items.slice(0, 2).map((i) => `<li>${esc(i)}</li>`).join('')}${s.items.length > 2 ? `<li><em>…and ${s.items.length - 2} more in the kit</em></li>` : ''}</${s.kind === 'checklist' ? 'ul' : 'ol'}></div>`).join('')}</div>
  </section>

  <section id="get" aria-labelledby="get-heading">
    <div class="capture">
      <div><div class="eyebrow">Get the kit</div><h2 id="get-heading">Where should we send it?</h2>
        <p>Enter your email and the download page opens straight away. Works with ChatGPT, Claude, Gemini or any AI assistant.</p>
        <ul>${inside(k).map((i) => `<li>${esc(i)}</li>`).join('')}</ul></div>
      ${kitForm(k, 'fk')}
    </div>
  </section>

  <section aria-labelledby="done-heading">
    <div class="sectionhead"><div class="eyebrow">Short on time?</div><h2 id="done-heading">Would you rather we did it for you?</h2></div>
    ${offerBox(k)}
  </section>

  <section class="faq" aria-labelledby="faq-heading">
    <div class="sectionhead"><div class="eyebrow">FAQ</div><h2 id="faq-heading">Questions about the kit</h2></div>
    ${faqHtml(k.faq)}
  </section>
</div></main>

${TAIL}`;
}

function downloadPage(k) {
  const url = `/free-kits/${k.slug}/download`;
  return `${head({ title: `Your free ${k.name.toLowerCase()} | MarketCentaur`, description: `Download the ${k.name.toLowerCase()} from MarketCentaur Studio.`, url, ogName: `free-kit-${k.slug}`, noindex: true })}
<main id="main"><div class="wrap">
  <header class="hero">
    <div class="eyebrow">Your free kit</div>
    <h1>Here is your ${esc(k.name.toLowerCase())}.</h1>
    <p class="lead">Download it now and bookmark this page to come back later. Copy a prompt, replace the [brackets], paste it into any AI assistant, and check every answer before you rely on it.</p>
  </header>
  <section aria-label="Downloads"><div class="grid g2">
    <article class="card"><div class="tag">PDF</div><h3>${esc(k.name)}</h3><p>${promptCount(k)} prompts${checkCount(k) ? ` and a ${checkCount(k)}-point checklist` : ''}, ready to print or keep on your phone.</p><a class="btn primary" href="${pdfOf(k)}" download>Download the PDF</a></article>
    ${k.csv ? `<article class="card"><div class="tag">Spreadsheet</div><h3>${esc(k.csv.file.replace(/\.csv$/, '').replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase()))}</h3><p>A CSV file. Open it in Excel, Google Sheets or Numbers and save it in your own format.</p><a class="btn primary" href="${csvOf(k)}" download>Download the sheet</a></article>` : ''}
  </div></section>
  <section aria-labelledby="next-heading">
    <div class="sectionhead"><div class="eyebrow">Next step</div><h2 id="next-heading">Want it done for you instead?</h2></div>
    ${offerBox(k)}
  </section>
  <section aria-labelledby="more-heading">
    <div class="sectionhead"><div class="eyebrow">More free kits</div><h2 id="more-heading">Other free kits</h2></div>
    <div class="grid g3">${kits.filter((x) => x.slug !== k.slug).slice(0, 3).map(kitCard).join('')}</div>
  </section>
</div></main>

${TAIL}`;
}

const kitCard = (k) => `<a class="card" href="/free-kits/${k.slug}"><div class="tag">Free · ${esc(k.tag)}</div><h3>${esc(k.name)}</h3><p>${esc(k.lead)}</p><span class="textlink bottom">Get the kit →</span></a>`;

const HUB_FAQ = [
  ['Are the kits really free?', 'Yes. Enter your email and the download page opens straight away. There is nothing to buy and no card needed.'],
  ['What do you do with my email?', 'We use it to know who downloaded the kit. We only send the three follow-up emails if you tick the box, and you can unsubscribe at any time. See our privacy policy.'],
  ['Which AI assistant do the prompts work with?', 'Any: ChatGPT, Claude, Gemini, Copilot or others. Replace the [brackets] with your details and check every answer before you rely on it.'],
  ['Can you do the work for me?', 'Yes. Each kit links to the MarketCentaur Studio service that does the job for you. Send a brief, get a fixed quote by email, and a person reviews the work before it reaches you.'],
];

function hubPage() {
  const url = '/free-kits';
  const title = 'Free AI Kits for Life\'s Big Moments | MarketCentaur Studio';
  const description = 'Free prompt packs, checklists and planners for weddings, holidays, job hunting, exams, family safety, creators, moving abroad and freelancing.';
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'CollectionPage', name: 'MarketCentaur free kits', description, url: SITE + url, publisher: { '@id': `${SITE}/#organization` },
      mainEntity: { '@type': 'ItemList', itemListElement: kits.map((k, i) => ({ '@type': 'ListItem', position: i + 1, name: k.name, url: `${SITE}/free-kits/${k.slug}` })) } },
    crumbs([['Home', '/'], ['Studio', '/studio'], ['Free kits', url]]),
    faqLd(HUB_FAQ),
  ] };
  return `${head({ title, description, url, ogName: 'free-kits', ld })}
<main id="main"><div class="wrap">
  <header class="hero">
    <div class="eyebrow">MarketCentaur Studio · Free kits</div>
    <h1>Free AI kits for life's big moments</h1>
    <p class="lead">Copy-and-paste AI prompts, checklists and planners for weddings, holidays, job hunting, exams, family safety, content creation, moving abroad and freelancing. Free, instant download.</p>
  </header>
  <section aria-label="In short" style="border-top:0;padding-top:0"><p class="short">MarketCentaur Studio offers ${kits.length} free kits for individuals and families anywhere. Each one is a PDF of tested AI prompts and a checklist, most with a spreadsheet, and each links to the Studio service that does the job for you if you would rather not do it yourself.</p></section>
  <section aria-labelledby="kits-heading">
    <div class="sectionhead"><div class="eyebrow">Pick a kit</div><h2 id="kits-heading">Which free kit do you need?</h2></div>
    <div class="grid g3">${kits.map(kitCard).join('')}</div>
  </section>
  <section class="faq" aria-labelledby="faq-heading">
    <div class="sectionhead"><div class="eyebrow">FAQ</div><h2 id="faq-heading">Questions about the free kits</h2></div>
    ${faqHtml(HUB_FAQ)}
  </section>
</div></main>

${TAIL}`;
}

function unsubscribePage() {
  const url = '/unsubscribe';
  return `${head({ title: 'Unsubscribe from MarketCentaur emails', description: 'Stop the follow-up emails you asked for when you downloaded a MarketCentaur free kit.', url, ogName: 'free-kits', noindex: true })}
<main id="main"><div class="wrap">
  <header class="hero">
    <div class="eyebrow">Email preferences</div>
    <h1>Unsubscribe</h1>
    <p class="lead">Confirm your email address and we will stop the follow-up emails, including any already scheduled. It can take a few minutes to take effect.</p>
  </header>
  <section aria-label="Unsubscribe form" style="border-top:0;padding-top:0">
    <div class="capture" style="grid-template-columns:1fr">
      <form class="leadform" id="unsub" data-mc-form="unsubscribe" data-mc-inline action="https://formsubmit.co/hello@marketcentaur.com" method="POST">
        <input type="hidden" name="_subject" value="Unsubscribe from free kit emails">
        <input type="hidden" name="request_type" value="Unsubscribe">
        <input type="text" name="_honey" style="display:none" tabindex="-1" autocomplete="off">
        <label class="small" for="un-email">Email *</label>
        <input id="un-email" type="email" name="email" required autocomplete="email">
        <button class="btn primary" type="submit">Unsubscribe me</button>
      </form>
      <p id="unsub-done" class="sent" role="status">Done. You won't get any more follow-up emails from us. If you change your mind, download a kit again and tick the box.</p>
    </div>
  </section>
</div></main>
<script>(function(){var e=new URLSearchParams(location.search).get('e');if(e)document.getElementById('un-email').value=e;document.addEventListener('mc:sent',function(){document.getElementById('unsub').style.display='none';document.getElementById('unsub-done').style.display='block';});})();</script>
${TAIL}`;
}

// ---------- write pages and CSVs ----------
const DIR = path.join(ROOT, 'free-kits');
fs.mkdirSync(path.join(DIR, 'files'), { recursive: true });
const slugs = new Set(kits.map((k) => k.slug));
for (const f of fs.readdirSync(DIR)) {
  if (f.endsWith('.html') && !slugs.has(f.replace(/\.html$/, ''))) fs.unlinkSync(path.join(DIR, f));
}
fs.writeFileSync(path.join(ROOT, 'free-kits.html'), hubPage());
fs.writeFileSync(path.join(ROOT, 'unsubscribe.html'), unsubscribePage());
const csvCell = (v) => (/[",\n]/.test(v) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
for (const k of kits) {
  fs.writeFileSync(path.join(DIR, `${k.slug}.html`), kitPage(k));
  fs.mkdirSync(path.join(DIR, k.slug), { recursive: true });
  fs.writeFileSync(path.join(DIR, k.slug, 'download.html'), downloadPage(k));
  if (k.csv) fs.writeFileSync(path.join(DIR, 'files', k.csv.file), [k.csv.header, ...k.csv.rows].map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n');
  if (!fs.existsSync(path.join(DIR, 'files', `${k.slug}.pdf`))) console.warn(`build-free-kits: ${k.slug}.pdf missing; run node scripts/free-kits/render-pdfs.mjs`);
}

// ---------- blocks on Studio pages ----------
const MARK = (html) => `<!-- free-kits:start -->${html}<!-- free-kits:end -->`;
const strip = (t) => t.replace(/<!-- free-kits:start -->[\s\S]*?<!-- free-kits:end -->\n?/g, '');
function inject(rel, before, html) {
  const file = path.join(ROOT, rel);
  if (!fs.existsSync(file)) return;
  let t = strip(fs.readFileSync(file, 'utf8'));
  if (html) {
    const i = t.indexOf(before);
    if (i < 0) { console.warn(`build-free-kits: anchor not found in ${rel}`); return; }
    t = t.slice(0, i) + MARK(html) + '\n' + t.slice(i);
  }
  fs.writeFileSync(file, t);
}
const BLOCK_STYLE = `<style>.fk-cap{background:var(--surface2);border:1px solid var(--line);border-radius:18px;padding:30px;display:grid;grid-template-columns:1.1fr 1fr;gap:30px;align-items:start}.fk-cap p{color:var(--muted)}.fk-cap ul{color:var(--muted);line-height:1.7;padding-left:18px}.fk-cap .check{display:flex;gap:10px;align-items:flex-start;font-size:13px;color:var(--muted);line-height:1.5}.fk-cap .check input{width:auto;margin-top:3px}@media (max-width:820px){.fk-cap{grid-template-columns:1fr;padding:22px}}</style>`;

// Collection pages: inline form before "How it works".
for (const c of collections) {
  const k = kits.find((x) => x.collection === c.slug);
  inject(`studio/for/${c.slug}.html`, '  <section aria-labelledby="how-heading">', k ? `
  <section id="free-kit" aria-labelledby="free-kit-heading">${BLOCK_STYLE}
    <div class="fk-cap">
      <div><div class="eyebrow">Free kit</div><h2 id="free-kit-heading">Prefer to start on your own? Get the free ${esc(k.name.toLowerCase())}</h2>
        <p>${esc(k.lead)}</p>
        <ul>${inside(k).map((i) => `<li>${esc(i)}</li>`).join('')}</ul>
        <p><a class="textlink" href="/free-kits/${k.slug}">See what's inside →</a></p></div>
      ${kitForm(k, `fk-${c.slug}`)}
    </div>
  </section>
` : '');
}
// Offer pages: a one-line pointer above "More from Studio" for the kit that nudges to this offer.
for (const id of OFFERS.keys()) {
  const mine = kits.filter((k) => k.offer === id);
  inject(`studio/${id}.html`, '  <section aria-labelledby="more-heading">', mine.length ? `
  <section aria-label="Free kit" style="padding-top:0;border-top:0"><p class="short">Not ready to order? ${mine.map((k) => `Get the free <a class="textlink" href="/free-kits/${k.slug}">${esc(k.name.toLowerCase())}</a>`).join(' or ')}: AI prompts and a checklist you can use today.</p></section>
` : '');
}
// Studio hub: a strip of free kits before the employers section.
inject('studio.html', '  <section aria-labelledby="employers-heading">', `
  <section id="free-kits" aria-labelledby="free-kits-heading">
    <div class="sectionhead"><div class="eyebrow">Free kits</div><h2 id="free-kits-heading">Free kits to get started on your own</h2>
      <p>Prompt packs, checklists and planners for life's big moments. Free, instant download.</p></div>
    <div class="grid g3">${kits.slice(0, 6).map(kitCard).join('')}</div>
    <p style="margin-top:16px"><a class="textlink" href="/free-kits">All ${kits.length} free kits →</a></p>
  </section>
`);

// ---------- sitemap and llms.txt ----------
function between(rel, start, end, body, anchor) {
  const file = path.join(ROOT, rel);
  let t = fs.readFileSync(file, 'utf8');
  const re = new RegExp(`${start}[\\s\\S]*?${end}\\n?`);
  const blockText = `${start}\n${body}\n${end}\n`;
  t = re.test(t) ? t.replace(re, blockText) : t.replace(anchor, `${blockText}${anchor}`);
  fs.writeFileSync(file, t);
}
between('sitemap.xml', '<!-- free-kits:start -->', '<!-- free-kits:end -->',
  [`  <url><loc>${SITE}/free-kits</loc><lastmod>${TODAY}</lastmod></url>`, ...kits.map((k) => `  <url><loc>${SITE}/free-kits/${k.slug}</loc><lastmod>${TODAY}</lastmod></url>`)].join('\n'), '</urlset>');
const llmsBody = `## Free kits (Studio lead magnets)

Free, email-gated PDFs of AI prompts and checklists (most with a spreadsheet) for individuals and families. Each links to the Studio service that does the job for you. See ${SITE}/free-kits

${kits.map((k) => `- [${k.name}](${SITE}/free-kits/${k.slug}): ${k.lead}`).join('\n')}`;
const lt = fs.readFileSync(path.join(ROOT, 'llms.txt'), 'utf8');
if (/<!-- free-kits:start -->/.test(lt)) between('llms.txt', '<!-- free-kits:start -->', '<!-- free-kits:end -->', llmsBody, '');
else fs.writeFileSync(path.join(ROOT, 'llms.txt'), lt.replace('<!-- studio:start -->', `<!-- free-kits:start -->\n${llmsBody}\n<!-- free-kits:end -->\n\n<!-- studio:start -->`));

console.log(`build-free-kits: wrote free-kits.html, ${kits.length} kit pages, ${kits.length} download pages and ${kits.filter((k) => k.csv).length} CSVs`);
