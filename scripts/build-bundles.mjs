#!/usr/bin/env node
// Builds MarketCentaur bundles from content/bundles.json:
//   /bundles          hub page             -> bundles.html
//   /bundles/<id>     one page per bundle  -> bundles/<id>.html
// and adds cross-sell blocks to pages other scripts build:
//   - Studio offer pages: "Bundle and save" (bundles with this offer) and a line in the brief's thank-you box
//   - Studio hub: a bundles strip
//   - practice pages: "Bundles with <practice> services"
// Each block sits between <!-- bundles:start --> / <!-- bundles:end --> markers, so re-running is safe.
// Run after build-studio.mjs and build-catalog.mjs (the nightly Build Insights workflow does).
//
//   node scripts/build-bundles.mjs
//
// Prices: Studio-only bundles ("you") show a bundle price only when content/studio/prices.json exists:
// the sum of each item's package price less the Studio multi-service saving (prices.json "bundle").
// Bundles with business services never show a price (fixed quote after a scoping call).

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
const fail = (msg) => { console.error(`build-bundles: ${msg}`); process.exit(1); };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const lc = (s) => s.toLowerCase().replace(/\bai\b/g, 'AI');
const jsonld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;

const { groups, bundles } = read('content/bundles.json');
const NAMES = read('content/names.json');
const { offers: studioList } = read('content/studio/offers.json');
const PKG = read('content/studio/packages.json');
const STUDIO = new Map(studioList.map((o) => [o.id, { ...o, brand: NAMES.studio[o.id] || '' }]));
const CATALOG = new Map();
const PRACTICES = [];
for (const f of ['practices-1.json', 'practices-2.json']) {
  for (const p of read(`content/catalog/${f}`)) {
    PRACTICES.push(p);
    for (const s of p.offers) CATALOG.set(s.id, { ...s, brand: NAMES.services[s.id] || '', practice: p });
  }
}
const PRICES = fs.existsSync(path.join(ROOT, 'content/studio/prices.json')) ? read('content/studio/prices.json') : null;

// ---------- checks ----------
const KINDS = ['you', 'both', 'business'];
const taken = new Set([...Object.values(NAMES.studio), ...Object.values(NAMES.services), ...Object.entries(NAMES.flagship || {}).filter(([k]) => k[0] !== '_').map(([, v]) => v)].map((x) => x.toLowerCase()));
const ids = new Set();
const PRICE = /(₹|\$|€|£|\bINR\b|\bUSD\b|\d+\s?%)/i;
for (const b of bundles) {
  if (ids.has(b.id)) fail(`duplicate bundle id ${b.id}`);
  ids.add(b.id);
  if (!KINDS.includes(b.kind)) fail(`${b.id}: kind must be one of ${KINDS.join(', ')}`);
  if (!b.name) fail(`${b.id}: needs a brand name`);
  if (taken.has(b.name.toLowerCase())) fail(`${b.id}: name "${b.name}" clashes with a service name in content/names.json`);
  if (PRICE.test(JSON.stringify(b))) fail(`${b.id}: price-like text; prices come from prices.json only`);
  if (b.items.length < 2) fail(`${b.id}: a bundle needs at least two items`);
  for (const it of b.items) {
    if (it.studio) {
      if (!STUDIO.has(it.studio)) fail(`${b.id}: unknown Studio offer ${it.studio}`);
      if (it.package && !PKG.tiers.includes(it.package)) fail(`${b.id}: unknown package ${it.package}`);
      if (b.kind === 'you' && !it.package) fail(`${b.id}: Studio bundles name a package for every item`);
    } else if (it.service) {
      if (!CATALOG.has(it.service)) fail(`${b.id}: unknown catalog service ${it.service}`);
      if (b.kind === 'you') fail(`${b.id}: "you" bundles hold Studio offers only`);
    } else fail(`${b.id}: each item needs "studio" or "service"`);
  }
  const hasStudio = b.items.some((i) => i.studio), hasBiz = b.items.some((i) => i.service);
  if (b.kind === 'business' && hasStudio) fail(`${b.id}: "business" bundles hold catalog services only`);
  if (b.kind === 'both' && !(hasStudio && hasBiz)) fail(`${b.id}: "both" bundles mix Studio and business services`);
}

// ---------- item helpers ----------
const itemInfo = (it) => {
  if (it.studio) {
    const o = STUDIO.get(it.studio);
    return { brand: o.brand, name: o.name, desc: o.card, url: `/studio/${o.id}${it.package ? `?package=${encodeURIComponent(it.package)}` : ''}`, label: it.package ? `Studio · ${it.package} package` : 'Studio · for each person', side: 'you' };
  }
  const s = CATALOG.get(it.service);
  return { brand: s.brand, name: s.name, desc: s.summary, url: `/practices/${s.practice.slug}#${s.id}`, label: `Business · ${s.practice.name}`, side: 'business' };
};
const fmt = (n, sym) => `${sym}${n.toLocaleString(sym === '₹' ? 'en-IN' : 'en-US')}`;
function bundlePrice(b) {
  if (!PRICES || b.kind !== 'you') return null;
  let usd = 0, inr = 0;
  for (const it of b.items) {
    const p = PRICES.offers?.[it.studio]?.[it.package];
    if (!p || p[2]) return null; // missing or a monthly "from" price: no fixed bundle price
    usd += p[0]; inr += p[1];
  }
  const pct = PRICES.bundle?.percent || 0;
  const cut = (x) => Math.round(x * (100 - pct) / 100);
  return { usd, inr, usdB: cut(usd), inrB: cut(inr), pct, sym: PRICES.currency?.symbol || 'US$', lsym: PRICES.local?.symbol || '₹', country: PRICES.local?.country || 'India' };
}
const brandName = (b) => `${b.name} bundle`;
const itemsLine = (b) => b.items.map((it) => { const i = itemInfo(it); return i.brand || i.name; }).join(' + ');

// ---------- page shell ----------
const STYLE = `<style>
.bn-items{display:grid;gap:12px;margin:0;padding:0;list-style:none}
.bn-items li{background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:16px 18px}
.bn-items .lab{font-size:12px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--accent)}
.bn-items h3{font-size:18px;margin:4px 0 6px}.bn-items p{color:var(--muted);font-size:14px;margin:0 0 6px;line-height:1.6}
.bn-price{background:var(--surface2);border:1px solid var(--accent);border-radius:14px;padding:18px 20px;margin:18px 0 0}
.bn-price .big{font-size:26px;font-weight:800}.bn-price s{color:var(--muted);font-weight:600;margin-left:8px}.bn-price p{color:var(--muted);margin:6px 0 0;font-size:14px}
.bn-meta{font-size:13px;color:var(--accent);font-weight:700;margin:0 0 8px}

.brief{background:var(--surface2);border:1px solid var(--line);border-radius:18px;padding:30px;display:grid;grid-template-columns:.9fr 1.1fr;gap:30px;align-items:start}.brief p{color:var(--muted)}
.leadform select{width:100%;padding:12px 14px;border-radius:9px;border:1px solid var(--line);background:var(--bg);color:var(--text);font:inherit;font-size:14px}
.leadform label.small{font-weight:700;margin-top:6px}.leadform .row2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.leadform .check{display:flex;gap:10px;align-items:flex-start;font-size:14px;color:var(--muted);line-height:1.5}.leadform .check input{width:auto;margin-top:3px}
.sent{display:none;padding:18px 20px;border:1px solid var(--accent);border-radius:12px;font-size:15px;line-height:1.6}
.bn-tabs{display:flex;flex-wrap:wrap;gap:10px;margin:18px 0 0}.bn-tabs a{font-size:14px;padding:8px 14px;border:1px solid var(--line);border-radius:99px}
@media (max-width:820px){.brief{grid-template-columns:1fr;padding:22px}.leadform .row2{grid-template-columns:1fr}}
</style>`;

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
${jsonld(ld)}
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
<script src="/assets/studio.js" defer></script>
<script src="/assets/forms.js" defer></script>
</body>
</html>
`;
const crumbs = (items) => ({ '@type': 'BreadcrumbList', itemListElement: items.map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + url })) });
const faqLd = (faq) => ({ '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
const faqHtml = (faq) => `<div class="faqlist">${faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>`;
const COUNTRIES = ['Australia', 'Brazil', 'Canada', 'France', 'Germany', 'India', 'Japan', 'Mexico', 'Netherlands', 'New Zealand', 'Nigeria', 'Saudi Arabia', 'Singapore', 'South Africa', 'Spain', 'United Arab Emirates', 'United Kingdom', 'United States', 'Other'];
const countrySelect = (id) => `<select id="${id}" name="country" required><option value="">Choose…</option>${COUNTRIES.map((c) => `<option>${c}</option>`).join('')}</select>`;

function faqFor(b, price) {
  const names = b.items.map((it) => { const i = itemInfo(it); return i.brand ? `${i.brand} (${lc(i.name)})` : lc(i.name); });
  if (b.kind === 'you') return [
    [`What is in the ${b.name} bundle?`, `${names.join(', ')}. Each service keeps its full scope; we plan them together from one brief.`],
    [`How do I order the ${b.name} bundle?`, 'Send one brief on this page. We email one quote with the price, delivery dates and secure payment options. Work starts once you have paid, and a person reviews everything before it reaches you.'],
    ['Can I change a package or add a service?', 'Yes. Say so in the brief and your quote reflects it. You can also order any of the services on its own.'],
    [price ? `How much does the ${b.name} bundle cost?` : 'Why order a bundle instead of separate services?', price ? `${fmt(price.usdB, price.sym)}, which is ${price.pct} percent less than the same packages ordered one by one. Your quote confirms the final price.` : 'You send one brief, answer our questions once, and the pieces are planned together so names, dates, tone and details match. You get one quote and one payment.'],
  ];
  return [
    [`What is in the ${b.name} bundle?`, `${names.join(', ')}. We plan and deliver them as one engagement with one point of contact.`],
    ['How is it priced?', 'Every bundle is scoped to you. After a short scoping call you receive a written scope and a fixed quote, with no obligation. Bundled work costs less than the same services bought separately because discovery and setup are shared.'],
    ['Can we start with one part?', 'Yes. Many teams start with the first service and add the rest once they have seen the result. The scoping call is where we agree the order.'],
    ...(b.kind === 'both' ? [['How do the Studio services work for our people?', 'Each person sends us a short private brief, so their details stay between them and us. You choose who is eligible and how many orders to include; we report usage, not personal content.']] : []),
  ];
}

function studioForm(b, price) {
  const id = `bundle-${b.id}`;
  return `<form class="leadform" data-mc-form="${id}" data-mc-studio data-mc-inline action="https://formsubmit.co/hello@marketcentaur.com" method="POST">
        <input type="hidden" name="_subject" value="Studio bundle brief: ${esc(b.name)}">
        <input type="hidden" name="request_type" value="Studio order">
        <input type="hidden" name="offer_id" value="${id}">
        <input type="hidden" name="offer" value="${esc(`${brandName(b)}: ${itemsLine(b)}`)}">
        <input type="hidden" name="service" value="Studio bundle: ${esc(b.name)}">
        <input type="hidden" name="service_category" value="Studio">
        <input type="hidden" name="studio_package" value="Bundle" data-label="Package">
        <input type="hidden" name="bundle_items" value="${esc(b.items.map((it) => `${it.studio} (${it.package})`).join(', '))}" data-label="Bundle items">
        <input type="hidden" name="order_ref" value="">
        <input type="hidden" name="message" value="">
        <input type="text" name="_honey" style="display:none" tabindex="-1" autocomplete="off">
        <div class="row2"><div><label class="small" for="${id}-name">Your name *</label><input id="${id}-name" type="text" name="name" required autocomplete="name"></div>
        <div><label class="small" for="${id}-email">Email *</label><input id="${id}-email" type="email" name="email" required autocomplete="email" placeholder="Your quote is sent here"></div></div>
        <div class="row2"><div><label class="small" for="${id}-wa">WhatsApp or phone (optional)</label><input id="${id}-wa" type="tel" name="whatsapp" autocomplete="tel" placeholder="With country code"></div>
        <div><label class="small" for="${id}-country">Country *</label>${countrySelect(`${id}-country`)}</div></div>
        <label class="small" for="${id}-about">Who is it for, and what's the occasion or goal? *</label>
        <textarea id="${id}-about" name="about" rows="4" required data-label="About the order" placeholder="Names, dates, language, the result you want"></textarea>
        <div class="row2"><div><label class="small" for="${id}-when">When do you need it? (optional)</label><input id="${id}-when" type="text" name="needed_by" data-label="Needed by" placeholder="A date or 'no rush'"></div>
        <div><label class="small" for="${id}-files">Link to photos or documents (optional)</label><input id="${id}-files" type="url" name="files_link" data-label="Files link" placeholder="Drive, OneDrive, Dropbox or iCloud"></div></div>
        <label class="small" for="${id}-notes">Anything to add or change in the bundle? (optional)</label>
        <textarea id="${id}-notes" name="notes" rows="3" data-label="Other notes"></textarea>
        <label class="check"><input type="checkbox" name="consent" value="yes" required><span>I have the right to share the photos, documents and personal details in this brief, and I agree to the <a class="textlink" href="/terms-of-service#studio">terms</a>, <a class="textlink" href="/refund-policy">refund policy</a> and <a class="textlink" href="/privacy-policy">privacy policy</a>. *</span></label>
        <button class="btn primary" type="submit">Send brief and get my bundle quote</button>
        <p class="fine">No payment now. We email one quote for the whole bundle${price ? '' : ''}, usually within one working day.</p>
      </form>
      <div class="sent" role="status"><strong>Thank you, your brief is in.</strong><br>Your order ref is <strong class="ref"></strong>. We'll email one quote for the ${esc(b.name)} bundle with payment options, usually within one working day.</div>`;
}

function businessForm(b) {
  const id = `bundle-${b.id}`;
  return `<form class="leadform" data-mc-form="${id}" action="https://formsubmit.co/hello@marketcentaur.com" method="POST">
        <input type="hidden" name="_subject" value="Bundle enquiry: ${esc(b.name)}">
        <input type="hidden" name="_next" value="/contact-success?type=bundle">
        <input type="hidden" name="request_type" value="Bundle enquiry">
        <input type="hidden" name="service" value="Bundle: ${esc(b.name)} (${esc(itemsLine(b))})">
        <input type="hidden" name="service_category" value="Bundle">
        <input type="text" name="_honey" style="display:none" tabindex="-1" autocomplete="off">
        <div class="row2"><div><label class="small" for="${id}-name">Your name *</label><input id="${id}-name" type="text" name="name" required autocomplete="name"></div>
        <div><label class="small" for="${id}-email">Work email *</label><input id="${id}-email" type="email" name="email" required autocomplete="email"></div></div>
        <div class="row2"><div><label class="small" for="${id}-company">Organisation *</label><input id="${id}-company" type="text" name="company" required autocomplete="organization"></div>
        <div><label class="small" for="${id}-site">Website (optional)</label><input id="${id}-site" type="url" name="website" placeholder="https://"></div></div>
        <div class="row2"><div><label class="small" for="${id}-size">Team size</label><select id="${id}-size" name="team_size"><option value="">Choose…</option><option>Just me</option><option>2-10</option><option>11-50</option><option>51-250</option><option>251-1,000</option><option>1,000+</option></select></div>
        <div><label class="small" for="${id}-country">Country *</label>${countrySelect(`${id}-country`)}</div></div>
        <label class="small" for="${id}-msg">What would a good result look like? *</label>
        <textarea id="${id}-msg" name="message" rows="4" required placeholder="Your goal, timing, and which parts of the bundle matter most"></textarea>
        <button class="btn primary" type="submit">Request a scoping call</button>
        <p class="fine">Free 20-minute call, then a written scope and fixed quote. No obligation. See our <a class="textlink" href="/privacy-policy">privacy policy</a>.</p>
      </form>`;
}

function priceBox(b, price) {
  if (b.kind !== 'you') return `<div class="bn-price"><div class="big">Fixed quote after a scoping call</div><p>One scope, one quote and one team for every part of the bundle. Shared discovery and setup make it cheaper than buying the services separately.</p></div>`;
  if (!price) return `<div class="bn-price"><div class="big">One brief, one quote, one payment</div><p>Your quote covers every service in the bundle, with delivery dates and secure payment options.</p></div>`;
  return `<div class="bn-price"><div class="big">${fmt(price.usdB, price.sym)}<s>${fmt(price.usd, price.sym)}</s></div><p>You save ${price.pct} percent compared with ordering these packages one by one. Your quote confirms the price and delivery dates.</p></div>`;
}

function bundleCard(b, extra = '') {
  const price = bundlePrice(b);
  const g = groups[b.kind];
  const p = price ? ` · ${fmt(price.usdB, price.sym)}` : b.kind === 'you' ? '' : ' · Fixed quote';
  return `<article class="card"><div class="tag">${esc(g.short)} · ${esc(b.tag)}${p}</div><h3><span class="mc-brand">${esc(b.name)}</span> ${esc(b.headline)}</h3><div class="bn-chips">${b.items.map((it) => `<span>${esc(itemInfo(it).brand || itemInfo(it).name)}</span>`).join('')}</div>${extra}<a class="textlink bottom" href="/bundles/${b.id}">See the ${esc(b.name)} bundle →</a></article>`;
}

function bundlePage(b) {
  const url = `/bundles/${b.id}`;
  const g = groups[b.kind];
  const price = bundlePrice(b);
  const faq = faqFor(b, price);
  const title = `${b.name}: ${b.tag} bundle${b.kind === 'both' ? ' for teams' : ''} | MarketCentaur`;
  const description = `${b.why}`.slice(0, 158).replace(/\s+\S*$/, '') + (b.why.length > 158 ? '…' : '');
  const related = bundles.filter((x) => x.id !== b.id && x.items.some((i) => b.items.some((j) => (i.studio && i.studio === j.studio) || (i.service && i.service === j.service)))).slice(0, 3);
  const more = related.length >= 2 ? related : [...related, ...bundles.filter((x) => x.id !== b.id && x.kind === b.kind && !related.includes(x))].slice(0, 3);
  const offer = { '@type': 'Offer', url: SITE + url, ...(price ? { price: String(price.usdB), priceCurrency: PRICES.currency?.code || 'USD' } : {}) };
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'Service', name: `${b.name} bundle`, alternateName: `MarketCentaur ${b.name}`, description: `${b.headline}. ${b.why}`, url: SITE + url, areaServed: 'Worldwide', provider: { '@id': `${SITE}/#organization` },
      audience: b.kind === 'you' ? { '@type': 'PeopleAudience', audienceType: b.for } : { '@type': 'BusinessAudience', audienceType: b.for },
      hasOfferCatalog: { '@type': 'OfferCatalog', name: `${b.name} bundle`, itemListElement: b.items.map((it) => { const i = itemInfo(it); return { '@type': 'Offer', name: i.brand ? `${i.brand}: ${i.name}` : i.name, url: SITE + i.url.split('?')[0] }; }) },
      offers: offer },
    crumbs([['Home', '/'], ['Bundles', '/bundles'], [b.name, url]]),
    faqLd(faq),
  ] };
  const short = b.kind === 'you'
    ? `The ${b.name} bundle combines ${b.items.map((it) => { const i = itemInfo(it); return `${i.brand} (${lc(i.name)}, ${it.package})`; }).join(', ')} for ${lc(b.for[0]) + b.for.slice(1)}. ${b.why.split('. ')[0].replace(/\.$/, '')}. One brief, one quote${price ? `, ${fmt(price.usdB, price.sym)} in total` : ''}.`
    : `The ${b.name} bundle combines ${b.items.map((it) => itemInfo(it).brand || itemInfo(it).name).join(', ')} for ${lc(b.for[0]) + b.for.slice(1)}. ${b.why.split('. ')[0].replace(/\.$/, '')}. One scoping call, then a fixed quote.`;
  return `${head({ title, description, url, ogName: `bundles-${b.id}`, ld })}
<main id="main"><div class="wrap">
  <header class="hero">
    <div class="eyebrow">MarketCentaur bundle · ${esc(b.name)} · ${esc(g.label)}</div>
    <h1>${esc(b.headline)}</h1>
    <p class="lead">${esc(b.why)}</p>
    <div class="actions">
      <a class="btn primary" href="#brief">${b.kind === 'you' ? 'Send one brief' : 'Request a scoping call'}</a>
      <a class="textlink" href="/bundles">All bundles →</a>
    </div>
  </header>

  <section aria-label="In short" style="border-top:0;padding-top:0">
    <p class="lead" style="max-width:820px">${esc(short)}</p>
  </section>

  <section aria-labelledby="inside-heading">
    <div class="grid g2">
      <div><div class="eyebrow">What's inside</div><h2 id="inside-heading" style="margin:0 0 16px">${esc(b.items.length === 2 ? 'Two' : b.items.length === 3 ? 'Three' : b.items.length === 4 ? 'Four' : 'Five')} services, planned as one</h2>
        <ul class="bn-items">${b.items.map((it) => { const i = itemInfo(it); return `<li><div class="lab">${esc(i.label)}</div><h3>${i.brand ? `<span class="mc-brand">${esc(i.brand)}</span> ` : ''}${esc(i.name)}</h3><p>${esc(i.desc)}</p><a class="textlink" href="${i.url}">What's included →</a></li>`; }).join('')}</ul></div>
      <div><div class="eyebrow">Good for</div><h2 style="margin:0 0 16px">Who it's for</h2>
        <p style="color:var(--muted);line-height:1.7">${esc(b.for)}.</p>
        ${priceBox(b, price)}
        <p style="color:var(--muted);margin-top:18px;font-size:14px">${b.kind === 'you' ? 'Made with AI tools and reviewed by a person before it reaches you. Delivery times count from payment and receiving your materials.' : 'AI-assisted work, reviewed by a person. Scope, timeline and deliverables agreed in writing before work starts.'}</p></div>
    </div>
  </section>

  <section id="brief" aria-labelledby="brief-heading">
    <div class="brief">
      <div><div class="eyebrow">${b.kind === 'you' ? 'Send a brief' : 'Start here'}</div><h2 id="brief-heading" style="font-size:28px;margin:0 0 10px">${b.kind === 'you' ? `Get your ${esc(b.name)} quote` : `Scope the ${esc(b.name)} bundle`}</h2>
        <p>${b.kind === 'you' ? 'Tell us who it is for and what you need. We plan every service in the bundle from this one brief. You pay nothing now.' : 'Tell us about your goal. We reply within one business day to book a free 20-minute scoping call, then send a written scope and fixed quote.'}</p>
        <p>${b.kind === 'you' ? 'Pay by card through Stripe or by PayPal from almost any country, or by bank transfer. Where we can, your quote also lists local methods.' : 'Prefer email? Write to <a class="textlink" href="mailto:hello@marketcentaur.com">hello@marketcentaur.com</a>.'}</p></div>
      <div>${b.kind === 'you' ? studioForm(b, price) : businessForm(b)}</div>
    </div>
  </section>

  <section aria-labelledby="faq-heading">
    <div class="sectionhead"><div class="eyebrow">FAQ</div><h2 id="faq-heading">Questions about the ${esc(b.name)} bundle</h2></div>
    ${faqHtml(faq)}
  </section>

  <section aria-labelledby="more-heading">
    <div class="sectionhead"><div class="eyebrow">More bundles</div><h2 id="more-heading">Often looked at together</h2></div>
    <div class="grid g3">${more.map((x) => bundleCard(x)).join('')}</div>
  </section>
</div></main>

${TAIL}`;
}

function hubPage() {
  const url = '/bundles';
  const faq = [
    ['What is a MarketCentaur bundle?', 'Two or more of our services that work better together, planned from one brief or one scoping call, with one quote and one point of contact.'],
    ['Are bundles cheaper?', `${PRICES ? `Studio bundles cost ${PRICES.bundle?.percent || 0} percent less than ordering the same packages one by one, and the price is shown on each bundle. ` : 'Studio bundles are quoted together from one brief. '}Business bundles are quoted after a scoping call; shared discovery and setup make them cheaper than separate projects.`],
    ['Can I build my own bundle?', 'Yes. Put two or more Studio services in one brief, or list the business services you want when you contact us, and we quote them together.'],
    ['Can a company buy Studio services for its people?', 'Yes. Bundles such as Staff Perks, Gifting Desk, Next Chapter and Relocate Right pair business services with Studio services for employees, clients or leavers.'],
  ];
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'CollectionPage', name: 'MarketCentaur bundles', description: 'Services that work better together, for individuals, families, employers and businesses.', url: SITE + url, publisher: { '@id': `${SITE}/#organization` },
      mainEntity: { '@type': 'ItemList', itemListElement: bundles.map((b, i) => ({ '@type': 'ListItem', position: i + 1, name: `${b.name} bundle`, url: `${SITE}/bundles/${b.id}` })) } },
    crumbs([['Home', '/'], ['Bundles', url]]),
    faqLd(faq),
  ] };
  const section = (k) => `
  <section id="${k}" aria-labelledby="${k}-heading">
    <div class="sectionhead"><div class="eyebrow">${esc(groups[k].short)}</div><h2 id="${k}-heading">${esc(groups[k].label)}</h2><p>${esc(groups[k].intro)}</p></div>
    <div class="grid g3">${bundles.filter((b) => b.kind === k).map((b) => bundleCard(b)).join('')}</div>
  </section>`;
  return `${head({ title: 'Bundles: services that work better together | MarketCentaur', description: 'Bundles of MarketCentaur services for individuals, families, employers and businesses worldwide. One brief or scoping call, one quote, one team.', url, ogName: 'bundles', ld })}
<main id="main"><div class="wrap">
  <header class="hero">
    <div class="eyebrow">MarketCentaur bundles</div>
    <h1>Services that work better together</h1>
    <p class="lead">Some jobs come in sets: a CV and a LinkedIn profile, a wedding plan and a speech, a website and the search work that brings people to it. Our bundles plan them as one, from one brief, with one quote${PRICES ? ', and Studio bundles cost less than ordering each service separately' : ''}.</p>
    <nav class="bn-tabs" aria-label="Bundle groups">${KINDS.map((k) => `<a href="#${k}">${esc(groups[k].label)}</a>`).join('')}</nav>
  </header>
${KINDS.map(section).join('\n')}

  <section aria-labelledby="faq-heading">
    <div class="sectionhead"><div class="eyebrow">FAQ</div><h2 id="faq-heading">Questions about bundles</h2></div>
    ${faqHtml(faq)}
  </section>
</div></main>

${TAIL}`;
}

// ---------- write bundle pages ----------
fs.mkdirSync(path.join(ROOT, 'bundles'), { recursive: true });
for (const f of fs.readdirSync(path.join(ROOT, 'bundles'))) if (f.endsWith('.html') && !ids.has(f.replace(/\.html$/, ''))) fs.unlinkSync(path.join(ROOT, 'bundles', f));
fs.writeFileSync(path.join(ROOT, 'bundles.html'), hubPage());
for (const b of bundles) fs.writeFileSync(path.join(ROOT, 'bundles', `${b.id}.html`), bundlePage(b));

// ---------- cross-sell blocks on other pages ----------
const MARK = (html) => `<!-- bundles:start -->${html}<!-- bundles:end -->`;
const strip = (t) => t.replace(/<!-- bundles:start -->[\s\S]*?<!-- bundles:end -->\n?/g, '');
function inject(rel, before, html) {
  const file = path.join(ROOT, rel);
  if (!fs.existsSync(file)) return false;
  let t = strip(fs.readFileSync(file, 'utf8'));
  if (html) {
    const i = t.indexOf(before);
    if (i < 0) { console.warn(`build-bundles: anchor not found in ${rel}`); return false; }
    t = t.slice(0, i) + MARK(html) + '\n' + t.slice(i);
  }
  fs.writeFileSync(file, t);
  return true;
}

// Studio offer pages: bundles with this offer, then a line in the brief's thank-you box.
for (const o of STUDIO.values()) {
  const mine = bundles.filter((b) => b.items.some((i) => i.studio === o.id));
  const you = mine.filter((b) => b.kind === 'you'), biz = mine.filter((b) => b.kind !== 'you');
  const rel = `studio/${o.id}.html`;
  let block = '';
  if (mine.length) {
    const list = [...you, ...biz].slice(0, 3);
    block = `
  <section id="bundles" aria-labelledby="bundles-heading">
    <div class="sectionhead"><div class="eyebrow">Bundle and save</div><h2 id="bundles-heading">Often ordered with ${esc(lc(o.short))}</h2>
      <p>${you.length ? `Add a matching service and we plan both from one brief, with one quote${PRICES ? ` and ${PRICES.bundle?.percent || 0} percent off the packages` : ''}. ` : ''}${biz.length ? 'Running a business or a team? Some bundles pair this with a business service.' : ''}</p></div>
    <div class="grid g3">${list.map((b) => bundleCard(b)).join('')}</div>
    <p style="margin-top:16px"><a class="textlink" href="/bundles">See all bundles →</a></p>
  </section>
`;
  }
  inject(rel, '  <section aria-labelledby="more-heading">', block);
  // Thank-you box: one follow-up suggestion once the brief is sent.
  const next = you[0] || biz[0];
  const file = path.join(ROOT, rel);
  if (next && fs.existsSync(file)) {
    let t = fs.readFileSync(file, 'utf8');
    const anchor = "Reply to that email if you'd like to change anything.";
    if (t.includes(anchor)) {
      t = t.replace(anchor, `${anchor}${MARK(`<br><br>Planning more? The <a class="textlink" href="/bundles/${next.id}">${esc(next.name)} bundle</a> adds ${esc(next.items.filter((i) => i.studio !== o.id).map((i) => itemInfo(i).brand || itemInfo(i).name).join(' and '))}. Reply to your quote email and we'll add it to the same order.`)}`);
      fs.writeFileSync(file, t);
    }
  }
}

// Studio hub: a strip of Studio bundles.
inject('studio.html', '  <section aria-labelledby="employers-heading">', `
  <section id="bundles" aria-labelledby="bundles-heading">
    <div class="sectionhead"><div class="eyebrow">Bundles</div><h2 id="bundles-heading">Ordering more than one? Bundle it</h2>
      <p>Popular combinations planned from one brief, with one quote${PRICES ? ` and ${PRICES.bundle?.percent || 0} percent off the packages` : ''}.</p></div>
    <div class="grid g3">${bundles.filter((b) => b.kind === 'you').slice(0, 6).map((b) => bundleCard(b)).join('')}</div>
    <p style="margin-top:16px"><a class="textlink" href="/bundles">All ${bundles.length} bundles, including for employers and businesses →</a></p>
  </section>
`);

// Practice pages: bundles that include this practice's services.
for (const p of PRACTICES) {
  const ids2 = new Set(p.offers.map((s) => s.id));
  const mine = bundles.filter((b) => b.items.some((i) => ids2.has(i.service)));
  inject(`practices/${p.slug}.html`, '<section id="faq"', mine.length ? `<section id="bundles" aria-labelledby="bundles-heading">
    <div class="sectionhead"><div class="eyebrow">Bundles</div><h2 id="bundles-heading">${esc(p.name)} services in a bundle</h2>
      <p>These services work best alongside others. A bundle is scoped once and quoted as one fixed price after a short call.</p></div>
    <div class="grid g3">${mine.slice(0, 6).map((b) => bundleCard(b)).join('')}</div>
    <p style="margin-top:16px"><a class="textlink" href="/bundles">See all bundles →</a></p>
  </section>
` : '');
}

// Industry pages: a "For people who work here" block pointing employees to the Studio offers they
// can pay for themselves (AI work kit in the matching edition, promotion pack, the At work collection).
const AT_WORK = fs.existsSync(path.join(ROOT, 'content/studio/at-work.json')) ? read('content/studio/at-work.json').industries : null;
if (AT_WORK && STUDIO.has('work-ai-kit') && STUDIO.has('promotion-pack')) {
  const kitEditions = new Set((PKG.offers['work-ai-kit']?.editions || []).map((e) => e.name));
  for (const [slug, ed] of Object.entries(AT_WORK)) if (!kitEditions.has(ed)) fail(`at-work.json: ${slug} names unknown edition "${ed}"`);
  const from = (id) => (PRICES?.offers?.[id]?.Essential ? ` · From ${fmt(PRICES.offers[id].Essential[0], PRICES.currency.symbol)}` : '');
  const kit = STUDIO.get('work-ai-kit'), promo = STUDIO.get('promotion-pack');
  const AT_MARK = (h) => `<!-- at-work:start -->${h}<!-- at-work:end -->`;
  for (const f of fs.readdirSync(path.join(ROOT, 'industries')).filter((x) => x.endsWith('.html'))) {
    const rel = `industries/${f}`, slug = f.replace(/\.html$/, '');
    const file = path.join(ROOT, rel);
    let t = fs.readFileSync(file, 'utf8').replace(/<!-- at-work:start -->[\s\S]*?<!-- at-work:end -->\n?/g, '');
    const anchor = '  <section aria-labelledby="next-step-heading"';
    const i = t.indexOf(anchor);
    if (i < 0) { console.warn(`build-bundles: at-work anchor not found in ${rel}`); continue; }
    const ed = AT_WORK[slug];
    const kitUrl = `/studio/work-ai-kit${ed ? `?package=Signature&edition=${encodeURIComponent(ed)}` : ''}#brief`;
    const block = `
  <section id="at-work" aria-labelledby="at-work-heading">
    <div class="sectionhead"><div class="eyebrow">For people who work here</div><h2 id="at-work-heading">Work in this sector? Help you can pay for yourself</h2>
      <p>No training budget at your company? These Studio services are priced for individuals, and every quote can include a request note for your employer.</p></div>
    <div class="grid g3"><article class="card"><div class="tag">Studio · At work${from('work-ai-kit')}</div><h3><span class="mc-brand">${esc(kit.brand)}</span> ${esc(kit.name)}${ed ? `: ${esc(lc(ed))}` : ''}</h3><p>${esc(kit.card)}</p><a class="textlink bottom" href="${kitUrl}">Get your kit →</a></article><article class="card"><div class="tag">Studio · At work${from('promotion-pack')}</div><h3><span class="mc-brand">${esc(promo.brand)}</span> ${esc(promo.name)}</h3><p>${esc(promo.card)}</p><a class="textlink bottom" href="/studio/promotion-pack#brief">Prepare your case →</a></article><article class="card"><div class="tag">Studio collection</div><h3>Everything for employees</h3><p>AI work kits, review and promotion help, 1:1 AI coaching and certificate study plans in one place.</p><a class="textlink bottom" href="/studio/for/at-work">See the At work collection →</a></article></div>
  </section>
`;
    t = t.slice(0, i) + AT_MARK(block) + '\n' + t.slice(i);
    fs.writeFileSync(file, t);
  }
}

// ---------- sitemap and llms.txt ----------
function between(rel, start, end, body, anchor) {
  const file = path.join(ROOT, rel);
  let t = fs.readFileSync(file, 'utf8');
  const re = new RegExp(`${start}[\\s\\S]*?${end}\\n?`);
  const blockText = `${start}\n${body}\n${end}\n`;
  t = re.test(t) ? t.replace(re, blockText) : t.replace(anchor, `${blockText}${anchor}`);
  fs.writeFileSync(file, t);
}
between('sitemap.xml', '<!-- bundles:start -->', '<!-- bundles:end -->',
  [`  <url><loc>${SITE}/bundles</loc><lastmod>${TODAY}</lastmod></url>`, ...bundles.map((b) => `  <url><loc>${SITE}/bundles/${b.id}</loc><lastmod>${TODAY}</lastmod></url>`)].join('\n'), '</urlset>');
const llms = path.join(ROOT, 'llms.txt');
const lt = fs.readFileSync(llms, 'utf8');
const llmsBody = `## Bundles

Services that work better together, planned from one brief or one scoping call with one quote. Studio bundles are for individuals and families; business bundles are quoted after a scoping call; "business and people" bundles pair business services with Studio services for employees, clients and founders. See ${SITE}/bundles

${bundles.map((b) => { const pr = bundlePrice(b); return `- [${b.name} bundle](${SITE}/bundles/${b.id}): ${b.headline}. Includes ${itemsLine(b)}. For ${lc(b.for[0]) + b.for.slice(1)}.${pr ? ` ${fmt(pr.usdB, pr.sym)} (${pr.pct} percent less than separately).` : b.kind === 'you' ? '' : ' Fixed quote after a scoping call.'}`; }).join('\n')}`;
if (/<!-- bundles:start -->/.test(lt)) between('llms.txt', '<!-- bundles:start -->', '<!-- bundles:end -->', llmsBody, '');
else fs.writeFileSync(llms, lt.replace('<!-- studio:start -->', `<!-- bundles:start -->\n${llmsBody}\n<!-- bundles:end -->\n\n<!-- studio:start -->`));

console.log(`Built ${bundles.length} bundle pages (${KINDS.map((k) => `${bundles.filter((b) => b.kind === k).length} ${k}`).join(', ')}), ${PRICES ? 'with' : 'without'} Studio bundle prices.`);
