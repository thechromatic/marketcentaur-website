#!/usr/bin/env node
// Builds the /insights/ section from Markdown files in content/insights/.
//
// Each post is a Markdown file named YYYY-MM-DD-slug.md with a small front-matter block:
//
//   ---
//   title: Post title
//   description: One or two sentences for search results and cards.
//   date: 2026-11-05
//   category: Competitive intelligence
//   author: The MarketCentaur Team   (optional)
//   summary: 40-60 word direct answer (optional but recommended; shown as a "Short answer" box)
//   seo_title: Shorter <title> under 60 chars (optional; defaults to "Title | MarketCentaur")
//   updated: 2026-11-20             (optional; dateModified)
//   draft: true                      (optional; drafts are skipped)
//   helps_offer: studio/<offer-id> | practices/<practice>#<service-id> | services/<page>
//   helps: 1-2 sentences on what that offer does for the reader on this topic (concrete outcome)
//   helps_tool: /ai-readiness-score  (optional free tool linked next to the offer)
//   ---
//
// Every post gets a "How MarketCentaur helps" section (placed just before the FAQ) built from
// helps_offer/helps, with the brand name from content/names.json. The closing call to action
// follows the same offer. A post without them gets a generic block and an AEO warning.
//
// A "## FAQ" (or "## Frequently asked questions") section whose questions are "### " headings
// is also published as FAQPage structured data. Missing AEO elements are reported as warnings.
//
// Posts dated in the future are skipped until that date, so a daily run publishes them on time.
// The script writes insights/<slug>.html and insights/index.html, and refreshes the
// Insights entries in sitemap.xml and llms.txt. Generated pages are marked so that removing
// a Markdown file also removes its page on the next build.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { marked } from 'marked';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'content', 'insights');
const OUT = path.join(ROOT, 'insights');
const SITE = 'https://marketcentaur.com';
const GENERATOR = '<meta name="generator" content="marketcentaur-insights">';
const DEFAULT_AUTHOR = 'The MarketCentaur Team';

// --- "How MarketCentaur helps": offer lookup from names.json, the catalog and Studio offers.
const readJson = (...p) => JSON.parse(fs.readFileSync(path.join(ROOT, ...p), 'utf8'));
const NAMES = readJson('content', 'names.json');
const CATALOG = new Map();
for (const f of ['practices-1.json', 'practices-2.json']) {
  for (const pr of readJson('content', 'catalog', f)) for (const o of pr.offers) CATALOG.set(`${pr.slug}#${o.id}`, o.name);
}
const STUDIO = new Map([].concat(readJson('content', 'studio', 'offers.json').offers || []).map((o) => [o.id, o.name]));
const FLAGSHIP_LABELS = {
  'ai-search-visibility': 'AI Search Visibility', 'ai-front-desk': 'AI Front Desk', 'ai-content-studio': 'AI Content & Video Studio',
  'ai-localization': 'AI Localization', 'ai-training': 'AI Training & Workshops', 'market-competitor-intelligence': 'Market & Competitor Intelligence',
};
const TOOLS = {
  '/ai-readiness-score': 'AI Readiness Score', '/ai-visibility-check': 'AI visibility check', '/growth-check': 'growth check',
  '/website-enquiry-readiness': 'website enquiry check', '/automation-payback-calculator': 'automation payback calculator',
  '/toolkit': 'toolkit templates', '/sample-intelligence-brief': 'sample intelligence brief',
};
const STUDIO_NOTE = 'Studio services are quoted after a short brief, before any work starts.';
const B2B_NOTE = 'You get a fixed quote after a short scoping call. AI does most of the work and a person on our team reviews it before it reaches you.';

// Posts that link a tool through /go/<id> (content/monetization.json) open with this note, so the
// disclosure sits before the first possible affiliate link (FTC / ASA practice).
const TOOL_NOTE = '<p class="mc-aff-note"><em>This article links to tools we use. Some of those links may be affiliate links: if you sign up through one, the tool may pay us a commission at no extra cost to you. It never changes what we recommend. <a href="/tools-we-use#disclosure">How we choose tools</a>.</em></p>\n';

function resolveOffer(ref, file) {
  if (!ref) return null;
  let m = ref.match(/^studio\/([a-z0-9-]+)$/);
  if (m) {
    if (!STUDIO.has(m[1])) throw new Error(`${file}: helps_offer "${ref}" is not a Studio offer in content/studio/offers.json`);
    return { kind: 'studio', brand: NAMES.studio?.[m[1]], label: STUDIO.get(m[1]), href: `/studio/${m[1]}`, cta: `/studio/${m[1]}#brief` };
  }
  m = ref.match(/^practices\/([a-z0-9-]+)#([a-z0-9-]+)$/);
  if (m) {
    const label = CATALOG.get(`${m[1]}#${m[2]}`);
    if (!label) throw new Error(`${file}: helps_offer "${ref}" is not a service in content/catalog/`);
    return { kind: m[1] === 'market-intelligence' ? 'intel' : 'b2b', brand: NAMES.services?.[m[2]], label, href: `/${ref}`, cta: '/contact' };
  }
  m = ref.match(/^services\/([a-z0-9-]+)$/);
  if (m) {
    if (!fs.existsSync(path.join(ROOT, 'services', `${m[1]}.html`))) throw new Error(`${file}: helps_offer "${ref}" has no services/${m[1]}.html`);
    return { kind: m[1] === 'market-competitor-intelligence' ? 'intel' : 'b2b', brand: NAMES.flagship?.[m[1]], label: FLAGSHIP_LABELS[m[1]] || m[1], href: `/${ref}`, cta: '/contact' };
  }
  throw new Error(`${file}: helps_offer "${ref}" should look like studio/<id>, practices/<practice>#<service> or services/<page>`);
}

function helpsBlock(p) {
  const o = p.offer;
  const tool = p.helps_tool && TOOLS[p.helps_tool]
    ? ` <a class="textlink" href="${esc(p.helps_tool)}">${p.helps_tool.includes('sample') ? 'See the' : 'Try the free'} ${esc(TOOLS[p.helps_tool])} →</a>` : '';
  if (!o || !p.helps) {
    return `<section class="mc-helps" aria-labelledby="helps-heading"><h2 id="helps-heading">How MarketCentaur helps</h2><p>We put AI to work for businesses and individuals, and a person on our team reviews every deliverable. Find where AI would save you the most time, or tell us what you need and we will suggest the right service.</p><p class="mc-helps-links"><a class="btn primary" href="/ai-readiness-score">Get your free AI Readiness Score</a> <a class="textlink" href="/studio">For individuals and families: Studio →</a></p></section>`;
  }
  const name = o.brand ? `${esc(o.brand)} (${esc(o.label)})` : esc(o.label);
  const btn = o.kind === 'studio' ? `Start a ${esc(o.brand || o.label)} brief` : `See ${esc(o.brand || o.label)}`;
  const btnHref = o.kind === 'studio' ? o.cta : o.href;
  const more = o.kind === 'studio' ? ` <a class="textlink" href="${o.href}">What you get →</a>` : '';
  return `<section class="mc-helps" aria-labelledby="helps-heading"><h2 id="helps-heading">How MarketCentaur helps</h2><p><strong><a href="${o.href}">${name}</a>:</strong> ${marked.parseInline(p.helps)}</p><p class="mc-helps-links"><a class="btn primary" href="${btnHref}">${btn}</a>${more}${tool}</p><p class="mc-helps-note">${o.kind === 'studio' ? STUDIO_NOTE : B2B_NOTE}</p></section>`;
}

// Inserts the block just before the FAQ heading, so the post still ends with its FAQ.
function withHelps(html, block) {
  const m = html.match(/<h2[^>]*>\s*(?:FAQs?|Frequently asked questions)\s*<\/h2>/i);
  return m ? html.slice(0, m.index) + block + '\n' + html.slice(m.index) : `${html.trim()}\n${block}`;
}

function ctaVars(o) {
  if (o?.kind === 'studio') return { ctaTitle: 'Want it done for you?', ctaText: `Tell us what you need in a short brief. ${STUDIO_NOTE}`, ctaHref: o.cta, ctaLabel: `Start a ${esc(o.brand || o.label)} brief` };
  if (!o || o.kind === 'intel') return { ctaTitle: 'Want this done for you every week?', ctaText: 'We monitor your competitors and send a sourced weekly brief with recommended responses. See what one looks like.', ctaHref: '/sample-intelligence-brief', ctaLabel: 'See a sample brief' };
  return { ctaTitle: 'Want help putting this into practice?', ctaText: `Tell us what you are working on. ${B2B_NOTE}`, ctaHref: '/contact', ctaLabel: 'Book a scoping call' };
}

const today = process.env.BUILD_DATE || new Date().toISOString().slice(0, 10);

const esc = (s) => String(s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

function parseFrontMatter(raw, file) {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) throw new Error(`${file}: missing front matter (--- block at the top)`);
  const meta = {};
  for (const line of m[1].split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const i = line.indexOf(':');
    if (i === -1) throw new Error(`${file}: bad front-matter line "${line}"`);
    let v = line.slice(i + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    meta[line.slice(0, i).trim().toLowerCase()] = v;
  }
  return { meta, body: m[2] };
}

function loadPosts() {
  if (!fs.existsSync(SRC)) return [];
  const posts = [];
  for (const file of fs.readdirSync(SRC).filter((f) => f.endsWith('.md') && !f.startsWith('_') && f.toLowerCase() !== 'readme.md')) {
    const { meta, body } = parseFrontMatter(fs.readFileSync(path.join(SRC, file), 'utf8'), file);
    for (const k of ['title', 'description', 'date', 'category']) {
      if (!meta[k]) throw new Error(`${file}: front matter needs "${k}"`);
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(meta.date)) throw new Error(`${file}: date must be YYYY-MM-DD`);
    if (String(meta.draft).toLowerCase() === 'true') continue;
    if (meta.date > today) { console.log(`Scheduled (not yet published): ${file} on ${meta.date}`); continue; }
    const slug = (meta.slug || file.replace(/\.md$/, '').replace(/^\d{4}-\d{2}-\d{2}-/, ''))
      .toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
    const words = body.split(/\s+/).filter(Boolean).length;
    posts.push({
      ...meta,
      author: meta.author || DEFAULT_AUTHOR,
      slug,
      url: `${SITE}/insights/${slug}`,
      path: `/insights/${slug}`,
      html: (/\]\(\/go\/[a-z0-9-]+\)/.test(body) ? TOOL_NOTE : '') + marked.parse(body),
      offer: resolveOffer(meta.helps_offer, file),
      faqs: extractFaqs(body),
      wordCount: words,
      body,
      readTime: Math.max(1, Math.round(words / 220)),
    });
  }
  const seen = new Set();
  for (const p of posts) {
    if (seen.has(p.slug)) throw new Error(`Two posts share the slug "${p.slug}"`);
    seen.add(p.slug);
  }
  return posts.sort((a, b) => (b.date.localeCompare(a.date)) || a.title.localeCompare(b.title));
}

const dateLabel = (d) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

const fill = (tpl, vars) => tpl.replace(/\{\{(\w+)\}\}/g, (_, k) => (k in vars ? vars[k] : ''));

const addGenerator = (html) => html.replace('<meta charset="utf-8">', `<meta charset="utf-8">\n${GENERATOR}`);

// Pulls Q&As out of a "## FAQ" section: each "### Question" heading and the text under it.
function extractFaqs(body) {
  const m = body.match(/^##\s+(?:FAQs?|Frequently asked questions)\s*$([\s\S]*?)(?=^##\s|(?![\s\S]))/im);
  if (!m) return [];
  const faqs = [];
  const re = /^###\s+(.+?)\s*$([\s\S]*?)(?=^###\s|(?![\s\S]))/gm;
  let q;
  while ((q = re.exec(m[1]))) {
    const answer = marked.parse(q[2].trim()).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    if (answer) faqs.push({ question: q[1].replace(/[*_`]/g, ''), answer });
  }
  return faqs;
}

// Answer-engine checks: warnings only, so a post still publishes.
function aeoWarnings(p, body) {
  const w = [];
  if (!p.summary) w.push('no "summary:" (short answer box)');
  else {
    const n = p.summary.split(/\s+/).length;
    if (n < 25 || n > 70) w.push(`summary is ${n} words (aim for 40-60)`);
  }
  if (!/^##\s+.*\?\s*$/m.test(body)) w.push('no question-style "## ...?" heading');
  if (!p.faqs.length) w.push('no "## FAQ" section with "### Question" entries');
  if ((p.seo_title || `${p.title} | MarketCentaur`).length > 65) w.push('title over 65 chars: add a shorter "seo_title:"');
  if (p.description.length > 160) w.push(`description is ${p.description.length} chars (max 160)`);
  if (!p.helps_offer || !p.helps) w.push('no "helps_offer:" and "helps:" (How MarketCentaur helps block uses a generic fallback)');
  if (!/\]\(\/(?:services|practices|industries|studio|use-cases|automation-payback-calculator|toolkit|ai-readiness-score|ai-visibility-check|website-enquiry|growth-check|sample-intelligence)/.test(body)) w.push('no internal link to a service page or free tool');
  return w;
}

const jsonLd = (obj) => JSON.stringify(obj).replace(/</g, '\\u003c');

function card(p) {
  return `      <a class="card" href="${p.path}"><div class="tag">${esc(p.category)}</div><h3>${esc(p.title)}</h3><p>${esc(p.description)}</p><div class="meta"><span>${esc(dateLabel(p.date))}</span><span>${p.readTime} min read</span></div><span class="textlink bottom">Read →</span></a>`;
}

function build() {
  const posts = loadPosts();
  const postTpl = fs.readFileSync(path.join(ROOT, 'scripts', 'templates', 'post.html'), 'utf8');
  const indexTpl = fs.readFileSync(path.join(ROOT, 'scripts', 'templates', 'index.html'), 'utf8');
  fs.mkdirSync(OUT, { recursive: true });

  const written = new Set();
  for (const p of posts) {
    const others = posts.filter((o) => o.slug !== p.slug).slice(0, 3);
    const more = others.length
      ? `  <section aria-labelledby="more-heading">\n    <div class="sectionhead"><h2 id="more-heading">More insights</h2></div>\n    <div class="grid g3">\n${others.map(card).join('\n')}\n    </div>\n  </section>`
      : '';
    const ogImage = `${SITE}/assets/og/insights-${p.slug}.png`;
    for (const w of aeoWarnings(p, p.body)) console.warn(`AEO warning (${p.slug}): ${w}`);
    const graph = [{
      '@type': 'BlogPosting',
      '@id': `${p.url}#article`,
      headline: p.title,
      description: p.description,
      ...(p.summary ? { abstract: p.summary } : {}),
      image: ogImage,
      datePublished: p.date,
      dateModified: p.updated || p.date,
      articleSection: p.category,
      wordCount: p.wordCount,
      url: p.url,
      mainEntityOfPage: p.url,
      author: { '@type': 'Organization', name: p.author, url: `${SITE}/editorial-standards`, parentOrganization: { '@id': `${SITE}/#organization` } },
      publisher: { '@id': `${SITE}/#organization` },
      inLanguage: 'en-US',
      ...(p.offer ? { mentions: [{ '@type': 'Service', name: p.offer.brand ? `${p.offer.brand} (${p.offer.label})` : p.offer.label, url: `${SITE}${p.offer.href}`, provider: { '@id': `${SITE}/#organization` } }] } : {}),
    }, {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
        { '@type': 'ListItem', position: 2, name: 'Insights', item: `${SITE}/insights/` },
        { '@type': 'ListItem', position: 3, name: p.title, item: p.url },
      ],
    }];
    if (p.faqs.length) {
      graph.push({
        '@type': 'FAQPage',
        mainEntity: p.faqs.map((f) => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })),
      });
    }
    const ld = { '@context': 'https://schema.org', '@graph': graph };
    const summaryBox = p.summary
      ? `    <aside class="short-answer" aria-label="Short answer"><div class="tag">Short answer</div><p>${esc(p.summary)}</p></aside>\n`
      : '';
    const html = addGenerator(fill(postTpl, {
      title: esc(p.title),
      seoTitle: esc(p.seo_title || `${p.title} | MarketCentaur`),
      ogImage,
      updated: p.updated || p.date,
      summaryBox,
      description: esc(p.description),
      url: p.url,
      date: p.date,
      dateLabel: esc(dateLabel(p.date)),
      category: esc(p.category),
      author: esc(p.author),
      readTime: String(p.readTime),
      jsonld: jsonLd(ld),
      ...ctaVars(p.offer),
      body: withHelps(p.html, helpsBlock(p)).trim().split('\n').map((l) => (l ? `      ${l}` : l)).join('\n'),
      more,
    }));
    const file = `${p.slug}.html`;
    fs.writeFileSync(path.join(OUT, file), html);
    written.add(file);
  }

  // Remove pages this script generated earlier whose Markdown source is gone (or is now a draft).
  for (const f of fs.readdirSync(OUT)) {
    if (f === 'index.html' || !f.endsWith('.html') || written.has(f)) continue;
    const content = fs.readFileSync(path.join(OUT, f), 'utf8');
    if (content.includes(GENERATOR)) { fs.unlinkSync(path.join(OUT, f)); console.log(`Removed ${f}`); }
  }

  const indexLd = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: 'MarketCentaur Insights',
    url: `${SITE}/insights/`,
    publisher: { '@id': `${SITE}/#organization` },
    blogPost: posts.map((p) => ({ '@type': 'BlogPosting', headline: p.title, url: p.url, datePublished: p.date })),
  };
  const cards = posts.length
    ? posts.map(card).join('\n')
    : '      <p class="muted">New guides are on the way.</p>';
  fs.writeFileSync(path.join(OUT, 'index.html'), addGenerator(fill(indexTpl, { cards, jsonld: jsonLd(indexLd) })));

  // RSS feed, so Buffer, newsletter tools and readers can pick up new posts automatically.
  const rssDate = (d) => new Date(`${d}T06:00:00+05:30`).toUTCString();
  const feed = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>MarketCentaur Insights</title>
  <link>${SITE}/insights/</link>
  <atom:link href="${SITE}/insights/feed.xml" rel="self" type="application/rss+xml"/>
  <description>Practical guides on AI, automation, growth and competitive intelligence from MarketCentaur.</description>
  <language>en</language>
  <lastBuildDate>${rssDate(posts[0]?.date || today)}</lastBuildDate>
${posts.slice(0, 30).map((p) => `  <item>
    <title>${esc(p.title)}</title>
    <link>${p.url}</link>
    <guid isPermaLink="true">${p.url}</guid>
    <pubDate>${rssDate(p.date)}</pubDate>
    <description>${esc(p.description)}</description>
  </item>`).join('\n')}
</channel>
</rss>
`;
  fs.writeFileSync(path.join(OUT, 'feed.xml'), feed);

  updateBetweenMarkers(path.join(ROOT, 'sitemap.xml'), '<!-- insights:start -->', '<!-- insights:end -->',
    [`  <url><loc>${SITE}/insights/</loc><lastmod>${posts[0]?.date || today}</lastmod></url>`,
      ...posts.map((p) => `  <url><loc>${p.url}</loc><lastmod>${p.updated || p.date}</lastmod></url>`)].join('\n'),
    '</urlset>');

  updateBetweenMarkers(path.join(ROOT, 'llms.txt'), '<!-- insights:start -->', '<!-- insights:end -->',
    ['## Insights', `- [Insights hub](${SITE}/insights/): Practical guides on competitive intelligence, B2B growth, AI and automation.`,
      ...posts.map((p) => `- [${p.title}](${p.url}): ${p.description}`)].join('\n'),
    null);

  console.log(`Built ${posts.length} post(s) and the Insights index.`);
}

// Replaces the text between two marker lines. If the markers are missing, they are added
// before `insertBefore` (or at the end of the file when insertBefore is null).
function updateBetweenMarkers(file, start, end, inner, insertBefore) {
  let text = fs.readFileSync(file, 'utf8');
  const block = `${start}\n${inner}\n${end}`;
  const s = text.indexOf(start);
  const e = text.indexOf(end);
  if (s !== -1 && e !== -1 && e > s) {
    text = text.slice(0, s) + block + text.slice(e + end.length);
  } else if (insertBefore && text.includes(insertBefore)) {
    const i = text.lastIndexOf(insertBefore);
    text = `${text.slice(0, i)}  ${block}\n${text.slice(i)}`;
  } else {
    text = `${text.replace(/\s*$/, '')}\n\n${block}\n`;
  }
  fs.writeFileSync(file, text);
}

build();
