#!/usr/bin/env node
// Builds MarketCentaur Studio (done-for-you AI services for individuals and families):
//   /studio            hub page          -> studio.html
//   /studio/<offer-id> one page per offer -> studio/<offer-id>.html
// from content/studio/offers.json. Also refreshes the Studio entries in sitemap.xml and llms.txt.
//
//   node scripts/build-studio.mjs
//
// Package prices come only from content/studio/prices.json (the global USD list price is the only price shown; the inr field is kept for quotes only, never rendered); offers.json
// and collections.json stay price-free. Each offer page has a brief form; forms.js sends it by email,
// to the leads workbook, and to the Studio quotes scenario in Make.com, which emails a quote with
// payment links (see content/studio/README.md).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GA4_BLOCK } from './seo/ga4.mjs';
import { renderNav } from './nav/nav.mjs';
import { renderFooter } from './nav/footer.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://marketcentaur.com';
const { offers } = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/studio/offers.json'), 'utf8'));
const TODAY = new Date().toISOString().slice(0, 10);

// Packages and personalised editions (content/studio/packages.json) and collection pages by life moment
// (content/studio/collections.json, built to /studio/for/<slug>).
const PKG = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/studio/packages.json'), 'utf8'));
const { collections } = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/studio/collections.json'), 'utf8'));
const fail = (msg) => { console.error(`build-studio: ${msg}`); process.exit(1); };
for (const o of offers) {
  const p = PKG.offers[o.id];
  if (!p) fail(`no packages for offer "${o.id}" in packages.json`);
  if (p.packages.map((x) => x.name).join('|') !== PKG.tiers.join('|')) fail(`offer "${o.id}" packages must be ${PKG.tiers.join(', ')}`);
  o.packages = p.packages; o.editions = p.editions || [];
}
for (const id of Object.keys(PKG.offers)) if (!offers.some((o) => o.id === id)) fail(`packages.json names unknown offer "${id}"`);
for (const c of collections) for (const k of c.picks) {
  const o = offers.find((x) => x.id === k.offer);
  if (!o) fail(`collection "${c.slug}" names unknown offer "${k.offer}"`);
  if (!PKG.tiers.includes(k.package)) fail(`collection "${c.slug}" names unknown package "${k.package}"`);
  if (k.edition && !o.editions.some((e) => e.name === k.edition)) fail(`collection "${c.slug}" names unknown edition "${k.edition}" for "${k.offer}"`);
}

// Public package prices (content/studio/prices.json). Every offer needs all three packages priced.
const PRICES = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/studio/prices.json'), 'utf8'));
const PAY = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/studio/payments.json'), 'utf8'));
for (const id of Object.keys(PRICES.offers)) if (!offers.some((o) => o.id === id)) fail(`prices.json names unknown offer "${id}"`);
for (const o of offers) {
  const pr = PRICES.offers[o.id];
  if (!pr) fail(`no prices for offer "${o.id}" in prices.json`);
  for (const p of o.packages) {
    const v = pr[p.name];
    if (!Array.isArray(v) || !(v[0] > 0) || !(v[1] > 0)) fail(`price missing for "${o.id}" ${p.name} in prices.json`);
    p.listPrice = v[0]; p.localPrice = v[1]; p.monthly = v[2] === 'monthly';
  }
  o.fromList = Math.min(...o.packages.map((p) => p.listPrice));
  o.fromLocal = Math.min(...o.packages.map((p) => p.localPrice));
}
const usd = (n) => `${PRICES.currency.symbol}${n.toLocaleString('en-US')}`;
const priceOf = (p) => `${p.monthly ? 'Starting ' : ''}${usd(p.listPrice)}${p.monthly ? ' a month' : ''}`;
const fromText = (o) => `Starting ${usd(o.fromList)}`;
const STUDIO_FROM = `Prices starting ${usd(Math.min(...offers.map((o) => o.fromList)))}`;
// Free first-draft redo (owner-approved 6 Dec 2026). Studio pages only; legal pages and refund terms unchanged.
const REDO = 'If the first version misses what your brief asked for, we redo it once from scratch at no extra cost, before your rounds of changes begin.';
const EX = PRICES.express; const BUN = PRICES.bundle;
const PRICE_NOTE = `Prices are in US dollars and cover the package as described. ${PAY.conversion} Optional extras are priced in your quote, and express delivery adds ${EX.percent}% (minimum ${usd(EX.minUsd)}) when we can confirm the date. Free first-draft redo: ${REDO} Order two or more services in one brief and save ${BUN.percent}% on the total.`;

// Brand names (content/names.json): shown beside the descriptive name. Ids, form values and
// Prices sheet Offer IDs stay unchanged. A missing name only warns.
const NAMES = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/names.json'), 'utf8'));
for (const o of offers) {
  o.brand = NAMES.studio[o.id] || '';
  if (!o.brand) console.warn(`build-studio: no brand name for Studio offer ${o.id} in content/names.json`);
}
const brandHtml = (x) => (x.brand ? `<span class="mc-brand">${esc(x.brand)}</span> ` : '');

// Business twins: an offer's "forTeams" lists catalog service ids (content/catalog/) for teams and employers.
const CATALOG = new Map();
for (const f of ['practices-1.json', 'practices-2.json']) {
  for (const p of JSON.parse(fs.readFileSync(path.join(ROOT, 'content/catalog', f), 'utf8'))) {
    for (const s of p.offers) CATALOG.set(s.id, { ...s, brand: NAMES.services[s.id] || '', url: `/practices/${p.slug}#${s.id}`, practice: p.name });
  }
}
for (const o of offers) for (const id of o.forTeams || []) if (!CATALOG.has(id)) { console.error(`build-studio: unknown catalog service "${id}" in offer "${o.id}"`); process.exit(1); }
const NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
const count = (n) => NUM[n] || String(n);
const cap = (w) => w[0].toUpperCase() + w.slice(1);

// Guard: no hand-typed prices in offer or collection copy (prices live in prices.json only).
const PRICE = /(₹|\$|€|£|\bINR\b|\bUSD\b|\bRs\.?\s?\d|\d+\s?%\s?off)/i;
for (const o of offers) {
  const text = JSON.stringify(o);
  if (PRICE.test(text)) { console.error(`build-studio: price-like text in offer "${o.id}"`); process.exit(1); }
}
for (const c of collections) if (PRICE.test(JSON.stringify(c))) fail(`price-like text in collection "${c.slug}"`);

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const lc = (s) => s.toLowerCase().replace(/\bai\b/g, 'AI');
const jsonld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;

const COUNTRIES = ['Australia', 'Canada', 'Germany', 'India', 'New Zealand', 'Saudi Arabia', 'Singapore', 'United Arab Emirates', 'United Kingdom', 'United States', 'Other'];

const FOOTER = `<div class="wrap">
  ${renderFooter()}
</div>`;

const STYLE = `<style>
.leadform select{width:100%;padding:12px 14px;border-radius:9px;border:1px solid var(--line);background:var(--bg);color:var(--text);font:inherit;font-size:14px}
.leadform label.small{font-weight:700;margin-top:6px}
.leadform .check{display:flex;gap:10px;align-items:flex-start;font-size:14px;color:var(--muted);line-height:1.5}.leadform .check input{width:auto;margin-top:3px}
.leadform fieldset{border:0;padding:0;margin:6px 0 0;display:grid;gap:8px}.leadform legend{font-size:13px;font-weight:700;margin-bottom:6px}
.leadform .row2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.brief{background:var(--surface2);border:1px solid var(--line);border-radius:18px;padding:30px;display:grid;grid-template-columns:.9fr 1.1fr;gap:30px;align-items:start}
.brief p{color:var(--muted)}
.sent{display:none;padding:18px 20px;border:1px solid var(--accent);border-radius:12px;font-size:15px;line-height:1.6}
.pkgs .card h3{margin-bottom:4px}.pkgs .best{color:var(--muted);font-size:14px;margin:0 0 12px}.pkgs .when{font-size:13px;color:var(--accent);font-weight:700;margin:4px 0 14px}
.pkgs .card.mid{border-color:var(--accent)}
.pkgs .price{font-size:30px;font-weight:800;margin:2px 0 0;color:var(--text)}.pkgs .price .loc{display:block;font-size:13px;font-weight:600;color:var(--muted);margin-top:2px}
.from{font-size:14px;font-weight:800;color:var(--accent);margin:0 0 10px}
.pricenote{font-size:14px;color:var(--muted);max-width:860px;margin-top:20px;line-height:1.6}
.eds .card p{font-size:14px}.eds .card .for{color:var(--accent);font-size:13px;font-weight:700;margin:0 0 6px}
.pick .meta{font-size:13px;color:var(--accent);font-weight:700;margin:0 0 8px}
.short{font-size:17px;line-height:1.65;max-width:820px;color:var(--muted)}
.pay{display:flex;flex-wrap:wrap;gap:10px;margin:8px 0 0}.pay span{font-size:13px;padding:7px 12px;border:1px solid var(--line);border-radius:99px;color:var(--muted)}
@media (max-width:820px){.brief{grid-template-columns:1fr;padding:22px}.leadform .row2{grid-template-columns:1fr}}
</style>`;

// hreflang links to /<lang>/studio, written by scripts/local/build.py; kept across rebuilds
// Per-offer hreflang links to /<lang>/studio/<offer>, written by scripts/local/build.py; kept across rebuilds
const keepHreflang = (url) => { try { const m = fs.readFileSync(path.join(ROOT, url.replace(/^\//, '') + '.html'), 'utf8').match(/\n<!-- hreflang:start -->[\s\S]*?<!-- hreflang:end -->/); return m ? m[0] : ''; } catch { return ''; } };
const HREFLANG = (() => { try { const m = fs.readFileSync(path.join(ROOT, 'studio.html'), 'utf8').match(/\n<!-- hreflang:start -->[\s\S]*?<!-- hreflang:end -->/); return m ? m[0] : ''; } catch { return ''; } })();

function head({ title, description, url, ogName, ld }) {
  return `<!doctype html>
<html lang="en-US">
<head>
<meta charset="utf-8">
${GA4_BLOCK}
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1">
<meta name="theme-color" content="#020C24">
<link rel="canonical" href="${SITE}${url}">${url === '/studio' ? HREFLANG : keepHreflang(url)}
<link rel="icon" type="image/png" href="/assets/marketcentaur-mc-option-4-favicon.png">
<link rel="manifest" href="/studio.webmanifest">
<link rel="apple-touch-icon" href="/assets/pwa/apple-touch-icon.png">
<meta name="apple-mobile-web-app-title" content="Studio">
<script src="/assets/pwa/register.js" defer></script>
<meta property="og:type" content="website">
<meta property="og:site_name" content="MarketCentaur Studio">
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
${jsonld(ld)}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<!-- mc-nav: generated by scripts/nav/apply-nav.mjs -->
<div class="mc-header"><div class="wrap">${renderNav(url)}</div></div>
<!-- /mc-nav -->
`;
}

const TAIL = (extra = '') => `${FOOTER}
<script src="/assets/language-selector.js" defer></script>
<script src="/assets/site-nav.js" defer></script>
<script src="/assets/studio.js" defer></script>
<script src="/assets/forms.js" defer></script>
${extra}</body>
</html>
`;

const crumbs = (items) => ({ '@type': 'BreadcrumbList', itemListElement: items.map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + url })) });
const faqLd = (faq) => ({ '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
const faqHtml = (faq) => `<div class="faqlist">${faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>`;

const PAY_LIVE = PAY.methods.filter((m) => m.live);
const PAY_CHIPS = `<div class="pay" aria-label="Payment options">${PAY_LIVE.map((m) => `<span>${esc(m.label)}</span>`).join('')}</div>`;
const PAY_TEXT = PAY.text;

function teamsSection(o) {
  const list = (o.forTeams || []).map((id) => CATALOG.get(id));
  if (!list.length) return '';
  return `
  <section aria-labelledby="teams-heading">
    <div class="sectionhead"><div class="eyebrow">For teams and employers</div><h2 id="teams-heading">Need this for your team, clients or staff?</h2>
      <p>The same work, scoped for organisations. Each business service starts with a short scoping call and a fixed quote.</p></div>
    <div class="grid g3">${list.map((x) => `<article class="card"><div class="tag">For business · ${esc(x.practice)}</div><h3>${brandHtml(x)}${esc(x.name)}</h3><p>${esc(x.summary)}</p><a class="textlink bottom" href="${x.url}">See what's included →</a></article>`).join('')}</div>
  </section>
`;
}

function packagesSection(o) {
  return `
  <section id="packages" aria-labelledby="packages-heading">
    <div class="sectionhead"><div class="eyebrow">Packages</div><h2 id="packages-heading">Which ${esc(lc(o.short))} package fits?</h2>
      <p>Three fixed-scope packages at fixed prices. Pick one in the brief, or ask us to suggest one. We confirm the total and delivery date by email before you pay; delivery times count from payment and receiving your materials.</p></div>
    <div class="grid g3 pkgs">${o.packages.map((p, i) => `<article class="card${i === 1 ? ' mid' : ''}"><div class="tag">${i === 1 ? 'Our usual pick' : 'Package'}</div><h3>${esc(p.name)}</h3><p class="price">${priceOf(p)}</p><p class="best">${esc(p.bestFor)}</p><ul class="list">${p.includes.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><p class="when">Usual delivery: ${esc(p.delivery)}</p><a class="btn bottom" href="?package=${encodeURIComponent(p.name)}#brief" data-pick-package="${esc(p.name)}">Choose ${esc(p.name)}</a></article>`).join('')}</div>
    <p class="pricenote">${esc(PRICE_NOTE)}</p>
  </section>
`;
}

function editionsSection(o) {
  if (!o.editions.length) return '';
  return `
  <section id="editions" aria-labelledby="editions-heading">
    <div class="sectionhead"><div class="eyebrow">Made for you</div><h2 id="editions-heading">Personalised editions</h2>
      <p>Every order is made for one person or family. These editions shape the work for your country, culture, occasion or stage of life. Any package can be ordered in any edition.</p></div>
    <div class="grid g3 eds">${o.editions.map((e) => `<article class="card"><h3>${esc(e.name)}</h3><p class="for">${esc(e.for)}</p><p>${esc(e.changes)}</p><a class="textlink bottom" href="?edition=${encodeURIComponent(e.name)}#brief" data-pick-edition="${esc(e.name)}">Choose this edition →</a></article>`).join('')}</div>
  </section>
`;
}

function field(o, f) {
  const id = `f-${o.id}-${f.name}`;
  const req = f.required ? ' required' : '';
  const star = f.required ? ' *' : '';
  const ph = f.placeholder ? ` placeholder="${esc(f.placeholder)}"` : '';
  const lab = `<label class="small" for="${id}">${esc(f.label)}${star}</label>`;
  switch (f.type) {
    case 'textarea': return `${lab}<textarea id="${id}" name="${f.name}" rows="4" data-label="${esc(f.label)}"${ph}${req}></textarea>`;
    case 'select': return `${lab}<select id="${id}" name="${f.name}" data-label="${esc(f.label)}"${req}><option value="">Choose…</option>${f.options.map((x) => `<option>${esc(x)}</option>`).join('')}</select>`;
    case 'checkboxes': return `<fieldset data-label="${esc(f.label)}"${f.required ? ' data-required' : ''}><legend>${esc(f.label)}${star}</legend>${f.options.map((x) => `<label class="check"><input type="checkbox" name="${f.name}" value="${esc(x)}"> ${esc(x)}</label>`).join('')}</fieldset>`;
    default: return `${lab}<input id="${id}" type="${f.type}" name="${f.name}" data-label="${esc(f.label)}"${ph}${req}>`;
  }
}

function briefForm(o) {
  return `<form class="leadform" data-mc-form="studio-${o.id}" data-mc-studio data-mc-inline action="https://formsubmit.co/hello@marketcentaur.com" method="POST">
        <input type="hidden" name="_subject" value="Studio brief: ${esc(o.name)}">
        <input type="hidden" name="request_type" value="Studio order">
        <input type="hidden" name="offer_id" value="${o.id}">
        <input type="hidden" name="offer" value="${esc(o.name)}">
        <input type="hidden" name="service" value="Studio: ${esc(o.name)}">
        <input type="hidden" name="service_category" value="Studio">
        <input type="hidden" name="order_ref" value="">
        <input type="hidden" name="message" value="">
        <input type="text" name="_honey" style="display:none" tabindex="-1" autocomplete="off">
        <div class="row2"><div><label class="small" for="s-name-${o.id}">Your name *</label><input id="s-name-${o.id}" type="text" name="name" required autocomplete="name"></div>
        <div><label class="small" for="s-email-${o.id}">Email *</label><input id="s-email-${o.id}" type="email" name="email" required autocomplete="email" placeholder="Your quote is sent here"></div></div>
        <div class="row2"><div><label class="small" for="s-wa-${o.id}">WhatsApp or phone (optional)</label><input id="s-wa-${o.id}" type="tel" name="whatsapp" autocomplete="tel" placeholder="With country code"></div>
        <div><label class="small" for="s-country-${o.id}">Country *</label><select id="s-country-${o.id}" name="country" required><option value="">Choose…</option>${COUNTRIES.map((c) => `<option>${c}</option>`).join('')}</select></div></div>
        <div class="row2"><div>${field(o, { name: 'studio_package', label: 'Package', type: 'select', required: true, options: [...PKG.tiers, 'Not sure, please suggest'] })}</div>
        <div>${o.editions.length ? field(o, { name: 'edition', label: 'Edition', type: 'select', options: ['Standard', ...o.editions.map((e) => e.name), 'Not sure, please suggest'] }) : ''}</div></div>
        ${o.fields.map((f) => field(o, f)).join('\n        ')}
        <label class="small" for="s-notes-${o.id}">Anything else? (optional)</label>
        <textarea id="s-notes-${o.id}" name="notes" rows="3" data-label="Other notes"></textarea>
        <label class="check"><input type="checkbox" name="consent" value="yes" required><span>I have the right to share the photos, documents and personal details in this brief, and I agree to the <a class="textlink" href="/terms-of-service#studio">terms</a>, <a class="textlink" href="/refund-policy">refund policy</a> and <a class="textlink" href="/privacy-policy">privacy policy</a>. *</span></label>
        <button class="btn primary" type="submit">Send brief and get my quote</button>
        <p class="fine">No payment now. We email your quote with secure payment options, usually within one working day.</p>
      </form>
      <div class="sent" role="status"><strong>Thank you, your brief is in.</strong><br>Your order ref is <strong class="ref"></strong>. We'll email your quote with payment options, usually within one working day. Reply to that email if you'd like to change anything.</div>`;
}

function offerPage(o) {
  const url = `/studio/${o.id}`;
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'Service', name: o.name, ...(o.brand ? { alternateName: `MarketCentaur Studio ${o.brand}` } : {}), description: o.description, url: SITE + url, serviceType: o.name, audience: { '@type': 'PeopleAudience', audienceType: 'Individuals and families' }, areaServed: 'Worldwide', provider: { '@id': `${SITE}/#organization` },
      hasOfferCatalog: { '@type': 'OfferCatalog', name: `${o.name} packages`, itemListElement: o.packages.map((p) => ({ '@type': 'Offer', name: `${o.name}: ${p.name}`, description: `${p.bestFor}. Includes: ${p.includes.join('; ')}. Usual delivery: ${p.delivery}.`, url: `${SITE}${url}#packages`, price: String(p.listPrice), priceCurrency: 'USD', availability: 'https://schema.org/InStock', ...(p.monthly ? { priceSpecification: { '@type': 'UnitPriceSpecification', price: String(p.listPrice), priceCurrency: 'USD', unitText: 'MONTH' } } : {}) })) } },
    crumbs([['Home', '/'], ['Studio', '/studio'], [o.short, url]]),
    faqLd(o.faq),
  ] };
  const others = offers.filter((x) => x.id !== o.id).slice(0, 3);
  return `${head({ title: o.title, description: o.description, url, ogName: `studio-${o.id}`, ld })}
<main id="main"><div class="wrap">
  <header class="hero">
    <div class="eyebrow">MarketCentaur Studio · ${o.brand ? `${esc(o.brand)} · ` : ''}${esc(o.tag)}</div>
    <h1>${esc(o.headline)}</h1>
    <p class="lead">${esc(o.lead)}</p>
    <p class="from">${fromText(o)} · <a class="textlink" href="#packages">See packages</a></p>
    <div class="actions">
      <a class="btn primary" href="#brief">Send a brief</a>
      <a class="textlink" href="/studio">All Studio services →</a>
    </div>
  </header>

  <section aria-labelledby="gets-heading">
    <div class="grid g2">
      <div><div class="eyebrow">What you get</div><h2 id="gets-heading" style="margin:0 0 16px">${o.brand ? `${esc(o.brand)}: ${esc(lc(o.name))}` : esc(o.name)}, done for you</h2>
        <ul class="list">${o.gets.map((g) => `<li>${esc(g)}</li>`).join('')}</ul></div>
      <div><div class="eyebrow">Good for</div><h2 style="margin:0 0 16px">Who it's for</h2>
        <ul class="list">${o.goodFor.map((g) => `<li>${esc(g)}</li>`).join('')}</ul></div>
    </div>
  </section>

${packagesSection(o)}${editionsSection(o)}
  <section aria-labelledby="how-heading">
    <div class="sectionhead"><div class="eyebrow">How it works</div><h2 id="how-heading">How do I order?</h2>
      <p>Send a short brief. We reply with a quote by email, with secure payment options. Work starts once you've paid, and a person reviews everything before it reaches you.</p></div>
    <div class="grid g3">${o.steps.map(([t, d], i) => `<div class="step"><div class="n">STEP ${i + 1}</div><h3>${esc(t)}</h3><p>${esc(d)}</p></div>`).join('')}</div>
    <p style="color:var(--muted);margin-top:22px"><strong style="color:var(--text)">What we need from you:</strong> ${esc(o.needs)}</p>
  </section>

  <section id="brief" aria-labelledby="brief-heading">
    <div class="brief">
      <div><div class="eyebrow">Send a brief</div><h2 id="brief-heading" style="font-size:28px;margin:0 0 10px">Get your quote for ${esc(lc(o.short))}</h2>
        <p>Fill in what you can. The more detail you share, the more accurate the quote. You don't pay anything now.</p>
        <p>Your package price is on this page. We email you the confirmed total, delivery date and payment options, usually within one working day. ${PAY_TEXT}</p>${PAY_CHIPS}
        <p style="margin-top:18px">Questions first? Write to <a class="textlink" href="mailto:hello@marketcentaur.com">hello@marketcentaur.com</a>.</p></div>
      <div>${briefForm(o)}</div>
    </div>
  </section>

  <section aria-labelledby="faq-heading">
    <div class="sectionhead"><div class="eyebrow">FAQ</div><h2 id="faq-heading">Questions about ${esc(lc(o.short))}</h2></div>
    ${faqHtml(o.faq)}
  </section>
${teamsSection(o)}
  <section aria-labelledby="more-heading">
    <div class="sectionhead"><div class="eyebrow">More from Studio</div><h2 id="more-heading">You might also like</h2></div>
    <div class="grid g3">${others.map((x) => `<article class="card"><div class="tag">${esc(x.tag)}</div><h3>${brandHtml(x)}${esc(x.name)}</h3><p class="from">${fromText(x)}</p><p>${esc(x.card)}</p><a class="textlink bottom" href="/studio/${x.id}">See ${esc(lc(x.short))} →</a></article>`).join('')}</div>
  </section>
</div></main>

${TAIL()}`;
}

function collectionPage(c) {
  const url = `/studio/for/${c.slug}`;
  const picks = c.picks.map((k) => ({ ...k, o: offers.find((x) => x.id === k.offer) }));
  const href = (k) => `/studio/${k.offer}?package=${encodeURIComponent(k.package)}${k.edition ? `&edition=${encodeURIComponent(k.edition)}` : ''}#brief`;
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'CollectionPage', name: `MarketCentaur Studio for ${c.name.toLowerCase()}`, description: c.description, url: SITE + url, publisher: { '@id': `${SITE}/#organization` },
      mainEntity: { '@type': 'ItemList', itemListElement: picks.map((k, i) => ({ '@type': 'ListItem', position: i + 1, name: k.o.name, url: `${SITE}/studio/${k.offer}` })) } },
    crumbs([['Home', '/'], ['Studio', '/studio'], [c.name, url]]),
    faqLd(c.faq),
  ] };
  const others = collections.filter((x) => x.slug !== c.slug);
  return `${head({ title: c.title, description: c.description, url, ogName: `studio-for-${c.slug}`, ld })}
<main id="main"><div class="wrap">
  <header class="hero">
    <div class="eyebrow">MarketCentaur Studio · ${esc(c.tag)}</div>
    <h1>${esc(c.h1)}</h1>
    <p class="lead">${esc(c.lead)}</p>
    <div class="actions">
      <a class="btn primary" href="#picks">See what fits</a>
      <a class="textlink" href="/studio">All Studio services →</a>
    </div>
  </header>

  <section aria-label="In short" style="border-top:0;padding-top:0">
    <p class="short">${esc(c.short)}</p>
  </section>

  <section id="picks" aria-labelledby="picks-heading">
    <div class="sectionhead"><div class="eyebrow">Our picks</div><h2 id="picks-heading">What can Studio do for ${esc(lc(c.name))}?</h2>
      <p>Each pick shows the edition and package that usually fit. You can change both in the brief, and every order gets its own quote by email.</p></div>
    <div class="grid g2">${picks.map((k) => `<article class="card pick"><div class="tag">${esc(k.o.tag)}</div><h3>${brandHtml(k.o)}${esc(k.o.name)}</h3><p class="meta">${k.edition ? `${esc(k.edition)} · ` : ''}${esc(k.package)} package · ${priceOf(k.o.packages.find((p) => p.name === k.package))}</p><p>${esc(k.why)}</p><div class="actions" style="margin-top:auto"><a class="btn" href="${href(k)}">Send a brief</a><a class="textlink" href="/studio/${k.offer}#packages">Compare packages →</a></div></article>`).join('')}</div>
    <p style="color:var(--muted);margin-top:22px"><strong style="color:var(--text)">Ordering more than one?</strong> ${esc(c.bundle)} Two or more services in one brief save ${BUN.percent}% on the total.</p>
    <p class="pricenote">${esc(PRICE_NOTE)}</p>
  </section>

  <section aria-labelledby="how-heading">
    <div class="sectionhead"><div class="eyebrow">How it works</div><h2 id="how-heading">How does ordering work?</h2>
      <p>No sign-up and no payment up front. ${PAY_TEXT}</p></div>
    <div class="grid g3">
      <div class="step"><div class="n">STEP 1</div><h3>Send a brief</h3><p>Pick a service, a package and an edition, and tell us what you need and by when.</p></div>
      <div class="step"><div class="n">STEP 2</div><h3>Confirm and pay</h3><p>We email the confirmed total, delivery date and secure payment options, usually within one working day.</p></div>
      <div class="step"><div class="n">STEP 3</div><h3>Review and receive</h3><p>We make it, a person reviews it, you see a first version, and we deliver the final files after your changes.</p></div>
    </div>
  </section>

  <section aria-labelledby="faq-heading">
    <div class="sectionhead"><div class="eyebrow">FAQ</div><h2 id="faq-heading">Questions from ${esc(lc(c.name))}</h2></div>
    ${faqHtml(c.faq)}
  </section>

  <section aria-labelledby="more-heading">
    <div class="sectionhead"><div class="eyebrow">More from Studio</div><h2 id="more-heading">Studio for other moments</h2></div>
    <div class="grid g3">${others.slice(0, 3).map((x) => `<a class="card" href="/studio/for/${x.slug}"><div class="tag">${esc(x.tag)}</div><h3>${esc(x.name)}</h3><p>${esc(x.lead)}</p><span class="textlink bottom">See picks →</span></a>`).join('')}</div>
  </section>
</div></main>

${TAIL()}`;
}

const HUB_FAQ = [
  ['What is MarketCentaur Studio?', 'Studio is the part of MarketCentaur that makes things for individuals and families: videos, profiles, career documents, channels, study packs and personal AI setups. We use AI tools to work quickly, and a person reviews every piece before it reaches you.'],
  ['How much do Studio services cost?', `Every service has three fixed-price packages, shown on its page. Prices start at ${usd(Math.min(...offers.map((o) => o.fromList)))} for a template or prompt pack and most single services start between ${usd(25)} and ${usd(49)}. ${PRICE_NOTE}`],
  ['Why do you still ask for a brief?', 'The brief tells us your names, dates, language, documents and deadline, so the work fits you. We email the confirmed total and delivery date with secure payment options, usually within one working day, and you pay only if you accept.'],
  ['How can I pay?', `${PAY_TEXT} The options are listed in your quote email.`],
  ['What are the Essential, Signature and Complete packages?', 'Every Studio service comes in three fixed-scope packages. Essential covers the core job, Signature adds the extras most people want, and Complete covers bigger or multi-person orders. Each package lists its price, what is included and its usual delivery time.'],
  ['What if I want changes?', `${REDO} After that, each order includes the rounds of changes listed in its package. Bigger changes to the brief after work has started may be quoted separately, and we always tell you before doing extra work.`],
  ['Can I cancel or get a refund?', 'Yes, you get a full refund if you cancel before we start work, and always if we can\'t deliver what we quoted. Once work has started, orders aren\'t refundable because they are made for you alone. Everything is delivered digitally. See the Refund and Cancellation Policy at marketcentaur.com/refund-policy.'],
  ['Which countries do you work with?', 'Customers anywhere. Everything is done online, in English and a growing list of other languages. Prices are listed in US dollars, and your bank or PayPal converts them when you pay.'],
  ['Is this for businesses too?', 'Studio is for personal orders. Most Studio services have a business version, such as occasion videos for staff and clients, executive AI assistant setup, career transition support for departing staff and personal AI help as an employee benefit. Each one is listed on its Studio page and in our services for businesses.'],
];

function hubPage() {
  const url = '/studio';
  const title = 'MarketCentaur Studio: Done-for-You AI Services for Individuals';
  const description = 'Occasion videos, CVs, AI coaching, research reports, family digital safety, event kits and study packs, made with AI and checked by a person.';
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'CollectionPage', name: 'MarketCentaur Studio', description, url: SITE + url, publisher: { '@id': `${SITE}/#organization` },
      mainEntity: { '@type': 'ItemList', itemListElement: offers.map((o, i) => ({ '@type': 'ListItem', position: i + 1, name: o.name, url: `${SITE}/studio/${o.id}` })) } },
    crumbs([['Home', '/'], ['Studio', url]]),
    faqLd(HUB_FAQ),
  ] };
  return `${head({ title, description, url, ogName: 'studio', ld })}
<main id="main"><div class="wrap">
  <header class="hero">
    <div class="eyebrow">MarketCentaur Studio</div>
    <h1>Done for you. Done fast. Done brilliantly.</h1>
    <p class="lead">The easiest way to get the wedding video, the CV that lands interviews, the speech for Saturday or the exam plan you need, with zero prompting and zero learning curve. Pick a service, see the price, send a short brief and get your quote with a payment link by email. We make it with AI tools, a person checks every piece, and if the first version misses your brief, we redo it free. ${STUDIO_FROM}.</p>
    <div class="actions">
      <a class="btn primary" href="#services">Choose a service</a>
      <a class="btn" href="#why-studio">Why not do it yourself?</a>
      <a class="textlink" href="/services">Looking for services for your business? →</a>
    </div>
  </header>

  <section id="why-studio" aria-labelledby="why-studio-heading">
    <div class="sectionhead"><div class="eyebrow">Why Studio</div><h2 id="why-studio-heading">Why spend your evening fighting AI tools?</h2>
      <p>You could spend hours prompting, fixing and redoing. Or you could send a short brief and get the finished thing.</p></div>
    <div class="grid g3">
      <article class="card"><div class="tag">Versus DIY with AI</div><h3>No prompting, no fixing</h3><p>We write the prompts, fix what the tools get wrong and finish the details. A person checks every piece before it reaches you.</p></article>
      <article class="card"><div class="tag">Versus hourly freelancers</div><h3>The price before you pay</h3><p>Every package has a fixed price on this page. One brief, one quote, one payment, and no meter running while we work.</p></article>
      <article class="card"><div class="tag">Versus hoping it works</div><h3>A free first-draft redo</h3><p>If the first version misses what your brief asked for, we redo it once from scratch at no extra cost, before your rounds of changes begin.</p></article>
    </div>
  </section>

  <section id="services" aria-labelledby="services-heading">
    <div class="sectionhead"><div class="eyebrow">Services</div><h2 id="services-heading">What can Studio make for you?</h2>
      <p>${cap(count(offers.length))} services for individuals and families, each with three fixed-price packages. Send a short brief, we confirm by email, and you pay securely.</p></div>
    <div class="grid g3">${offers.map((o) => `<article class="card"><div class="tag">${esc(o.tag)}</div><h3>${brandHtml(o)}${esc(o.name)}</h3><p class="from">${fromText(o)}</p><p>${esc(o.card)}</p><a class="btn bottom" href="/studio/${o.id}">See ${esc(lc(o.short))}</a></article>`).join('')}</div>
  </section>

  <section id="moments" aria-labelledby="moments-heading">
    <div class="sectionhead"><div class="eyebrow">Shop by life moment</div><h2 id="moments-heading">What are you working on?</h2>
      <p>Our picks for common moments, with the package and edition that usually fit.</p></div>
    <div class="grid g3">${collections.map((c) => `<a class="card" href="/studio/for/${c.slug}"><div class="tag">${esc(c.tag)}</div><h3>${esc(c.name)}</h3><p>${esc(c.lead)}</p><span class="textlink bottom">See picks →</span></a>`).join('')}</div>
  </section>

  <section aria-labelledby="how-heading">
    <div class="sectionhead"><div class="eyebrow">How it works</div><h2 id="how-heading">How does ordering work?</h2>
      <p>No sign-up and no payment up front. Every service has three fixed-scope packages (Essential, Signature and Complete) and personalised editions for your country, culture or occasion. Prices are on every service page, and we confirm the total before you pay.</p></div>
    <div class="grid g3">
      <div class="step"><div class="n">STEP 1</div><h3>Send a brief</h3><p>Pick a service and fill in a short form: what you need, by when, in which language. Share photos or documents by link.</p></div>
      <div class="step"><div class="n">STEP 2</div><h3>Confirm and pay</h3><p>We email the confirmed total, delivery time and secure payment options, usually within one working day.</p></div>
      <div class="step"><div class="n">STEP 3</div><h3>Review and receive</h3><p>Once you've paid, we make it, send a first version for review, make one round of changes and deliver the final files.</p></div>
    </div>
  </section>

  <!-- Pilot offer: owner-approved 11 Dec 2026. Remove this section once the 3 places are taken. -->
  <section id="pilot" aria-labelledby="pilot-heading">
    <div class="sectionhead"><div class="eyebrow">Pilot offer</div><h2 id="pilot-heading">Can I get a pilot order at a lower price?</h2>
      <p>Yes, while places last. We're taking 3 pilot orders at 50% off any service's Essential package to build our first case studies. In return, we write up your order as a short case study (with your OK, and without your full name) and ask for your honest feedback. A review is welcome but never required. Write "Pilot" at the start of your brief, and we confirm whether a place is still free before you pay.</p></div>
  </section>

  <section aria-labelledby="pay-heading">
    <div class="grid g2">
      <div><div class="eyebrow">Paying</div><h2 id="pay-heading" style="margin:0 0 12px">How can I pay?</h2>
        <p style="color:var(--muted)">Your quote email includes secure payment options for your country. ${PAY_TEXT}</p>${PAY_CHIPS}</div>
      <div><div class="eyebrow">Our promise</div><h2 style="margin:0 0 12px">Made with AI, checked by a person</h2>
        <ul class="list"><li>A person reviews every video, document and report before it reaches you</li><li>Free first-draft redo: if the first version misses your brief, we redo it once at no extra cost</li><li>We use licensed music, fonts and stock, never copyrighted songs or characters</li><li>Photo touch-ups keep you looking like you</li><li>Your files are used only for your order, and deleted on request</li></ul></div>
    </div>
  </section>

  <section aria-labelledby="employers-heading">
    <div class="sectionhead"><div class="eyebrow">For employers and businesses</div><h2 id="employers-heading">Can a company order Studio services?</h2>
      <p>Yes. HR teams and businesses can buy the same help for staff, clients or their own teams, scoped and quoted after a short call.</p></div>
    <div class="grid g3">${['employee-ai-perk', 'team-occasion-videos', 'career-transition-support', 'executive-ai-assistant-setup', 'branded-channel-launch', 'lead-magnet-micro-course'].map((id) => CATALOG.get(id)).map((x) => `<article class="card"><div class="tag">For business</div><h3>${brandHtml(x)}${esc(x.name)}</h3><p>${esc(x.summary)}</p><a class="textlink bottom" href="${x.url}">See what's included →</a></article>`).join('')}</div>
  </section>

  <section aria-labelledby="faq-heading">
    <div class="sectionhead"><div class="eyebrow">FAQ</div><h2 id="faq-heading">Questions about Studio</h2></div>
    ${faqHtml(HUB_FAQ)}
  </section>

  <section aria-labelledby="cta-heading" style="border-top:0;padding-top:10px">
    <div class="cta">
      <div><h2 id="cta-heading">Not sure which service fits?</h2>
        <p>Write to us with what you have in mind and we'll suggest the right package.</p></div>
      <a class="btn primary" href="mailto:hello@marketcentaur.com?subject=Studio%20question">Email the Studio team</a>
    </div>
  </section>
</div></main>

${TAIL()}`;
}

fs.mkdirSync(path.join(ROOT, 'studio'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'studio.html'), hubPage());
for (const o of offers) fs.writeFileSync(path.join(ROOT, 'studio', `${o.id}.html`), offerPage(o));
fs.mkdirSync(path.join(ROOT, 'studio', 'for'), { recursive: true });
for (const c of collections) fs.writeFileSync(path.join(ROOT, 'studio', 'for', `${c.slug}.html`), collectionPage(c));

// sitemap.xml and llms.txt entries between Studio markers.
function between(file, start, end, body, anchor) {
  const p = path.join(ROOT, file);
  let s = fs.readFileSync(p, 'utf8');
  const block = `${start}\n${body}\n${end}`;
  if (s.includes(start)) s = s.replace(new RegExp(`${start}[\\s\\S]*?${end}`), block);
  else s = anchor(s, block);
  fs.writeFileSync(p, s);
}
const urls = ['/studio', ...offers.map((o) => `/studio/${o.id}`), ...collections.map((c) => `/studio/for/${c.slug}`)];
between('sitemap.xml', '<!-- studio:start -->', '<!-- studio:end -->',
  urls.map((u) => `  <url><loc>${SITE}${u}</loc><lastmod>${TODAY}</lastmod></url>`).join('\n'),
  (s, b) => s.replace('</urlset>', `${b}\n</urlset>`));
between('llms.txt', '<!-- studio:start -->', '<!-- studio:end -->',
  `## MarketCentaur Studio (for individuals and families)\n\nDone-for-you AI services for personal orders, each made with AI tools and reviewed by a person. Each service has three fixed-price packages (one global price in US dollars). Customers send a brief and receive a confirmation by email with ${PAY.llms}. Two or more services in one brief save ${BUN.percent}%. See ${SITE}/studio\n\n${offers.map((o) => `- [${o.brand ? `${o.brand} (${o.name})` : o.name}](${SITE}/studio/${o.id}): ${o.card} Packages: ${o.packages.map((p) => `${p.name} ${priceOf(p)}`).join(', ')}.${o.editions.length ? ` Editions: ${o.editions.map((e) => e.name).join(', ')}.` : ''}`).join('\n')}\n\n### Studio by life moment\n\n${collections.map((c) => `- [${c.name}](${SITE}/studio/for/${c.slug}): ${c.lead}`).join('\n')}`,
  (s, b) => `${s.trimEnd()}\n\n${b}\n`);

// Homepage Studio strip (featured offers), between studio-home markers in index.html.
const HOME_FEATURED = ['occasion-videos', 'career-makeover', 'ai-coaching', 'family-digital-safety', 'study-packs', 'research-reports'];
between('index.html', '<!-- studio-home:start -->', '<!-- studio-home:end -->',
  `  <section id="studio" aria-labelledby="studio-heading">
    <div class="sectionhead">
      <div class="eyebrow">MarketCentaur Studio · For individuals and families</div>
      <h2 id="studio-heading">Your project, done for you. ${STUDIO_FROM}.</h2>
      <p>${cap(count(offers.length))} personal services, from occasion videos and CVs to AI coaching and family digital safety. Fixed prices on every service, a short brief, a person checks every piece, and a free redo if the first draft misses your brief.</p>
    </div>
    <div class="grid g3">
${HOME_FEATURED.map((id) => offers.find((o) => o.id === id)).filter(Boolean).map((o) => `      <a class="card" href="/studio/${o.id}"><div class="tag">${esc(o.tag)}</div><h3>${brandHtml(o)}${esc(o.name)}</h3><p class="from">${fromText(o)}</p><p>${esc(o.card)}</p><span class="textlink bottom">See ${esc(lc(o.short))} →</span></a>`).join('\n')}
    </div>
    <p style="margin-top:18px"><a class="btn" href="/studio">See all ${count(offers.length)} Studio services</a></p>
  </section>`,
  (s, b) => s.replace('  <!-- 6. PROOF -->', `${b}\n\n  <!-- 6. PROOF -->`));

console.log(`build-studio: wrote studio.html, ${offers.length} offer pages and ${collections.length} collection pages`);
