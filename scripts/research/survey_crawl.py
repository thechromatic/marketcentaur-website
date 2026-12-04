import json, re, sys, time, ssl, gzip, zlib, urllib.request, urllib.error, urllib.parse, threading
from concurrent.futures import ThreadPoolExecutor
UA = 'Mozilla/5.0 (compatible; web-readiness-survey/1.0)'
BOTS = ['GPTBot','OAI-SearchBot','ChatGPT-User','ClaudeBot','Claude-SearchBot','Claude-User','anthropic-ai','PerplexityBot','Perplexity-User','Google-Extended','CCBot','Bytespider','Applebot-Extended','Meta-ExternalAgent','Amazonbot','cohere-ai','Googlebot','Bingbot']
DELAY = 1.5
MAXB = 2_000_000

def get(url):
    req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept': '*/*', 'Accept-Encoding': 'gzip, deflate'})
    try:
        r = urllib.request.urlopen(req, timeout=25)
        code, final, ct, enc = r.status, r.geturl(), r.headers.get('Content-Type',''), r.headers.get('Content-Encoding','')
        body = r.read(MAXB)
    except urllib.error.HTTPError as e:
        code, final, ct, enc = e.code, e.geturl() if hasattr(e,'geturl') else url, e.headers.get('Content-Type','') if e.headers else '', e.headers.get('Content-Encoding','') if e.headers else ''
        try: body = e.read(200000)
        except Exception: body = b''
    except Exception as e:
        return {'error': type(e).__name__ + ': ' + str(e)[:150]}
    try:
        if enc == 'gzip': body = gzip.decompress(body)
        elif enc == 'deflate': body = zlib.decompress(body)
    except Exception: pass
    return {'code': code, 'final': final, 'ct': ct.lower(), 'text': body.decode('utf-8','replace')}

def parse_robots(txt):
    groups, cur, last_ua = [], None, False
    sitemaps = []
    for line in txt.splitlines():
        line = line.split('#',1)[0].strip()
        if ':' not in line: continue
        k, v = line.split(':',1); k = k.strip().lower(); v = v.strip()
        if k == 'user-agent':
            if not last_ua or cur is None:
                cur = {'agents': [], 'rules': []}; groups.append(cur)
            cur['agents'].append(v.lower()); last_ua = True
        elif k in ('allow','disallow'):
            last_ua = False
            if cur is not None: cur['rules'].append((k, v))
        elif k == 'sitemap':
            sitemaps.append(v)
        else:
            last_ua = False if k != 'crawl-delay' else last_ua
    return groups, sitemaps

def match(rule, path):
    if rule == '': return False
    pat = re.escape(rule).replace(r'\*','.*')
    if pat.endswith(r'\$'): pat = pat[:-2] + '$'
    return re.match(pat, path) is not None

def status_for(groups, bot):
    b = bot.lower()
    spec = [g for g in groups if any(a != '*' and (a == b or a in b) for a in g['agents'])]
    named = bool(spec)
    if not spec: spec = [g for g in groups if '*' in g['agents']]
    if not spec: return 'allowed', 'none'
    rules = [r for g in spec for r in g['rules']]
    best = None
    for k, v in rules:
        if match(v, '/'):
            if best is None or len(v) > len(best[1]) or (len(v) == len(best[1]) and k == 'allow'): best = (k, v)
    blocked = best is not None and best[0] == 'disallow'
    # partial: disallow rules exist but root allowed
    partial = not blocked and any(k == 'disallow' and v for k, v in rules)
    return ('blocked' if blocked else 'partial' if partial else 'allowed'), ('named' if named else 'wildcard')

def types_in(obj, out):
    if isinstance(obj, dict):
        t = obj.get('@type')
        if isinstance(t, str): out.add(t)
        elif isinstance(t, list): out.update(x for x in t if isinstance(x, str))
        for v in obj.values(): types_in(v, out)
    elif isinstance(obj, list):
        for v in obj: types_in(v, out)

def is_html(r): return 'html' in r.get('ct','') or r.get('text','').lstrip()[:200].lower().startswith(('<!doctype','<html','<head','<?xml-stylesheet'))

def audit(rec):
    out = {'symbol': rec['symbol']}
    site = rec['website']
    p = urllib.parse.urlparse(site if '://' in site else 'http://' + site)
    host = p.netloc
    tried = []
    home = None
    for base in ('https://' + host + '/', 'http://' + host + '/'):
        r = get(base); time.sleep(DELAY); tried.append(base)
        if 'error' not in r and r['code'] < 400 and r['text'].strip():
            home = r; break
        home = r
    if home is None or 'error' in home or home.get('code',999) >= 400:
        out['reachable'] = False; out['home_error'] = home.get('error') or home.get('code'); return out
    out['reachable'] = True
    fu = urllib.parse.urlparse(home['final']); origin = f'{fu.scheme}://{fu.netloc}'
    out['https'] = fu.scheme == 'https'; out['origin_host'] = fu.netloc
    h = home['text']
    types = set(); ld_blocks = re.findall(r'<script[^>]*type=["\']?application/ld\+json["\']?[^>]*>(.*?)</script>', h, re.S|re.I)
    bad = 0
    for b in ld_blocks:
        try: types_in(json.loads(b.strip()), types)
        except Exception:
            bad += 1
            types.update(re.findall(r'"@type"\s*:\s*"([^"]+)"', b))
    out['jsonld_blocks'] = len(ld_blocks); out['jsonld_invalid'] = bad; out['types'] = sorted(types)
    out['microdata_org'] = bool(re.search(r'itemtype=["\']https?://schema\.org/(Organization|Corporation|LocalBusiness)', h, re.I))
    out['meta_noindex'] = bool(re.search(r'<meta[^>]+name=["\']robots["\'][^>]+noindex', h, re.I))
    out['generator'] = (re.search(r'<meta[^>]+name=["\']generator["\'][^>]+content=["\']([^"\']+)', h, re.I) or [None,None])[1]
    out['wordpress'] = 'wp-content' in h
    # robots
    r = get(origin + '/robots.txt'); time.sleep(DELAY)
    sitemaps = []
    if 'error' in r: out['robots'] = 'error'
    elif r['code'] == 200 and not is_html(r) and r['text'].strip():
        out['robots'] = 'present'
        groups, sitemaps = parse_robots(r['text'])
        out['robots_len'] = len(r['text'])
        out['cf_managed'] = 'cloudflare managed' in r['text'].lower()
        out['bots'] = {b: status_for(groups, b) for b in BOTS}
    else:
        out['robots'] = 'missing' if 'error' not in r else 'error'; out['robots_code'] = r.get('code')
    out['robots_sitemaps'] = len(sitemaps)
    # llms.txt
    r = get(origin + '/llms.txt'); time.sleep(DELAY)
    out['llms'] = ('error' not in r and r['code'] == 200 and not is_html(r) and len(r['text'].strip()) > 20)
    if out['llms']: out['llms_head'] = r['text'][:120]
    # sitemap
    cands = [s for s in sitemaps[:2]] + [origin + '/sitemap.xml', origin + '/sitemap_index.xml']
    out['sitemap'] = False
    for i, s in enumerate(cands[:3]):
        r = get(s); time.sleep(DELAY)
        if 'error' not in r and r['code'] == 200 and re.search(r'<(urlset|sitemapindex)\b', r['text'][:5000]):
            out['sitemap'] = True; out['sitemap_via'] = 'robots' if i < len(sitemaps[:2]) else 'default'; break
    return out

def main(meta, outp):
    recs = [json.loads(l) for l in open(meta)]
    done = set()
    try:
        for l in open(outp): done.add(json.loads(l)['symbol'])
    except FileNotFoundError: pass
    todo = [r for r in recs if r.get('website') and 'google.' not in r['website'] and r['symbol'] not in done]
    # dedupe hosts
    seen = set(); uniq = []
    for r in todo:
        h = urllib.parse.urlparse(r['website']).netloc.lower().removeprefix('www.')
        if h in seen: continue
        seen.add(h); uniq.append(r)
    lock = threading.Lock()
    f = open(outp, 'a')
    def run(r):
        try: o = audit(r)
        except Exception as e: o = {'symbol': r['symbol'], 'crash': str(e)[:200]}
        with lock: f.write(json.dumps(o) + '\n'); f.flush()
    with ThreadPoolExecutor(8) as ex: list(ex.map(run, uniq))
if __name__ == '__main__': main(sys.argv[1], sys.argv[2])
