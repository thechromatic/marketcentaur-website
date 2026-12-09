// Builds /assets/search-index.json for the "Find a service" finder in the site header (assets/site-nav.js).
// Reads the published HTML pages (title + meta description) plus the service catalog and Studio offers,
// so new pages show up without editing this file. Safe to re-run; the nightly Build Insights workflow runs it.
// Usage (from the repo root): node scripts/nav/build-search-index.mjs
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const exists = (rel) => fs.existsSync(path.join(ROOT, rel));

const decode = (s) => s.replace(/&amp;/g, '&').replace(/&#39;|&#x27;|&apos;/g, "'").replace(/&quot;/g, '"')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const cleanTitle = (t) => decode(t).replace(/\s*[|·–—-]\s*MarketCentaur.*$/i, '').trim();

function pageMeta(rel) {
  const html = read(rel);
  if (/<meta[^>]+name="robots"[^>]+noindex/i.test(html)) return null;
  const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const title = html.match(/<title>([\s\S]*?)<\/title>/i);
  const desc = html.match(/<meta\s+name="description"\s+content="([^"]*)"/i);
  const t = title ? cleanTitle(title[1]) : '';
  const h = h1 ? decode(h1[1].replace(/<[^>]+>/g, '')) : '';
  // Page titles read like names ("AI Front Desk: …"); H1s are often sentences. Use the title's lead phrase.
  const lead = t.split(/:\s| \| /)[0];
  const name = lead.length >= 6 ? lead : t || h;
  return { name, title: [t, h].join(' '), desc: desc ? decode(desc[1]) : '' };
}

const urlFor = (rel) => '/' + rel.replace(/(^|\/)index\.html$/, '$1').replace(/\.html$/, '');
const list = (dir) => (exists(dir) ? fs.readdirSync(path.join(ROOT, dir)).filter((f) => f.endsWith('.html')).map((f) => `${dir}/${f}`) : []);

const items = [];
const seen = new Set();
function add(item) {
  if (!item.n || seen.has(item.u)) return;
  item.k = (item.k || '').slice(0, 320);
  seen.add(item.u);
  items.push(item);
}
function addPages(files, type, aud) {
  for (const rel of files) {
    const m = pageMeta(rel);
    if (!m) continue;
    add({ n: m.name, u: urlFor(rel), t: type, a: aud, d: m.desc.slice(0, 160), k: m.title });
  }
}

// 1. Studio (individuals): offers with their tags and cards, then life-moment collections.
const studio = JSON.parse(read('content/studio/offers.json')).offers;
for (const o of studio) {
  add({ n: o.name, s: o.short, u: `/studio/${o.id}`, t: 'Studio service', a: 'you', d: o.card || o.description || '', k: [o.tag, o.headline, (o.goodFor || []).join(' ')].join(' ') });
}
addPages(list('studio/for'), 'Studio: life moment', 'you');
add({ n: 'All Studio services', u: '/studio', t: 'Studio', a: 'you', d: 'Done-for-you AI services for you and your family: videos, CVs, profiles, study plans, trips and more.', k: 'individuals family personal b2c' });
if (exists('local-business.html')) addPages(['local-business.html'], 'For local businesses', 'you');

// 2. Business services: sprints and managed services, practices and every catalog offer.
addPages(list('services'), 'Business service', 'business');
const catalog = JSON.parse(read('assets/catalog.json'));
for (const p of catalog.practices || []) {
  add({ n: p.name, u: p.url, t: 'Practice', a: 'business', d: p.short || '', k: [p.family, p.group].join(' ') });
  for (const o of p.offers || []) add({ n: o.brand && o.brand !== o.name ? `${o.name} (${o.brand})` : o.name, u: o.url, t: 'Business service', a: 'business', d: o.summary || '', k: [o.type, p.name, p.group].join(' ') });
}
for (const b of catalog.bundles || []) add({ n: `${b.name} bundle`, u: b.url, t: 'Bundle', a: 'business', d: b.tagline || '', k: '' });
addPages(['recurring-services.html', 'academy.html', 'white-label.html', 'partners.html', 'labs.html'].filter(exists), 'Business service', 'business');

// 3. Free tools, proof and guides.
addPages(['ai-visibility-check.html', 'ai-readiness-score.html', 'growth-check.html', 'website-enquiry-readiness.html',
  'automation-payback-calculator.html', 'toolkit.html', 'briefings.html'].filter(exists), 'Free tool', 'all');
addPages(list('industries'), 'Industry', 'business');
addPages(list('use-cases'), 'Use case', 'business');
addPages([...list('samples'), 'sample-intelligence-brief.html'].filter(exists), 'Sample', 'business');
addPages(list('regions'), 'Region', 'all');
// Bundle names are brand words ("Stage Ready"); show what each one is for.
if (exists('content/bundles.json')) {
  for (const b of JSON.parse(read('content/bundles.json')).bundles || []) {
    add({ n: `${b.name} bundle: ${b.tag}`, u: `/bundles/${b.id}`, t: b.kind === 'you' ? 'Studio bundle' : 'Business bundle', a: b.kind === 'you' ? 'you' : 'business', d: b.headline || '', k: [b.for, b.why].join(' ') });
  }
}
addPages(list('bundles'), 'Bundle', 'all');
if (exists('bundles.html')) add({ n: 'All bundles', u: '/bundles', t: 'Bundles', a: 'all', d: 'Services that work better together: one brief or scoping call, one quote.', k: 'bundle package combo save together gift perk employee' });
addPages(['how-it-works.html', 'faq.html', 'about.html', 'contact.html'].filter(exists), 'Page', 'all');
addPages(list('insights').filter((f) => !/index\.html$/.test(f)), 'Insights article', 'all');

const out = { built: new Date().toISOString().slice(0, 10), count: items.length, items };
fs.writeFileSync(path.join(ROOT, 'assets/search-index.json'), JSON.stringify(out));
console.log(`search-index.json: ${items.length} entries`);
