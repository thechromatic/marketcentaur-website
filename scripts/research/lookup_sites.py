import csv, re, json, time, sys, urllib.request, html, threading
from concurrent.futures import ThreadPoolExecutor
src, out = sys.argv[1], sys.argv[2]
done = set()
try:
    for l in open(out): done.add(json.loads(l)['symbol'])
except FileNotFoundError: pass
UA = 'Mozilla/5.0 (compatible; research-sample/1.0)'
rows = [r for r in csv.DictReader(open(src)) if r['SYMBOL'] not in done]
lock = threading.Lock(); f = open(out, 'a')
def one(r):
    s = r['SYMBOL']
    rec = {'symbol': s, 'name': r['NAME_OF_COMPANY'], 'listed': r['DATE_OF_LISTING'], 'series': r['SERIES']}
    for attempt in range(3):
        try:
            req = urllib.request.Request(f'https://www.screener.in/company/{s}/', headers={'User-Agent': UA})
            t = urllib.request.urlopen(req, timeout=30).read().decode('utf-8', 'replace')
            m = re.search(r'<a href="(https?://[^"]+)"\s+target="_blank"\s+rel="noopener noreferrer">\s*<i class="icon-link"></i>', t)
            rec['website'] = html.unescape(m.group(1)) if m else None
            rec['market'] = [(p, a, html.unescape(b)) for p, a, b in re.findall(r'href="/market/([^"]*)"\s+target="_blank"\s+title="([^"]+)">([^<]+)</a>', t)]
            rec.pop('error', None); break
        except Exception as e:
            rec['error'] = str(e)[:200]
            if '404' in rec['error']: break
            time.sleep(10)
    with lock: f.write(json.dumps(rec) + '\n'); f.flush()
    time.sleep(2.5)
with ThreadPoolExecutor(3) as ex: list(ex.map(one, rows))
