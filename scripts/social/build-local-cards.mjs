#!/usr/bin/env node
// Renders localized (non-English) social cards, 1080x1350, for posts in local languages.
//
// Input:  content/social/local/<id>.json   Output: assets/social/local/<id>.png
// {
//   "lang": "es",                 // BCP 47 tag; "ar" and "ur" render right to left
//   "eyebrow": "Reel Moments · Studio",
//   "headline": "The hook, in the language (max ~90 characters)",
//   "body": "One value sentence naming the offer (max ~160 characters)",
//   "price": "Desde US$25",       // optional; Studio only, from content/studio/prices.json, USD only
//   "url": "marketcentaur.com/es/studio"
// }
// Latin text uses the brand's Inter files; Devanagari, Arabic, Bengali, Japanese and Chinese use
// Noto Sans, downloaded once into scripts/social/fonts/cache/ (git-ignored) from google/fonts.
// Only cards whose JSON is newer than their PNG are rendered. Run: node scripts/social/build-local-cards.mjs [id ...]

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = path.join(ROOT, 'content', 'social', 'local');
const OUT = path.join(ROOT, 'assets', 'social', 'local');
const FONTS = path.join(ROOT, 'scripts', 'social', 'fonts');
const CACHE = path.join(FONTS, 'cache');
const LOGO = path.join(ROOT, 'assets', 'marketcentaur-logo-transparent.png');
const NOTO = {
  'Noto Sans Devanagari': 'notosansdevanagari/NotoSansDevanagari%5Bwdth,wght%5D.ttf',
  'Noto Sans Arabic': 'notosansarabic/NotoSansArabic%5Bwdth,wght%5D.ttf',
  'Noto Sans Bengali': 'notosansbengali/NotoSansBengali%5Bwdth,wght%5D.ttf',
  'Noto Sans JP': 'notosansjp/NotoSansJP%5Bwght%5D.ttf',
  'Noto Sans SC': 'notosanssc/NotoSansSC%5Bwght%5D.ttf',
};
const SCRIPT_FONT = { hi: 'Noto Sans Devanagari', ar: 'Noto Sans Arabic', ur: 'Noto Sans Arabic', bn: 'Noto Sans Bengali', ja: 'Noto Sans JP', zh: 'Noto Sans SC' };
const RTL = new Set(['ar', 'ur']);
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const b64 = (f) => fs.readFileSync(f).toString('base64');

async function notoFace(name) {
  fs.mkdirSync(CACHE, { recursive: true });
  const file = path.join(CACHE, name.replace(/ /g, '') + '.ttf');
  if (!fs.existsSync(file)) {
    const res = await fetch('https://raw.githubusercontent.com/google/fonts/main/ofl/' + NOTO[name]);
    if (!res.ok) throw new Error(`font download failed: ${name} ${res.status}`);
    fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  }
  return `@font-face{font-family:"${name}";font-weight:100 900;src:url(data:font/ttf;base64,${b64(file)}) format("truetype")}`;
}

function interFaces() {
  return [['Medium', 500], ['SemiBold', 600], ['Bold', 700], ['ExtraBold', 800]]
    .map(([n, w]) => `@font-face{font-family:"MC Inter";font-weight:${w};src:url(data:font/otf;base64,${b64(path.join(FONTS, `Inter-${n}.otf`))}) format("opentype")}`).join('');
}

async function html(card) {
  const lang = card.lang.split('-')[0];
  const script = SCRIPT_FONT[lang];
  const faces = interFaces() + (script ? await notoFace(script) : '');
  const family = `"MC Inter"${script ? `,"${script}"` : ''},sans-serif`;
  const dir = RTL.has(lang) ? 'rtl' : 'ltr';
  const h = card.headline.length > 70 ? 72 : card.headline.length > 45 ? 84 : 96;
  return `<!doctype html><html lang="${esc(card.lang)}" dir="${dir}"><head><meta charset="utf-8"><style>${faces}
*{margin:0;padding:0;box-sizing:border-box}
body{width:1080px;height:1350px;font-family:${family};color:#f5f7fa;background:#020C24;overflow:hidden}
.s{position:relative;width:1080px;height:1350px;padding:88px 84px;display:flex;flex-direction:column;
background:radial-gradient(900px 700px at 100% 0%,rgba(47,123,255,.28),transparent 60%),radial-gradient(700px 600px at 0% 100%,rgba(25,211,255,.14),transparent 60%),#020C24}
.top{display:flex;align-items:center;justify-content:space-between}
.logo{height:64px}
.lang{font-size:28px;font-weight:700;color:#020C24;background:#19D3FF;border-radius:999px;padding:10px 26px;letter-spacing:.02em}
.mid{flex:1;display:flex;flex-direction:column;justify-content:center}
.bar{width:120px;height:10px;border-radius:6px;background:linear-gradient(90deg,#19D3FF,#2F7BFF);margin-bottom:44px}
.eyebrow{font-size:34px;font-weight:700;color:#19D3FF;margin-bottom:30px;letter-spacing:.01em}
h1{font-size:${h}px;line-height:1.14;font-weight:800;letter-spacing:${script ? '0' : '-.035em'}}
.body{font-size:42px;line-height:1.45;color:#b7c0cc;font-weight:500;margin-top:44px}
.price{display:inline-block;margin-top:48px;font-size:38px;font-weight:800;color:#f5f7fa;background:#071A45;border:2px solid #2F7BFF;border-radius:18px;padding:16px 30px}
.foot{font-size:36px;font-weight:700;color:#19D3FF;direction:ltr;text-align:${dir === 'rtl' ? 'right' : 'left'}}
</style></head><body><section class="s"><div class="top"><img class="logo" src="data:image/png;base64,${b64(LOGO)}"><span class="lang">${esc(card.lang_label || card.lang.toUpperCase())}</span></div>
<div class="mid"><div class="bar"></div><div class="eyebrow">${esc(card.eyebrow)}</div><h1>${esc(card.headline)}</h1>${card.body ? `<div class="body">${esc(card.body)}</div>` : ''}${card.price ? `<div><span class="price">${esc(card.price)}</span></div>` : ''}</div>
<div class="foot">${esc(card.url)}</div></section></body></html>`;
}

const only = process.argv.slice(2);
const files = fs.readdirSync(SRC).filter((f) => f.endsWith('.json')).filter((f) => !only.length || only.includes(f.replace(/\.json$/, '')));
const todo = files.filter((f) => {
  const png = path.join(OUT, f.replace(/\.json$/, '.png'));
  return only.length || !fs.existsSync(png) || fs.statSync(png).mtimeMs < fs.statSync(path.join(SRC, f)).mtimeMs;
});
if (!todo.length) { console.log('local cards: nothing to render'); process.exit(0); }
fs.mkdirSync(OUT, { recursive: true });
let chromium;
try { ({ chromium } = await import('playwright')); } catch { ({ chromium } = createRequire(import.meta.url)('playwright')); }
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const page = await browser.newPage({ viewport: { width: 1080, height: 1350 } });
for (const f of todo) {
  const card = JSON.parse(fs.readFileSync(path.join(SRC, f), 'utf8'));
  await page.setContent(await html(card), { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const out = path.join(OUT, f.replace(/\.json$/, '.png'));
  await page.screenshot({ path: out });
  console.log('rendered', path.relative(ROOT, out));
}
await browser.close();
