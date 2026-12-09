#!/usr/bin/env node
// Renders each free kit in content/studio/free-kits.json to free-kits/files/<slug>.pdf (A4, brand colours).
// Needs Playwright with Chromium (npm --prefix scripts install; npx --prefix scripts playwright install chromium).
//   node scripts/free-kits/render-pdfs.mjs [slug]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const require = createRequire(path.join(ROOT, 'scripts', 'package.json'));
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = await import('playwright')); }
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const { kits } = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/studio/free-kits.json'), 'utf8'));
const names = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/names.json'), 'utf8')).studio || {};
const offersRaw = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/studio/offers.json'), 'utf8'));
const OFFERS = new Map((Array.isArray(offersRaw) ? offersRaw : offersRaw.offers).map((o) => [o.id, o]));
const font = path.join(ROOT, 'assets/fonts/manrope-latin-wght-normal.woff2');
const logo = path.join(ROOT, 'assets/marketcentaur-logo-transparent.png');
const only = process.argv[2];

const html = (k) => {
  const o = OFFERS.get(k.offer); const b = typeof names[k.offer] === 'string' ? names[k.offer] : names[k.offer]?.name || '';
  return `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Manrope;src:url(file://${font}) format('woff2');font-weight:200 800}
@page{size:A4;margin:16mm 16mm 18mm}
body{font-family:Manrope,sans-serif;color:#0b1733;font-size:10.5pt;line-height:1.5;margin:0}
.top{background:#020C24;color:#fff;border-radius:10px;padding:18px 22px;display:flex;justify-content:space-between;align-items:center}
.top img{height:30px}.top .eb{color:#19D3FF;font-size:8pt;letter-spacing:.18em;text-transform:uppercase;font-weight:800}
h1{font-size:21pt;margin:14px 0 4px;line-height:1.15}.lead{color:#3a4a6b;margin:0 0 10px}
.how{background:#eef6ff;border-left:4px solid #19D3FF;padding:9px 12px;border-radius:6px;font-size:9.5pt;margin:8px 0 6px}
h2{font-size:12.5pt;margin:16px 0 6px;color:#2F7BFF;break-after:avoid}
ol,ul{margin:0;padding-left:20px}li{margin:0 0 7px;break-inside:avoid}
ol li{background:#f5f8fe;border:1px solid #dce6f8;border-radius:6px;padding:7px 10px;list-style-position:inside;margin-left:-20px}
ul.cl{list-style:none;padding-left:0}ul.cl li:before{content:"☐  ";color:#2F7BFF;font-weight:800}
.cta{margin-top:16px;background:#071A45;color:#fff;border-radius:10px;padding:14px 18px;break-inside:avoid}
.cta b{color:#19D3FF}.fine{color:#6a7a99;font-size:8pt;margin-top:12px}
</style></head><body>
<div class="top"><img src="file://${logo}"><div class="eb">Free kit · MarketCentaur Studio</div></div>
<h1>${esc(k.name)}</h1><p class="lead">${esc(k.lead)}</p>
<div class="how"><b>How to use:</b> copy a prompt, replace the [brackets] with your details and paste it into ChatGPT, Claude, Gemini or any AI assistant. Read every answer and keep only what is true and right for you.</div>
${k.sections.map((s) => `<h2>${esc(s.h)}</h2>${s.kind === 'checklist' ? `<ul class="cl">${s.items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>` : `<ol>${s.items.map((i) => `<li>${esc(i)}</li>`).join('')}</ol>`}`).join('')}
<div class="cta">Short on time? <b>${esc(b ? `${b}: ` : '')}${esc(o.name)}</b>. We do it for you with AI tools, and a person reviews it before it reaches you. Send a brief at <b>marketcentaur.com/studio/${k.offer}</b></div>
<p class="fine">From MarketCentaur Studio. Made with AI tools and reviewed by a person. Check every AI answer before you rely on it, and never paste passwords, ID numbers or bank details into an AI tool. Free to use for yourself and your family; please don't resell it. marketcentaur.com/free-kits</p>
</body></html>`;
};

const browser = await chromium.launch();
const page = await browser.newPage();
fs.mkdirSync(path.join(ROOT, 'free-kits/files'), { recursive: true });
for (const k of kits) {
  if (only && k.slug !== only) continue;
  const tmp = path.join(ROOT, 'free-kits/files', `.${k.slug}.html`);
  fs.writeFileSync(tmp, html(k));
  await page.goto('file://' + tmp); await page.evaluate(() => document.fonts.ready);
  await page.pdf({ path: path.join(ROOT, 'free-kits/files', `${k.slug}.pdf`), format: 'A4', printBackground: true, margin: { top: '16mm', bottom: '18mm', left: '16mm', right: '16mm' } });
  fs.unlinkSync(tmp);
  console.log(`render-pdfs: ${k.slug}.pdf`);
}
await browser.close();
