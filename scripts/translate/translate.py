#!/usr/bin/env python3
"""Machine-translate whole pages into the language folders, and keep hreflang, links and the sitemap in step.

    python3 scripts/translate/translate.py            # translate (if GOOGLE_CLOUD_API_KEY is set) + sync
    python3 scripts/translate/translate.py --sync     # no API calls: rebuild translated pages from the cache + sync
    python3 scripts/translate/translate.py --plan     # show what is done, what is next and the character cost

Config: content/i18n/machine.json. Cache: content/i18n/mt/<folder>.json (segment hash -> translation) and
content/i18n/mt/ledger.json (characters sent per day). Run after the page builders and before
scripts/nav/apply-nav.mjs (which writes nav and footer onto every page, including these).

A page is written for a language only when every text segment of it is in the cache, so visitors never
see a half-translated page. Hand-written language pages (no <meta name="mc-mt">) are never touched.
"""
import glob, hashlib, html, json, os, re, sys, urllib.request, datetime

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SITE = 'https://marketcentaur.com'
CFG = json.load(open(os.path.join(ROOT, 'content', 'i18n', 'machine.json'), encoding='utf-8'))
MT_DIR = os.path.join(ROOT, 'content', 'i18n', 'mt')
LANGS = CFG['languages']
FOLDER_HL = {l['folder']: l['hreflang'] for l in LANGS}
FOLDER_HL.update(CFG.get('other_folders', {}))
NEVER = set(CFG['never'])
TODAY = datetime.date.today().isoformat()
KEY = os.environ.get('GOOGLE_CLOUD_API_KEY', '')

NAMES = json.load(open(os.path.join(ROOT, 'content', 'names.json'), encoding='utf-8'))
def _names(o):
    if isinstance(o, str): yield o
    elif isinstance(o, dict):
        for k, v in o.items():
            if not k.startswith('_'): yield from _names(v)
    elif isinstance(o, list):
        for v in o: yield from _names(v)
TERMS = sorted({t for t in list(_names({k: v for k, v in NAMES.items() if k != '_readme'})) + CFG['keep_terms'] if 2 < len(t) < 40}, key=len, reverse=True)
TERM_RE = re.compile(r'(?<![\w-])(' + '|'.join(re.escape(t) for t in TERMS) + r')(?![\w-])')

# ------------------------------------------------------------------ cache and ledger
def load(p, default):
    return json.load(open(p, encoding='utf-8')) if os.path.exists(p) else default
CACHE = {l['folder']: load(os.path.join(MT_DIR, f"{l['folder']}.json"), {}) for l in LANGS}
LEDGER = load(os.path.join(MT_DIR, 'ledger.json'), {'total': 0, 'days': {}})
def save():
    os.makedirs(MT_DIR, exist_ok=True)
    for f, c in CACHE.items():
        if c: json.dump(dict(sorted(c.items())), open(os.path.join(MT_DIR, f'{f}.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    json.dump(LEDGER, open(os.path.join(MT_DIR, 'ledger.json'), 'w'), indent=1)
h = lambda s: hashlib.sha1(s.encode('utf-8')).hexdigest()[:16]

# ------------------------------------------------------------------ segmentation
TOKEN = re.compile(r'(<!--[\s\S]*?-->|<[^>]+>)')
INLINE = {'a', 'strong', 'em', 'b', 'i', 'span', 'br', 'small', 'abbr', 'code', 'sup', 'sub', 'mark', 'time', 'u', 's', 'bdi'}
SKIP = {'script', 'style', 'svg', 'noscript', 'textarea', 'template', 'pre'}
ATTRS = ('alt', 'placeholder', 'aria-label', 'title')
META = re.compile(r'<meta\s+(?:name|property)="(description|og:title|og:description|twitter:title|twitter:description)"\s+content="([^"]*)"')
LETTER = re.compile(r'[A-Za-z]{2}')
tagname = lambda t: (re.match(r'</?\s*([a-zA-Z0-9]+)', t) or [None, ''])[1].lower()

def protect(seg):
    """Mark brand and product names so Google leaves them as they are."""
    parts = re.split(r'(<[^>]+>)', seg)
    return ''.join(p if p.startswith('<') else TERM_RE.sub(r'<span class="notranslate">\1</span>', p) for p in parts)
def unprotect(seg):
    return re.sub(r'<span class="notranslate">(.*?)</span>', r'\1', seg)

def segments(doc):
    """Yield (kind, start, end, text) for every translatable piece. kind: run | attr | meta."""
    toks = TOKEN.split(doc)
    pos, skip, run, out = 0, None, [], []
    def flush():
        if not run: return
        a, b = run[0][0], run[-1][1]
        raw = doc[a:b]
        lead = len(raw) - len(raw.lstrip()); trail = len(raw) - len(raw.rstrip())
        text = re.sub(r'<[^>]+>', '', raw)
        if LETTER.search(html.unescape(text)): out.append(('run', a + lead, b - trail, raw.strip()))
        run.clear()
    for t in toks:
        a, b = pos, pos + len(t); pos = b
        if not t: continue
        if t.startswith('<'):
            name = tagname(t)
            if skip:
                if t.startswith('</') and name == skip: skip = None
                continue
            if t.startswith('<!--'): flush(); continue
            if name in SKIP and not t.startswith('</') and not t.endswith('/>'): flush(); skip = name; continue
            for at in ATTRS:
                for m in re.finditer(r'\s' + at + r'="([^"]*)"', t):
                    if LETTER.search(m.group(1)) and not (at == 'title' and name == 'link'):
                        out.append(('attr', a + m.start(1), a + m.end(1), m.group(1)))
            if name == 'meta':
                m = META.match(t)
                if m and LETTER.search(m.group(2)): out.append(('meta', a + m.start(2), a + m.end(2), m.group(2)))
            if name in INLINE and run: run.append((a, b)); continue
            if name in INLINE and not t.startswith('</'): run.append((a, b)); continue
            flush()
        else:
            if skip: continue
            run.append((a, b))
    flush()
    return out

def source_pieces(doc):
    """Text sent to Google for each segment (format=html)."""
    return [(k, a, b, protect(s) if k == 'run' else html.escape(html.unescape(s), quote=False)) for k, a, b, s in segments(doc)]

# ------------------------------------------------------------------ Google Cloud Translation
def google(texts, target):
    if os.environ.get('MT_FAKE'): return ['»' + t for t in texts]   # test mode: no API call
    out = []
    for i in range(0, len(texts), 100):
        chunk = texts[i:i + 100]
        body = json.dumps({'q': chunk, 'source': 'en', 'target': target, 'format': 'html'}).encode()
        req = urllib.request.Request('https://translation.googleapis.com/language/translate/v2', data=body,
                                     headers={'Content-Type': 'application/json', 'X-Goog-Api-Key': KEY})
        res = json.load(urllib.request.urlopen(req, timeout=120))
        out += [t['translatedText'] for t in res['data']['translations']]
    return out

def budget_left():
    day = LEDGER['days'].get(TODAY, 0)
    return max(0, min(CFG['daily_chars'] - day, CFG['total_chars'] - LEDGER['total']))

def spend(n):
    LEDGER['days'][TODAY] = LEDGER['days'].get(TODAY, 0) + n; LEDGER['total'] += n

# ------------------------------------------------------------------ pages
def pages(include_parked=False):
    seen, out = set(), []
    for b in CFG['batches']:
        if b.get('parked') and not include_parked: continue
        for pat in b['pages']:
            for f in sorted(glob.glob(os.path.join(ROOT, pat))):
                rel = os.path.relpath(f, ROOT).replace(os.sep, '/')
                if rel in seen or rel in NEVER or rel.split('/')[0] in FOLDER_HL: continue
                s = open(f, encoding='utf-8').read()
                if re.search(r'<meta name="robots" content="[^"]*noindex', s): continue
                seen.add(rel); out.append((b['name'], rel))
    return out

def url_of(rel):
    u = '/' + re.sub(r'(?:index)?\.html$', '', rel)
    return u
def lang_url(folder, rel):
    u = url_of(rel)
    return f'/{folder}' + (u if u != '/' else '/')
def is_hand(path):
    return os.path.exists(path) and 'name="mc-mt"' not in open(path, encoding='utf-8').read()

NOTE_EN = 'This page was translated automatically from English. The <a class="textlink" href="{en}" hreflang="en">English version</a> is the reference.'

def render(rel, lang, doc, pieces, cache):
    folder, hl = lang['folder'], lang['hreflang']
    out, last = [], 0
    for k, a, b, src in pieces:
        tr = cache[h(src)]
        if k == 'run': tr = unprotect(tr)
        else: tr = html.escape(html.unescape(unprotect(tr)), quote=True)
        out.append(doc[last:a]); out.append(tr); last = b
    out.append(doc[last:]); s = ''.join(out)
    # options without a value keep the English text as their value (forms and the Make scenarios read values)
    s = re.sub(r'<html lang="[^"]*"[^>]*>', f'<html lang="{hl}"' + (' dir="rtl"' if lang.get('rtl') else '') + '>', s, count=1)
    u = SITE + lang_url(folder, rel)
    s = re.sub(r'<link rel="canonical" href="[^"]*">', f'<link rel="canonical" href="{u}">', s, count=1)
    s = re.sub(r'<meta property="og:url" content="[^"]*">', f'<meta property="og:url" content="{u}">', s, count=1)
    s = re.sub(r'<meta property="og:locale" content="[^"]*">', f'<meta property="og:locale" content="{hl.replace("-", "_")}">', s, count=1)
    # structured data: one WebPage in this language that points at the English original
    title = html.unescape((re.search(r'<title>([\s\S]*?)</title>', s) or [None, ''])[1]).strip()
    desc = html.unescape((re.search(r'<meta name="description" content="([^"]*)"', s) or [None, ''])[1])
    ld = {'@context': 'https://schema.org', '@type': 'WebPage', '@id': u + '#webpage', 'url': u, 'name': title, 'description': desc,
          'inLanguage': hl, 'isPartOf': {'@type': 'WebSite', 'name': 'MarketCentaur', 'url': SITE + '/'},
          'translationOfWork': {'@id': SITE + url_of(rel)}}
    s = re.sub(r'\s*<script type="application/ld\+json">[\s\S]*?</script>', '', s)
    s = s.replace('</head>', '<script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False).replace('<', '\\u003c') + '</script>\n'
                  f'<meta name="mc-mt" content="{folder}">\n</head>', 1)
    note = cache[h(NOTE_EN)].replace('{en}', url_of(rel))
    note_html = f'<p class="muted small mcmt-note" style="max-width:1100px;margin:12px auto 0;padding:0 20px">{note}</p>'
    if '<main' in s: s = re.sub(r'(<main[^>]*>)', r'\1' + note_html.replace('\\', '\\\\'), s, count=1)
    return s

def option_values(doc):
    """Give <option> elements without a value attribute their English text as value."""
    def fix(m):
        tag, text = m.group(1), m.group(2)
        if 'value=' in tag: return m.group(0)
        return tag[:-1] + f' value="{html.escape(html.unescape(text.strip()), quote=True)}">' + text + '</option>'
    return re.sub(r'(<option\b[^>]*>)([^<]*)</option>', fix, doc)

def translate(plan_only=False, sync_only=False):
    todo, written, cost = [], 0, 0
    note_src = NOTE_EN
    pending = {l['folder']: set() for l in LANGS}   # --plan: text already counted for an earlier page
    for batch, rel in pages():
        doc = option_values(open(os.path.join(ROOT, rel), encoding='utf-8').read())
        pieces = source_pieces(doc)
        need_all = list(dict.fromkeys([p[3] for p in pieces] + [note_src]))
        for lang in LANGS:
            folder = lang['folder']; target = os.path.join(ROOT, folder, rel)
            if is_hand(target): continue
            cache = CACHE[folder]
            missing = [t for t in need_all if h(t) not in cache]
            chars = sum(len(t) for t in missing if h(t) not in pending[folder])
            if plan_only: pending[folder].update(h(t) for t in missing)
            if missing and not sync_only and not plan_only:
                if not (KEY or os.environ.get('MT_FAKE')) or chars > budget_left():
                    todo.append((batch, rel, folder, chars)); continue
                for t, tr in zip(missing, google(missing, lang['google'])): cache[h(t)] = tr
                spend(chars); cost += chars; missing = []
            if missing:
                todo.append((batch, rel, folder, chars)); continue
            os.makedirs(os.path.dirname(target), exist_ok=True)
            out = render(rel, lang, doc, pieces, cache)
            if not os.path.exists(target) or open(target, encoding='utf-8').read() != out:
                open(target, 'w', encoding='utf-8').write(out); written += 1
    save()
    return todo, written, cost

# ------------------------------------------------------------------ sync: links, hreflang, sitemap
def country_codes():
    """Language-country hreflang codes per folder, from the demand ranking (same rule as scripts/local/build.py)."""
    c = json.load(open(os.path.join(ROOT, 'content', 'i18n', 'countries.json'), encoding='utf-8'))
    score = lambda x: round(sum(x[k] * w for k, w in c['weights'].items()), 2)
    out = {}
    for x in c['countries']:
        if x.get('hold') or not x.get('page') or score(x) < c['cutoffs']['3']: continue
        pairs = ([(x['hreflang'], x['page'])] if x.get('hreflang') else []) + [tuple(p) for p in x.get('extra_hreflang', [])]
        for code, page in pairs: out.setdefault(page.strip('/'), []).append(code)
    return out

def mt_pages():
    for f in sorted(glob.glob(os.path.join(ROOT, '*', '**', '*.html'), recursive=True)):
        rel = os.path.relpath(f, ROOT).replace(os.sep, '/')
        if rel.split('/')[0] in FOLDER_HL and 'name="mc-mt"' in open(f, encoding='utf-8').read(): yield rel

def exists_page(u):
    u = u.rstrip('/') or ''
    return os.path.exists(os.path.join(ROOT, u.lstrip('/') + '.html')) or os.path.exists(os.path.join(ROOT, u.lstrip('/'), 'index.html'))

def sync():
    mts = list(mt_pages())
    # 1. links inside translated pages point at the same language where that page exists
    for rel in mts:
        folder = rel.split('/')[0]; p = os.path.join(ROOT, rel); s = open(p, encoding='utf-8').read()
        def fix(m):
            u = m.group(2); path, _, frag = u.partition('#'); path, _, qs = path.partition('?')
            first = path.strip('/').split('/')[0]
            if not path.startswith('/') or path.startswith('//') or first in FOLDER_HL or first in ('assets', 'go', 'c'): return m.group(0)
            cand = f'/{folder}' + (path if path != '/' else '/')
            if not exists_page(cand): return m.group(0)
            return m.group(1) + cand + ('?' + qs if qs else '') + ('#' + frag if frag else '') + '"'
        main = re.search(r'<main[\s\S]*</main>', s)
        if main:
            new = re.sub(r'(<a\b[^>]*\shref=")([^"]+)"', fix, main.group(0))
            s2 = s[:main.start()] + new + s[main.end():]
            if s2 != s: open(p, 'w', encoding='utf-8').write(s2)
    # 2. hreflang clusters for every English page that has any language version
    extra = country_codes(); clusters = 0
    groups = {}
    for f in glob.glob(os.path.join(ROOT, '**', '*.html'), recursive=True):
        rel = os.path.relpath(f, ROOT).replace(os.sep, '/')
        first = rel.split('/')[0]
        if first in FOLDER_HL and rel.count('/') >= 1:
            en = rel.split('/', 1)[1]
            if os.path.exists(os.path.join(ROOT, en)): groups.setdefault(en, []).append(first)
    for en, folders in groups.items():
        lines = [f'<link rel="alternate" hreflang="en" href="{SITE}{url_of(en)}">']
        for folder in sorted(folders, key=lambda x: list(FOLDER_HL).index(x)):
            for code in [FOLDER_HL[folder]] + extra.get(folder, []):
                lines.append(f'<link rel="alternate" hreflang="{code}" href="{SITE}{lang_url(folder, en)}">')
        lines.append(f'<link rel="alternate" hreflang="x-default" href="{SITE}{url_of(en)}">')
        block = '<!-- hreflang:start -->\n' + '\n'.join(lines) + '\n<!-- hreflang:end -->'
        for rel in [en] + [f'{x}/{en}' for x in folders]:
            p = os.path.join(ROOT, rel); s = open(p, encoding='utf-8').read()
            if '<!-- hreflang:start -->' in s: s2 = re.sub(r'<!-- hreflang:start -->[\s\S]*?<!-- hreflang:end -->', lambda m: block, s, count=1)
            else: s2 = s.replace('</head>', block + '\n</head>', 1)
            if s2 != s: open(p, 'w', encoding='utf-8').write(s2); clusters += 1
    # 3. sitemap
    p = os.path.join(ROOT, 'sitemap.xml'); s = open(p, encoding='utf-8').read()
    s = re.sub(r'\s*<!-- mt:start -->[\s\S]*?<!-- mt:end -->', '', s)
    locs = ''.join(f'  <url><loc>{SITE}{lang_url(r.split("/")[0], r.split("/", 1)[1])}</loc></url>\n' for r in mts
                   if f'<loc>{SITE}{lang_url(r.split("/")[0], r.split("/", 1)[1])}</loc>' not in s)
    s = s.replace('</urlset>', '<!-- mt:start -->\n' + locs + '<!-- mt:end -->\n</urlset>')
    open(p, 'w', encoding='utf-8').write(s)
    return len(mts), clusters

def plan():
    todo, _, _ = translate(plan_only=True)
    by = {}
    for batch, rel, folder, chars in todo: by.setdefault(batch, [0, 0]); by[batch][0] += 1; by[batch][1] += chars
    parked = [(b, r) for b, r in pages(include_parked=True) if (b, r) not in pages()]
    print(f"Spent so far: {LEDGER['total']:,} characters; today {LEDGER['days'].get(TODAY, 0):,} of {CFG['daily_chars']:,}; limit {CFG['total_chars']:,}.")
    for b, (n, c) in by.items(): print(f'  to do in "{b}": {n} page-languages, about {c:,} characters ')
    print(f'  parked: {len(parked)} pages x {len(LANGS)} languages')

if __name__ == '__main__':
    if '--plan' in sys.argv: plan(); sys.exit()
    todo, written, cost = translate(sync_only='--sync' in sys.argv)
    n, clusters = sync()
    print(f'translate: {cost:,} characters sent, {written} pages written, {n} machine-translated pages in total, {clusters} hreflang blocks updated, {len(todo)} page-languages waiting'
          + ('' if KEY else ' (GOOGLE_CLOUD_API_KEY not set: cache only)'))
