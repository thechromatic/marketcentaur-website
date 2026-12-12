#!/usr/bin/env node
// Builds the 17 practice pages, the practices hub, new industry pages and the catalog
// blocks on existing pages from content/catalog/*.json.
//
//   node scripts/build-catalog.mjs
//
// Edit the JSON, run the script (or push: the Build Insights workflow runs it), commit the
// output. Generated pages carry GENERATOR so the script can tell them from hand-built pages.
// House rule: the catalog never contains prices. The script refuses to build if it finds one.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GA4_BLOCK } from './seo/ga4.mjs';
import { renderNav, MENU } from './nav/nav.mjs';
import { renderFooter } from './nav/footer.mjs';
import { GROUP_ICON, iconHtml } from './icons.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://marketcentaur.com';
const GENERATOR = '<meta name="generator" content="marketcentaur-catalog">';
const today = process.env.BUILD_DATE || new Date().toISOString().slice(0, 10);

const read = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const practices = [...read('content/catalog/practices-1.json'), ...read('content/catalog/practices-2.json')];
const { bundles, industries, consumerHub } = read('content/catalog/extras.json');
// Brand names (content/names.json): shown beside the descriptive name, never instead of it.
// Ids, URLs, form values and Prices sheet keys stay unchanged. A service without a name only warns.
const NAMES = read('content/names.json');
for (const p of practices) {
  p.family = NAMES.families[p.slug] || '';
  if (!p.family) console.warn(`build-catalog: no family name for practice ${p.slug} in content/names.json`);
  for (const o of p.offers) {
    o.brand = NAMES.services[o.id] || '';
    if (!o.brand) console.warn(`build-catalog: no brand name for ${o.id} in content/names.json`);
  }
}

// The four pillars of "AI-led transformation under one roof" (Aditya, 10 Dec 2026). Every practice
// sits in one pillar. `legacy` keeps the old /practices/#<id> anchors working.
const GROUPS = ['Streamline technology', 'Automate operations', 'Speed up marketing & sales', 'Grow your business'];
const PILLAR = {
  'Streamline technology': { id: 'streamline-technology', legacy: 'tech-risk-people', line: 'Modern, secure, well-connected systems: data and dashboards, web and apps, cloud and workplace tools, security and privacy.' },
  'Automate operations': { id: 'automate-operations', legacy: 'operations-data', line: 'Take repetitive work off your team: AI agents, workflow automation, documents and knowledge, finance and supply chain.' },
  'Speed up marketing & sales': { id: 'marketing-sales', legacy: 'growth-sales', line: 'Reach, win and serve more customers: content and video, search and AI visibility, lead generation, events and customer service.' },
  'Grow your business': { id: 'grow-your-business', legacy: 'strategy-ai', line: 'Decide where to grow and bring your people with you: AI strategy, market intelligence, growth advisory, training and governance.' },
};
const gid = (g) => PILLAR[g].id;
const legacyAnchor = (g) => `<span id="${PILLAR[g].legacy}" aria-hidden="true"></span>`;
const UMBRELLA = 'AI-led transformation under one roof';
const TYPES = [
  ['diagnose', 'Diagnose', 'Find where AI fits', 'A short, fixed-scope review that ends with a written recommendation.'],
  ['build', 'Build', 'Ship a working change', 'A scoped project that puts something real into use, human-reviewed and handed over.'],
  ['run', 'Run', 'We keep it running', 'An ongoing plan that monitors, maintains and improves what we built, or runs a capability for you.'],
];

// ---------- validation ----------
const offers = new Map();
for (const p of practices) {
  if (!GROUPS.includes(p.group)) throw new Error(`${p.slug}: unknown group "${p.group}"`);
  for (const o of p.offers) {
    if (offers.has(o.id)) throw new Error(`Duplicate offer id ${o.id}`);
    if (!TYPES.some((t) => t[0] === o.type)) throw new Error(`${o.id}: unknown type ${o.type}`);
    offers.set(o.id, { ...o, practice: p });
  }
}
const slugs = new Set(practices.map((p) => p.slug));
for (const p of practices) for (const r of p.related) if (!slugs.has(r)) throw new Error(`${p.slug}: unknown related practice ${r}`);
for (const x of [...bundles, ...industries, ...(consumerHub ? consumerHub.journey : [])]) for (const id of x.offerIds) if (!offers.has(id)) throw new Error(`${x.slug || x.id}: unknown offer ${id}`);
const priceCheck = JSON.stringify([practices, bundles, industries]);
const priceHit = priceCheck.match(/[$€£₹]\s?\d|\bUSD\b|\bINR\b|\d+\s?% off/);
if (priceHit) throw new Error(`Catalog contains a price ("${priceHit[0]}"). Prices are never published.`);

// "Starting" prices (owner decision 12 Dec 2026): only services far below the usual market rate show one,
// from content/catalog/starting-prices.json. Everything else stays "fixed quote after a scoping call".
const STARTING = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/catalog/starting-prices.json'), 'utf8'));
for (const id of Object.keys(STARTING.services)) if (!offers.has(id)) throw new Error(`starting-prices.json: unknown service ${id}`);
const startOf = (o) => STARTING.services[o.id];
const startText = (o) => { const s = startOf(o); return s ? `Starting ${STARTING.currency.symbol}${s.usd.toLocaleString('en-US')}${s.unit ? ` ${s.unit}` : ''}` : ''; };
const startHtml = (o) => (startOf(o) ? `<p class="mc-start" style="margin:2px 0 8px;font-weight:700;color:#19D3FF">${esc(startText(o))} <span style="font-weight:400;color:inherit;opacity:.75">· fixed quote after a short call</span></p>` : '');
const startLd = (o) => { const s = startOf(o); return s ? { priceSpecification: { '@type': s.unit ? 'UnitPriceSpecification' : 'PriceSpecification', minPrice: s.usd, priceCurrency: STARTING.currency.code, ...(s.unit ? { unitText: s.unit } : {}) } } : {}; };

// ---------- helpers ----------
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const jsonLd = (o) => JSON.stringify(o, null, 1).replace(/</g, '\\u003c');
const practiceUrl = (p) => `/practices/${p.slug}`;
const offerUrl = (o) => `${practiceUrl(o.practice)}#${o.id}`;
const quoteUrl = (id) => `/contact?service=${encodeURIComponent(id)}`;
const brandHtml = (o) => (o.brand ? `<span class="mc-brand">${esc(o.brand)}</span> ` : '');
const withBrand = (o) => (o.brand ? `${o.brand} (${o.name})` : o.name);
const typeLabel = (t) => TYPES.find((x) => x[0] === t)[1];
const pageTitle = (href) => {
  // Links are extensionless (/services/x); the file on disk is x.html.
  const base = path.join(ROOT, href.replace(/^\//, '').replace(/#.*$/, ''));
  const f = fs.existsSync(`${base}.html`) ? `${base}.html` : base;
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) throw new Error(`Specialist link points to a missing page: ${href}`);
  const t = (fs.readFileSync(f, 'utf8').match(/<title>([^<]*)<\/title>/) || [])[1] || href;
  return t.replace(/\s*\|\s*MarketCentaur.*$/, '').replace(/&amp;/g, '&');
};

// Header markup lives in scripts/nav/nav.mjs so every page shares one menu.
const NAV = (urlPath) => `<!-- mc-nav: generated by scripts/nav/apply-nav.mjs -->
<div class="mc-header"><div class="wrap">${renderNav(urlPath)}</div></div>
<!-- /mc-nav -->`;

const FOOTER = `<div class="wrap">
  ${renderFooter()}
</div>
<script src="/assets/language-selector.js" defer></script>
<script src="/assets/site-nav.js" defer></script>
<script src="/assets/forms.js" defer></script>
<script src="/assets/assistant.js" defer></script>`;

function page({ url, title, description, ogName, ogAlt, ld, nav, body }) {
  return `<!doctype html>
<html lang="en-US">
<head>
<meta charset="utf-8">
${GA4_BLOCK}
${GENERATOR}
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1">
<meta name="theme-color" content="#020C24">
<link rel="canonical" href="${SITE}${url}">
<link rel="icon" type="image/png" href="/assets/marketcentaur-mc-option-4-favicon.png">
<link rel="alternate" type="application/rss+xml" title="MarketCentaur Insights" href="/insights/feed.xml">
<meta property="og:type" content="website">
<meta property="og:site_name" content="MarketCentaur">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${SITE}${url}">
<meta property="og:image" content="${SITE}/assets/og/${ogName}.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(ogAlt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${SITE}/assets/og/${ogName}.png">
<script type="application/ld+json">
${jsonLd(ld)}
</script>
<link rel="stylesheet" href="/assets/site.css">
<link rel="preload" href="/assets/fonts/manrope-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/site-nav.css">
<link rel="stylesheet" href="/assets/catalog.css">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
${NAV(url)}

<main id="main"><div class="wrap">
${body}
</div></main>

${FOOTER}
</body>
</html>
`;
}

const crumbs = (items) => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${SITE}${item}` })),
});
const faqLd = (faqs) => ({ '@type': 'FAQPage', mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) });
const faqHtml = (faqs) => `  <section id="faq" aria-labelledby="faq-heading">
    <div class="sectionhead"><div class="eyebrow">Questions</div><h2 id="faq-heading">Frequently asked questions</h2></div>
    <div class="faqlist">
${faqs.map((f) => `      <details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('\n')}
    </div>
  </section>`;
const ctaHtml = (heading, text, href, label) => `  <section aria-labelledby="next-step-heading" style="border-top:0;padding-top:10px">
    <div class="cta">
      <div><h2 id="next-step-heading">${esc(heading)}</h2><p>${esc(text)}</p></div>
      <a class="btn primary" href="${href}">${esc(label)}</a>
    </div>
  </section>`;

// Studio (B2C) twins: an offer with "studio": "<offer-id>" links to its personal version.
const studioOffers = new Map(JSON.parse(fs.readFileSync(path.join(ROOT, 'content/studio/offers.json'), 'utf8')).offers.map((s) => [s.id, s]));
for (const o of offers.values()) if (o.studio && !studioOffers.has(o.studio)) throw new Error(`${o.id}: unknown Studio offer ${o.studio}`);
const studioLink = (o) => (o.studio ? `<p class="mc-studio">For yourself or your family: <a href="/studio/${o.studio}">Studio ${esc(NAMES.studio[o.studio] || '')}${NAMES.studio[o.studio] ? ': ' : ''}${esc(studioOffers.get(o.studio).name.toLowerCase().replace(/\bai\b/g, 'AI'))} →</a></p>` : '');

function offerCard(o) {
  const cta = o.type === 'run' ? 'Talk to us' : 'Request a quote';
  return `      <article class="card mc-offer" id="${o.id}"><div class="tag">${typeLabel(o.type)} · ${esc(o.timeline)}</div><h3>${brandHtml(o)}${esc(o.name)}</h3>${startHtml(o)}<p>${esc(o.summary)}</p><ul class="mc-includes">${o.includes.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>${studioLink(o)}<a class="textlink bottom" href="${quoteUrl(o.id)}">${cta} →</a></article>`;
}

// Tailoring block on every practice page: the same service in three scopes, shaped by industry,
// region, size, language and regulation. Region and industry links point at existing pages.
const SCOPES = [
  ['Starter', 'One team, one site or one market. The fastest way to prove the change works.'],
  ['Growth', 'Several teams, locations or markets, with your tools connected and staff trained.'],
  ['Scale', 'Multi-region roll-out with integrations, governance, documentation and a run plan.'],
];
const REGION_LINKS = [['/regions/united-states', 'United States'], ['/regions/united-kingdom', 'United Kingdom'], ['/regions/european-union', 'European Union'], ['/regions/uae-gcc', 'UAE and GCC'], ['/regions/singapore', 'Singapore'], ['/regions/australia-new-zealand', 'Australia and New Zealand']];
function tailorHtml(p) {
  return `  <section id="tailored" aria-labelledby="tailored-heading">
    <div class="sectionhead"><div class="eyebrow">Tailored to you</div><h2 id="tailored-heading">How is ${esc(p.name.replace(/\bAI\b/g, 'AI'))} tailored to my business?</h2><p>Every service above comes in three scopes, and we shape it to your industry, market, size and language on the scoping call. Your written quote names the scope, deliverables and timeline.</p></div>
    <div class="grid g3">
${SCOPES.map(([n, d]) => `      <article class="card"><div class="tag">Scope</div><h3>${n}</h3><p>${d}</p></article>`).join('\n')}
    </div>
    <div class="grid g2" style="margin-top:22px">
      <div><h3>Shaped by</h3><ul class="checklist"><li><strong>Industry:</strong> examples, data sources and rules from your sector. <a href="/industries">See industries</a></li><li><strong>Market:</strong> local search engines, platforms, payment habits and regulation where you sell</li><li><strong>Size:</strong> from owner-led teams to multi-location and enterprise groups</li><li><strong>Language:</strong> customer-facing work in your markets' languages, reviewed by a person. <a href="/services/ai-localization">AI Localization</a></li><li><strong>Regulation:</strong> privacy and AI rules that apply to you, with sources cited</li></ul></div>
      <div><h3>Regional guides</h3><div class="pills">${REGION_LINKS.map(([h, t]) => `<a href="${h}">${t}</a>`).join('')}<a href="/regions">All regions</a></div></div>
    </div>
  </section>`;
}

// ---------- practice pages ----------
const written = new Set();
function write(rel, html) {
  const file = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
  written.add(rel);
}

// Answer-first block for search and AI assistants: what the practice does and where most work starts.
const lowerFirst = (s) => s.charAt(0).toLowerCase() + s.slice(1);
const shortAnswer = (p) => {
  const first = p.offers.find((o) => o.type === 'diagnose') || p.offers[0];
  const text = `Our ${p.name} practice helps you ${lowerFirst(p.short).replace(/\.$/, '')}. Most engagements start with the ${first.name} (${first.timeline}): ${lowerFirst(first.summary).replace(/\.$/, '')}. Every engagement is scoped to you and quoted in writing after a short call.`;
  return `  <aside class="short-answer" aria-label="Short answer"><div class="tag">Short answer</div><p>${esc(text)}</p></aside>`;
};

for (const p of practices) {
  const url = practiceUrl(p);
  const body = [`  <header class="hero">
    <div class="eyebrow">${esc(p.group)} · Practice ${practices.indexOf(p) + 1} of ${practices.length}${p.family ? ` · The ${esc(p.family)} family` : ''}</div>
    <h1>${esc(p.headline)}</h1>
    <p class="lead">${esc(p.problem)}</p>
    <div class="actions"><a class="btn primary" href="${quoteUrl(p.slug)}">Request a quote</a><a class="textlink" href="/ai-readiness-score">Free AI Readiness Score →</a></div>
    ${p.note ? `<p class="muted small" style="margin-top:14px">${esc(p.note)}</p>` : ''}
  </header>
${shortAnswer(p)}

  <section aria-labelledby="who-heading">
    <div class="problem">
      <div><div class="eyebrow">${esc(p.name)}</div><h2 id="who-heading" class="h2">Who this helps</h2><p>${esc(p.short)} Every engagement is scoped to you and quoted in writing before work starts.</p></div>
      <ul class="checklist" aria-label="Who this helps">${p.whoFor.map((w) => `<li>${esc(w)}</li>`).join('')}</ul>
    </div>
  </section>`];

  for (const [type, label, tagline, intro] of TYPES) {
    const list = p.offers.filter((o) => o.type === type);
    if (!list.length) continue;
    body.push(`  <section id="${type}" aria-labelledby="${type}-heading">
    <div class="sectionhead"><div class="eyebrow">${label}</div><h2 id="${type}-heading">${tagline}</h2><p>${intro}</p></div>
    <div class="grid g3">
${list.map(offerCard).join('\n')}
    </div>
  </section>`);
  }

  body.push(tailorHtml(p));
  body.push(`  <section id="more" aria-labelledby="more-heading">
    <div class="sectionhead"><div class="eyebrow">Also useful</div><h2 id="more-heading">Related services and practices</h2></div>
    <div class="pills">${p.specialist.map((h) => `<a href="${h}">${esc(pageTitle(h))}</a>`).join('')}${p.related.map((r) => { const rp = practices.find((x) => x.slug === r); return `<a href="${practiceUrl(rp)}">${esc(rp.name)}</a>`; }).join('')}<a href="/practices/">All 17 practices</a></div>
  </section>`);
  body.push(faqHtml(p.faqs));
  body.push(ctaHtml('Tell us what you want to change.', 'We reply within one business day with a suggested starting point and a written quote. No obligation.', quoteUrl(p.slug), 'Request a quote'));

  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Service',
        '@id': `${SITE}${url}#service`,
        name: p.name,
        description: p.short,
        url: `${SITE}${url}`,
        provider: { '@id': `${SITE}/#organization` },
        areaServed: 'Worldwide',
        serviceType: p.name,
        hasOfferCatalog: {
          '@type': 'OfferCatalog',
          name: `${p.name} services`,
          itemListElement: p.offers.map((o) => ({ '@type': 'Offer', ...startLd(o), itemOffered: { '@type': 'Service', name: o.name, ...(o.brand ? { alternateName: `MarketCentaur ${o.brand}` } : {}), description: o.summary, url: `${SITE}${url}#${o.id}` } })),
        },
      },
      faqLd(p.faqs),
      crumbs([['Home', '/'], ['Practices', '/practices/'], [p.name, url]]),
    ],
  };
  write(`practices/${p.slug}.html`, page({
    url, title: `${p.name} | MarketCentaur`, description: p.short, ogName: `practices-${p.slug}`, ogAlt: p.headline, ld, nav: 'services', body: body.join('\n\n'),
  }));
}

// ---------- practices hub ----------
const bundleHtml = () => `    <div class="grid g3">
${bundles.map((b) => `      <article class="card" id="${b.id}"><div class="tag">Bundle · ${esc(b.timeline)}</div><h3>${esc(b.name)}</h3><p>${esc(b.tagline)}</p><ul class="mc-includes">${b.offerIds.map((id) => { const o = offers.get(id); return `<li><a href="${offerUrl(o)}">${esc(withBrand(o))}</a></li>`; }).join('')}</ul><a class="textlink bottom" href="/bundles/${b.id}">See the bundle →</a></article>`).join('\n')}
    </div>`;

{
  const body = [`  <header class="hero">
    <div class="eyebrow">${UMBRELLA}</div>
    <h1>17 practices. ${offers.size} ways to put AI to work.</h1>
    <p class="lead">Four pillars, one team: streamline technology, automate operations, speed up marketing and sales, and grow your business. Strategy, automation, agents, customer experience, marketing, sales, events, data, documents, web, IT, security, people, governance and operations. Every engagement follows the same Centaur Method: a certified strategist scopes and reviews, and AI researches, builds and tests. For any business, team or organisation, of any size, anywhere.</p>
    <div class="actions"><a class="btn primary" href="/ai-readiness-score">Find your starting point</a><a class="textlink" href="/how-it-works#engage">How we engage →</a></div>
  </header>`];
  body.push(`  <nav class="mc-subnav" aria-label="On this page">${GROUPS.map((g) => `<a href="#${gid(g)}">${esc(g)}</a>`).join('')}<a href="#bundles">Bundles</a></nav>`);
  for (const g of GROUPS) {
    const list = practices.filter((p) => p.group === g);
    const id = gid(g);
    body.push(`  <section id="${id}" aria-labelledby="${id}-heading">${legacyAnchor(g)}
    <div class="sectionhead"><div class="eyebrow">Pillar ${GROUPS.indexOf(g) + 1} of 4 · ${list.length} practices</div><h2 id="${id}-heading">${esc(g)}</h2><p>${esc(PILLAR[g].line)}</p></div>
    <div class="grid g3">
${list.map((p) => `      <article class="card"><div class="tag">${p.offers.length} services${p.family ? ` · ${esc(p.family)}` : ''}</div><h3>${esc(p.name)}</h3><p>${esc(p.short)}</p><a class="textlink bottom" href="${practiceUrl(p)}">Explore →</a></article>`).join('\n')}
    </div>
  </section>`);
  }
  body.push(`  <section id="bundles" aria-labelledby="bundles-heading">
    <div class="sectionhead"><div class="eyebrow">Bundles</div><h2 id="bundles-heading">Popular combinations, quoted as one engagement</h2></div>
${bundleHtml()}
  </section>`);
  body.push(ctaHtml('Not sure which practice fits?', 'Take the 2-minute AI Readiness Score, ask the assistant in the corner of any page, or tell us what you need.', '/contact?service=not-sure', 'Talk to us'));
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'CollectionPage', name: 'MarketCentaur practices', url: `${SITE}/practices/`, isPartOf: { '@id': `${SITE}/#website` }, hasPart: practices.map((p) => ({ '@type': 'Service', name: p.name, url: `${SITE}${practiceUrl(p)}` })) },
      crumbs([['Home', '/'], ['Practices', '/practices/']]),
    ],
  };
  write('practices/index.html', page({
    url: '/practices/', title: `17 AI Transformation Practices, ${offers.size} Services | MarketCentaur`,
    description: `MarketCentaur's 17 practices and ${offers.size} services: AI strategy, automation, agents, growth, sales, data, IT, security, governance and operations.`,
    ogName: 'practices', ogAlt: `17 practices. ${offers.size} ways to put AI to work.`, ld, nav: 'services', body: body.join('\n\n'),
  }));
}

// ---------- new industry pages ----------
for (const ind of industries) {
  const url = `/industries/${ind.slug}`;
  const list = ind.offerIds.map((id) => offers.get(id));
  const body = [`  <header class="hero">
    <div class="eyebrow">${esc(ind.name)}</div>
    <h1>${esc(ind.headline)}</h1>
    <p class="lead">${esc(ind.lead)}</p>
    <div class="actions"><a class="btn primary" href="${quoteUrl(ind.slug)}">Discuss your goals</a><a class="textlink" href="/ai-readiness-score">Free AI Readiness Score →</a></div>
  </header>

  <section aria-labelledby="pain-heading">
    <div class="problem">
      <div><div class="eyebrow">Where time and growth leak</div><h2 id="pain-heading" class="h2">Common challenges in ${esc(ind.name.toLowerCase())}</h2><p>Every organisation is different, but these come up again and again. Each one has a practical fix.</p></div>
      <ul class="checklist" aria-label="Common challenges">${ind.pains.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
    </div>
  </section>

  <section id="start" aria-labelledby="start-heading">
    <div class="sectionhead"><div class="eyebrow">Where to start</div><h2 id="start-heading">Five practical starting points</h2><p>Scoped to you and quoted in writing before we begin.</p></div>
    <div class="grid g3">
${list.map((o, i) => `      <article class="card${i === 0 ? ' featured' : ''}"><div class="tag">${typeLabel(o.type)} · ${esc(o.practice.name)}</div><h3>${brandHtml(o)}${esc(o.name)}</h3>${startHtml(o)}<p>${esc(o.summary)}</p><a class="textlink bottom" href="${offerUrl(o)}">See what's included →</a></article>`).join('\n')}
    </div>
  </section>

  <section id="more" aria-labelledby="more-heading">
    <div class="sectionhead"><div class="eyebrow">Also useful</div><h2 id="more-heading">Related practices</h2></div>
    <div class="pills">${[...new Set(list.map((o) => o.practice))].map((p) => `<a href="${practiceUrl(p)}">${esc(p.name)}</a>`).join('')}${ind.sector === 'local' ? '<a href="/consumer-businesses">All consumer-facing businesses</a>' : ''}<a href="/practices/">All 17 practices</a><a href="/industries">All industries</a></div>
  </section>`, faqHtml(ind.faqs), ctaHtml('Have a sector-specific challenge?', "Tell us what you're trying to improve. We reply within one business day with a suggested starting point.", quoteUrl(ind.slug), 'Talk to us')];
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebPage', name: `${ind.name} | MarketCentaur`, url: `${SITE}${url}`, about: ind.name, isPartOf: { '@id': `${SITE}/#website` }, publisher: { '@id': `${SITE}/#organization` } },
      faqLd(ind.faqs),
      crumbs([['Home', '/'], ['Industries', '/industries'], [ind.name, url]]),
    ],
  };
  write(`industries/${ind.slug}.html`, page({
    url, title: `${ind.titleName || ind.name}: AI & Growth | MarketCentaur`, description: `${ind.headline} AI, automation and growth support for ${(ind.titleName || ind.name).toLowerCase()}.`, ogName: `industries-${ind.slug}`, ogAlt: ind.headline, ld, nav: 'industries', body: body.join('\n\n'),
  }));
}

// ---------- consumer-facing businesses hub (/consumer-businesses) ----------
// Services for B2C businesses, local and online, grouped by the customer journey (Aditya, 10 Dec 2026).
// Business rules apply: no prices, fixed quote after a scoping call.
if (consumerHub) {
  const url = '/consumer-businesses';
  const fileFor = (href) => path.join(ROOT, `${href.replace(/^\//, '')}.html`);
  const sectorCard = (href) => {
    if (!fs.existsSync(fileFor(href))) return '';
    const ind = industries.find((i) => `/industries/${i.slug}` === href);
    const html = fs.readFileSync(fileFor(href), 'utf8');
    const dec = (x) => x.replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
    const h1 = ind ? ind.headline : dec(((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1] || '').replace(/<[^>]+>/g, '').trim());
    const menuName = (MENU.find((m) => m.id === 'industries').panel.flatMap((c) => c.links).find(([, h]) => h === href) || [])[0];
    const name = ind ? ind.name : (menuName || pageTitle(href).replace(/:.*$/, '').replace(/\s*\|.*$/, ''));
    return `      <article class="card"><div class="tag">Industry</div><h3>${esc(name)}</h3><p>${esc(h1)}</p><a class="textlink bottom" href="${href}">Explore →</a></article>`;
  };
  const sectors = (list) => list.map(sectorCard).filter(Boolean).join('\n');
  const hubBundles = consumerHub.bundles.map((id) => JSON.parse(fs.readFileSync(path.join(ROOT, 'content/bundles.json'), 'utf8')).bundles.find((b) => b.id === id)).filter(Boolean);
  const faqs = [
    { q: 'What does MarketCentaur do for consumer-facing businesses?', a: 'We help businesses that sell to the public get found in maps, apps and AI assistants, take bookings and orders at any hour, bring customers back and run the place with less admin. AI does most of the work and a person reviews it.' },
    { q: 'Which kinds of business do you work with?', a: 'Restaurants and cafés, salons and spas, shops, clinics, gyms and studios, pet care, home and personal services, tutoring and childcare centres, hotels and tours, ecommerce stores and consumer brands, from one location to multi-site and online-only businesses, in any country.' },
    { q: 'How much does it cost?', a: 'Business services are quoted after a short scoping call, with a fixed price in writing before work starts. Sole traders who want something simpler can order through MarketCentaur Studio.' },
    { q: 'Do you work in our customers\' languages?', a: 'Yes. Menus, listings, messages and assistants can be made in the languages your customers use, reviewed by a person.' },
    { q: 'Do we need new software?', a: 'Usually not. We start with the booking, payment, POS and messaging tools you already use and suggest a change only when they cannot do the job.' },
  ];
  const body = [`  <header class="hero">
    <div class="eyebrow">${UMBRELLA} · For consumer-facing businesses</div>
    <h1>Fill your calendar. Win back your regulars. Ditch the admin.</h1>
    <p class="lead">Every missed call, unanswered DM, empty slot and one-time customer is a sale walking out of the door. We fix those gaps for restaurants, salons, shops, clinics, gyms, pet care, home services, tutoring centres, hotels, online stores and consumer brands, in any country, using the booking, payment and messaging tools you already have. AI does the heavy lifting and a person reviews every piece of work.</p>
    <div class="actions"><a class="btn primary" href="${quoteUrl('consumer-businesses')}">Get a fixed quote</a><a class="textlink" href="/growth-check">Free 2-minute growth check →</a></div>
    <div class="chips"><span>No retainer, no hourly meter</span><span>Fixed quote after a 20-minute call</span><span>Reply within one business day</span><span>Works with your existing tools</span></div>
  </header>
  <aside class="short-answer" aria-label="Short answer"><div class="tag">Short answer</div><p>MarketCentaur helps consumer-facing businesses, local or online, with AI that brings in and keeps customers: maps, app and AI search listings, online booking with fewer no-shows, an AI front desk, social and messaging shops, loyalty and memberships, seasonal promotions and daily numbers. Each service is quoted in writing after a short call.</p></aside>
  <nav class="mc-subnav" aria-label="On this page"><a href="#local">Local businesses</a><a href="#online">Online and multi-market</a>${consumerHub.journey.map((j) => `<a href="#${j.id}">${esc(j.title)}</a>`).join('')}<a href="#cb-bundles">Bundles</a></nav>

  <section id="local" aria-labelledby="local-heading">
    <div class="sectionhead"><div class="eyebrow">Find your business</div><h2 id="local-heading">Local and walk-in businesses</h2><p>Places customers visit, call or book: one site, a small group or a franchise.</p></div>
    <div class="grid g3">
${sectors(consumerHub.local)}
    </div>
  </section>

  <section id="online" aria-labelledby="online-heading">
    <div class="sectionhead"><div class="eyebrow">Find your business</div><h2 id="online-heading">Online and multi-market consumer businesses</h2><p>Stores, brands, courses and media that sell to consumers across borders.</p></div>
    <div class="grid g3">
${sectors(consumerHub.online)}
    </div>
  </section>`];
  for (const j of consumerHub.journey) {
    body.push(`  <section id="${j.id}" aria-labelledby="${j.id}-heading">
    <div class="sectionhead"><div class="eyebrow">Services</div><h2 id="${j.id}-heading">${esc(j.title)}</h2><p>${esc(j.line)}</p></div>
    <div class="grid g3">
${j.offerIds.map((id) => offers.get(id)).map((o) => `      <article class="card"><div class="tag">${typeLabel(o.type)} · ${esc(o.timeline)}</div><h3>${brandHtml(o)}${esc(o.name)}</h3>${startHtml(o)}<p>${esc(o.summary)}</p><a class="textlink bottom" href="${offerUrl(o)}">See what's included →</a></article>`).join('\n')}
    </div>
  </section>`);
  }
  body.push(`  <section id="cb-bundles" aria-labelledby="cb-bundles-heading">
    <div class="sectionhead"><div class="eyebrow">Bundles</div><h2 id="cb-bundles-heading">Popular combinations for consumer businesses</h2><p>Several services planned together, with one scoping call and one fixed quote.</p></div>
    <div class="grid g3">
${hubBundles.map((b) => `      <article class="card"><div class="tag">Bundle · ${esc(b.tag)}</div><h3>${esc(b.name)}</h3><p>${esc(b.why)}</p><a class="textlink bottom" href="/bundles/${b.id}">See the bundle →</a></article>`).join('\n')}
    </div>
  </section>

  <section id="small" aria-labelledby="small-heading">
    <div class="sectionhead"><div class="eyebrow">Smaller or just starting?</div><h2 id="small-heading">Sole traders, freelancers and side businesses</h2><p>If you work on your own, simpler help with a fixed price is available. <a class="textlink" href="/local-business">AI for local businesses, freelancers and gig workers →</a> <a class="textlink" href="/studio/for/creators-and-side-businesses">Studio for side businesses →</a></p></div>
  </section>`);
  body.push(faqHtml(faqs));
  body.push(ctaHtml('Tell us about your business.', 'Where you are, what you sell and what you want more of. We reply within one business day with a suggested starting point and a written quote.', quoteUrl('consumer-businesses'), 'Talk to us'));
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'CollectionPage', '@id': `${SITE}${url}`, name: 'AI services for consumer-facing businesses', url: `${SITE}${url}`, isPartOf: { '@id': `${SITE}/#website` }, publisher: { '@id': `${SITE}/#organization` } },
      { '@type': 'Service', '@id': `${SITE}${url}#service`, name: 'AI services for consumer-facing (B2C) businesses', serviceType: 'AI consulting and done-for-you AI services', provider: { '@id': `${SITE}/#organization` }, areaServed: 'Worldwide', audience: { '@type': 'BusinessAudience', name: 'Consumer-facing businesses: restaurants, salons, shops, clinics, gyms, pet care, home services, tutoring centres, hotels, ecommerce and consumer brands' },
        hasOfferCatalog: { '@type': 'OfferCatalog', name: 'Services for consumer-facing businesses', itemListElement: consumerHub.journey.flatMap((j) => j.offerIds).map((id) => offers.get(id)).map((o) => ({ '@type': 'Offer', ...startLd(o), itemOffered: { '@type': 'Service', name: o.name, ...(o.brand ? { alternateName: `MarketCentaur ${o.brand}` } : {}), description: o.summary, url: `${SITE}${offerUrl(o)}` } })) } },
      faqLd(faqs),
      crumbs([['Home', '/'], ['Industries', '/industries'], ['Consumer-facing businesses', url]]),
    ],
  };
  write('consumer-businesses.html', page({
    url, title: 'AI for Consumer Businesses: Local & Online | MarketCentaur',
    description: 'AI services for restaurants, salons, shops, clinics, gyms, pet care, home services, hotels and online stores: get found, booked, bought and chosen again.',
    ogName: 'consumer-businesses', ogAlt: 'AI help for businesses that serve the public, on the high street and online.', ld, nav: 'industries', body: body.join('\n\n'),
  }));
}

// Remove generated pages whose source entry is gone.
for (const dir of ['practices', 'industries']) {
  for (const f of fs.readdirSync(path.join(ROOT, dir))) {
    const rel = `${dir}/${f}`;
    if (!f.endsWith('.html') || written.has(rel)) continue;
    if (fs.readFileSync(path.join(ROOT, rel), 'utf8').includes(GENERATOR)) { fs.unlinkSync(path.join(ROOT, rel)); console.log(`Removed ${rel}`); }
  }
}

// ---------- assistant data ----------
const existingIndustries = [...fs.readFileSync(path.join(ROOT, 'industries.html'), 'utf8').matchAll(/<h3>([^<]+)<\/h3><p>[^<]*<\/p><a class="textlink bottom" href="(\/industries\/[^"]+)"/g)]
  .map((m) => ({ name: m[1].replace(/&amp;/g, '&'), url: m[2] }));
fs.writeFileSync(path.join(ROOT, 'assets', 'catalog.json'), JSON.stringify({
  practices: practices.map((p) => ({ slug: p.slug, name: p.name, family: p.family, group: p.group, short: p.short, url: practiceUrl(p),
    offers: p.offers.map((o) => ({ id: o.id, name: o.name, brand: o.brand, type: o.type, summary: o.summary, ...(startOf(o) ? { starting: startText(o) } : {}), url: offerUrl({ ...o, practice: p }) })) })),
  industries: [...existingIndustries, ...industries.map((i) => ({ name: i.name, url: `/industries/${i.slug}` }))]
    .filter((v, i, a) => a.findIndex((x) => x.url === v.url) === i),
  bundles: bundles.map((b) => ({ id: b.id, name: b.name, tagline: b.tagline, url: `/bundles/${b.id}` })),
}));

// ---------- blocks on hand-built pages ----------
function updateBetweenMarkers(rel, name, inner, insertBefore) {
  const file = path.join(ROOT, rel);
  let text = fs.readFileSync(file, 'utf8');
  const start = `<!-- catalog:${name}:start -->`;
  const end = `<!-- catalog:${name}:end -->`;
  const block = `${start}\n${inner}\n${end}`;
  const s = text.indexOf(start);
  const e = text.indexOf(end);
  if (s !== -1 && e > s) text = text.slice(0, s) + block + text.slice(e + end.length);
  else if (insertBefore && text.includes(insertBefore)) { const i = text.indexOf(insertBefore); text = `${text.slice(0, i)}${block}\n${text.slice(i)}`; }
  else throw new Error(`${rel}: can't place the ${name} block (anchor not found)`);
  fs.writeFileSync(file, text);
}
function ensureHead(rel, tag) {
  const file = path.join(ROOT, rel);
  let text = fs.readFileSync(file, 'utf8');
  if (!text.includes(tag)) { text = text.replace('</head>', `${tag}\n</head>`); fs.writeFileSync(file, text); }
}

// Homepage: the 4 practice groups with every practice listed (the full grid lives on /practices/ and /services).
const homeBlock = `<section id="practices" aria-labelledby="practices-heading" class="mc-section mc-strip">
<div class="eyebrow">What we do</div>
<h2 id="practices-heading">${UMBRELLA}.</h2>
<p class="mc-intro">Streamline technology, automate operations, speed up marketing and sales, and grow your business, with one team. 17 practices and ${offers.size} services in four pillars. Start anywhere; every business engagement is scoped and quoted in writing.</p>
<div class="mc-cats">
${GROUPS.map((g) => {
  const list = practices.filter((p) => p.group === g);
  return `<a class="mc-cat" href="/practices/#${gid(g)}">${iconHtml(GROUP_ICON[g])}<span class="mc-cat-count">${list.length} practices</span><strong>${esc(g)}</strong><span class="mc-cat-line">${esc(PILLAR[g].line)}</span><span class="mc-cat-eg">${list.map((p) => esc(p.name)).join(' · ')}</span></a>`;
}).join('\n')}
</div>
<p class="mc-links"><a href="/practices/">Browse all practices →</a> <a href="/services#sprints">Start with a sprint →</a> <a href="/bundles">Bundles →</a> <a href="/studio">For individuals: MarketCentaur Studio →</a> <a href="/ai-readiness-score">Free AI Readiness Score →</a></p>
</section>`;

// Services page: all 17 practices as grouped links (descriptions live on each practice page).
const servicesBlock = `<section id="practices" aria-labelledby="practices-heading" class="mc-section mc-strip">
<div class="eyebrow">${UMBRELLA}</div>
<h2 id="practices-heading">Four pillars, 17 practices, ${offers.size} services, one way of working.</h2>
<p class="mc-intro">Streamline technology, automate operations, speed up marketing and sales, and grow your business. Every practice offers Diagnose, Build and Run engagements, each scoped and quoted in writing. For personal projects, see <a class="textlink" href="/studio">MarketCentaur Studio</a>.</p>
<div class="mc-groups">
${GROUPS.map((g) => {
  const list = practices.filter((p) => p.group === g);
  const id = gid(g);
  return `<div class="mc-group">${iconHtml(GROUP_ICON[g])}<a class="mc-group-title" href="/practices/#${id}">${esc(g)} <span>${list.length}</span></a><p class="mc-group-line">${esc(PILLAR[g].line)}</p><ul>${list.map((p) => `<li><a href="${practiceUrl(p)}">${esc(p.name)}</a></li>`).join('')}</ul></div>`;
}).join('\n')}
</div>
<p class="mc-links"><a href="/bundles">See the bundles →</a> <a href="/how-it-works#engage">How we engage →</a></p>
</section>`;

const engageBlock = `<section id="engage" aria-labelledby="engage-heading" class="mc-section">
<h2 id="engage-heading">How we engage: Diagnose, Build, Run</h2>
<p class="mc-intro">You can start anywhere. Every engagement is scoped to you and quoted in writing within one business day of your request.</p>
<div class="mc-grid mc-grid-3">
${TYPES.map(([t, label, tagline, intro]) => `<div class="mc-tile"><span class="mc-tile-group">${label}</span><strong>${tagline}</strong><span>${intro}</span></div>`).join('\n')}
</div>
<h3 class="mc-sub">Bundles, quoted as one engagement</h3>
<div class="mc-grid mc-grid-3">
${bundles.map((b) => `<a class="mc-tile" href="/practices/#${b.id}"><span class="mc-tile-group">${esc(b.timeline)}</span><strong>${esc(b.name)}</strong><span>${esc(b.tagline)}</span></a>`).join('\n')}
</div>
<h3 class="mc-sub">Founding client terms</h3>
<p class="mc-intro">Our first clients get founding client terms in exchange for honest feedback and, only with written approval, a published case study. <a href="/contact?service=founding-client">Ask about founding client terms →</a></p>
</section>`;

// Filter group for each sector card on industries.html, taken from the Industries menu columns.
const SECTOR_GROUP = {};
MENU.find((m) => m.id === 'industries').panel.forEach((col, i) => col.links.forEach(([, href]) => { SECTOR_GROUP[href] = ['local', 'b2b', 'pro'][i]; }));
const SECTOR_LABEL = { local: 'Local &amp; consumer', b2b: 'B2B &amp; industrial', pro: 'Professional &amp; public' };
const sectorGroup = (slug) => {
  const g = SECTOR_GROUP[`/industries/${slug}`] || (industries.find((i) => i.slug === slug) || {}).sector;
  if (!g) throw new Error(`industries/${slug}.html is missing from the Industries menu in scripts/nav/nav.mjs`);
  return g;
};
const industryCards = industries.map((i) => `      <article class="card" data-group="${sectorGroup(i.slug)}"><div class="tag">${SECTOR_LABEL[sectorGroup(i.slug)]}</div><h3>${esc(i.name)}</h3><p>${esc(i.headline)}</p><a class="textlink bottom" href="/industries/${i.slug}">Explore →</a></article>`).join('\n');

updateBetweenMarkers('index.html', 'home', homeBlock, '<section id="sectors"');
updateBetweenMarkers('services.html', 'services', servicesBlock, '<section id="sprints"');
updateBetweenMarkers('how-it-works.html', 'engage', engageBlock, '<section><div class="cta"><div><h2>Start with the decis');
updateBetweenMarkers('industries.html', 'industries', industryCards, '    </div>\n  </section>\n\n  <section id="across"');
// Keep the sector filter counts on industries.html in step with the cards.
{
  const file = path.join(ROOT, 'industries.html');
  let t = fs.readFileSync(file, 'utf8');
  const grid = t.slice(t.indexOf('id="sector-grid"'), t.indexOf('id="across"'));
  const count = (g) => (grid.match(new RegExp(`<article class="card" data-group="${g}"`, 'g')) || []).length;
  const n = { local: count('local'), b2b: count('b2b'), pro: count('pro') };
  n.all = n.local + n.b2b + n.pro;
  for (const [g, c] of Object.entries(n)) t = t.replace(new RegExp(`(data-filter="${g}" aria-pressed="(?:true|false)">[^<]*<span>)\\d+(</span>)`), `$1${c}$2`);
  fs.writeFileSync(file, t);
}
for (const rel of ['index.html', 'services.html', 'how-it-works.html']) ensureHead(rel, '<link rel="stylesheet" href="/assets/catalog.css">');

const sitemapUrls = [`  <url><loc>${SITE}/practices/</loc><lastmod>${today}</lastmod></url>`,
  ...practices.map((p) => `  <url><loc>${SITE}${practiceUrl(p)}</loc><lastmod>${today}</lastmod></url>`),
  ...industries.map((i) => `  <url><loc>${SITE}/industries/${i.slug}</loc><lastmod>${today}</lastmod></url>`),
  ...(consumerHub ? [`  <url><loc>${SITE}/consumer-businesses</loc><lastmod>${today}</lastmod></url>`] : []),
  `  <url><loc>${SITE}/ai-readiness-score</loc><lastmod>${today}</lastmod></url>`];
// Keep lastmod stable when nothing changed, so rebuilding doesn't churn the sitemap.
{
  const sm = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
  const old = new Map([...sm.matchAll(/<loc>([^<]+)<\/loc><lastmod>([^<]+)<\/lastmod>/g)].map((m) => [m[1], m[2]]));
  for (let i = 0; i < sitemapUrls.length; i++) {
    const loc = sitemapUrls[i].match(/<loc>([^<]+)/)[1];
    const f = loc === `${SITE}/practices/` ? 'practices/index.html' : `${loc.replace(`${SITE}/`, '')}.html`;
    if (old.has(loc) && fs.existsSync(path.join(ROOT, f))) sitemapUrls[i] = sitemapUrls[i].replace(today, old.get(loc));
  }
}
const smFile = path.join(ROOT, 'sitemap.xml');
{
  let sm = fs.readFileSync(smFile, 'utf8');
  const start = '<!-- catalog:start -->', end = '<!-- catalog:end -->';
  const block = `  ${start}\n${sitemapUrls.join('\n')}\n  ${end}`;
  const s = sm.indexOf(`  ${start}`), e = sm.indexOf(end);
  sm = s !== -1 && e > s ? sm.slice(0, s) + block + sm.slice(e + end.length) : sm.replace('</urlset>', `${block}\n</urlset>`);
  fs.writeFileSync(smFile, sm);
}

{
  const f = path.join(ROOT, 'llms.txt');
  let t = fs.readFileSync(f, 'utf8');
  const start = '<!-- catalog:start -->', end = '<!-- catalog:end -->';
  const inner = ['## Practices', `MarketCentaur offers ${offers.size} services across 17 practices. Services that cost far less than the usual market rate show a starting price in US dollars; every engagement gets a fixed written quote after a short scoping call.`,
    `- [All practices and bundles](${SITE}/practices/)`,
    ...practices.map((p) => `- [${p.name}](${SITE}${practiceUrl(p)}): ${p.short} ${p.family ? `Service family: ${p.family}. ` : ''}Services: ${p.offers.map((o) => `${withBrand(o)}${startOf(o) ? ` (${startText(o)})` : ''}`).join('; ')}.`),
    `- [AI Readiness Score](${SITE}/ai-readiness-score): free 10-question self-assessment across strategy, data, processes, people and governance.`,
    ...(consumerHub ? [`- [Consumer-facing businesses](${SITE}/consumer-businesses): AI services for restaurants, salons, shops, clinics, gyms, pet care, home services, tutoring centres, hotels, ecommerce and consumer brands, local and online.`] : []),
    '', '## More industries', ...industries.map((i) => `- [${i.name}](${SITE}/industries/${i.slug}): ${i.headline}`)].join('\n');
  const block = `${start}\n${inner}\n${end}`;
  const s = t.indexOf(start), e = t.indexOf(end);
  t = s !== -1 && e > s ? t.slice(0, s) + block + t.slice(e + end.length) : t.replace('<!-- insights:start -->', `${block}\n\n<!-- insights:start -->`);
  if (!t.includes(start)) t = `${t.replace(/\s*$/, '')}\n\n${block}\n`;
  fs.writeFileSync(f, t);
}

console.log(`Built ${practices.length} practice pages (${offers.size} services), the practices hub and ${industries.length} industry pages.`);
