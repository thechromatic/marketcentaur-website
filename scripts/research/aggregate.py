import json, sys, collections
D = (sys.argv[1] if len(sys.argv) > 1 else 'data') + '/'
SECT = dict(l.strip().split('|') for l in open(D+'sectors.txt'))
SECT = {k: v.replace(' Companies','') for k, v in SECT.items()}
meta = {}
for l in open(D+'meta.jsonl'):
    r = json.loads(l); meta[r['symbol']] = r
crawl = {}
for l in open(D+'crawl.jsonl'):
    r = json.loads(l); crawl[r['symbol']] = r
ORG = {'Organization','Corporation','LocalBusiness','ProfessionalService','Store','OnlineStore','OnlineBusiness','EducationalOrganization','MedicalOrganization','NGO','FinancialService','HomeAndConstructionBusiness','AutomotiveBusiness','FoodEstablishment','Restaurant','LodgingBusiness','Hotel','GeneralContractor','Manufacturer','MedicalBusiness','Pharmacy','HealthAndBeautyBusiness','EmploymentAgency','TravelAgency','RealEstateAgent','LegalService','AccountingService','InsuranceAgency','BankOrCreditUnion','Hospital','School','CollegeOrUniversity','SportsOrganization','NewsMediaOrganization','ShoppingCenter','ClothingStore','ElectronicsStore','HardwareStore','FurnitureStore','JewelryStore','GroceryStore','Dentist','Physician','EntertainmentBusiness','RecyclingCenter','InternetCafe','Electrician','Plumber','HVACBusiness','RoofingContractor','MovingCompany','SelfStorage','Library','GovernmentOrganization','Brewery','Winery','Bakery','CafeOrCoffeeShop','DryCleaningOrLaundry'}
ANSWER = ['OAI-SearchBot','PerplexityBot','Claude-SearchBot']
TRAIN = ['GPTBot','ClaudeBot','Google-Extended','CCBot']
AIBOTS = ['GPTBot','OAI-SearchBot','ChatGPT-User','ClaudeBot','Claude-SearchBot','Claude-User','anthropic-ai','PerplexityBot','Perplexity-User','Google-Extended','CCBot','Bytespider','Applebot-Extended','Meta-ExternalAgent','Amazonbot','cohere-ai']
def sector(m):
    for p, a, b in m.get('market', []):
        return SECT.get(p.split('/')[0], 'Unclassified')
    return 'Unclassified'
rows = []
for s, m in meta.items():
    w = m.get('website')
    has = bool(w) and 'google.' not in w
    c = crawl.get(s)
    rows.append({'symbol': s, 'sector': sector(m), 'has_site': has, 'crawled': c is not None, 'c': c or {}})
def blocked(c, b): return c.get('robots') == 'present' and c['bots'][b][0] == 'blocked'
def named(c, b): return c.get('robots') == 'present' and c['bots'][b][1] == 'named'
def stats(rs):
    R = [r['c'] for r in rs if r['c'].get('reachable')]
    n = len(R)
    if not n: return {'n': 0}
    pct = lambda k: round(100 * sum(1 for c in R if k(c)) / n, 1)
    o = {'n': n}
    o['https'] = pct(lambda c: c.get('https'))
    o['robots'] = pct(lambda c: c.get('robots') == 'present')
    o['names_any_ai_bot'] = pct(lambda c: any(named(c, b) for b in AIBOTS))
    o['blocks_any_ai'] = pct(lambda c: any(blocked(c, b) for b in AIBOTS))
    o['blocks_any_answer'] = pct(lambda c: any(blocked(c, b) for b in ANSWER))
    o['blocks_all_answer'] = pct(lambda c: all(blocked(c, b) for b in ANSWER))
    o['blocks_any_train'] = pct(lambda c: any(blocked(c, b) for b in TRAIN))
    o['blocks_googlebot'] = pct(lambda c: blocked(c, 'Googlebot'))
    o['blocks_all_wildcard'] = pct(lambda c: blocked(c, 'Googlebot') and blocked(c, 'GPTBot'))
    o['per_bot'] = {b: pct(lambda c, b=b: blocked(c, b)) for b in AIBOTS + ['Googlebot','Bingbot']}
    o['per_bot_named'] = {b: pct(lambda c, b=b: named(c, b)) for b in AIBOTS}
    o['llms'] = pct(lambda c: c.get('llms'))
    o['any_jsonld'] = pct(lambda c: c.get('jsonld_blocks', 0) > 0)
    o['org_jsonld'] = pct(lambda c: bool(ORG & set(c.get('types', []))))
    o['localbusiness_jsonld'] = pct(lambda c: bool((ORG - {'Organization','Corporation'}) & set(c.get('types', []))))
    o['faq'] = pct(lambda c: 'FAQPage' in c.get('types', []))
    o['sitemap'] = pct(lambda c: c.get('sitemap'))
    o['wordpress'] = pct(lambda c: c.get('wordpress'))
    o['cf_managed'] = pct(lambda c: c.get('cf_managed'))
    o['noindex'] = pct(lambda c: c.get('meta_noindex'))
    base = lambda c: not any(blocked(c, b) for b in ANSWER) and not blocked(c,'Googlebot') and c.get('sitemap') and bool(ORG & set(c.get('types', []))) and not c.get('meta_noindex')
    o['basics3'] = pct(base)
    o['basics_plus_faq_llms'] = pct(lambda c: base(c) and 'FAQPage' in c.get('types', []) and c.get('llms'))
    o['zero_of_four'] = pct(lambda c: not c.get('sitemap') and not (ORG & set(c.get('types', []))) and 'FAQPage' not in c.get('types', []) and not c.get('llms'))
    return o
out = {'listed': len(rows), 'with_site': sum(r['has_site'] for r in rows), 'crawled_hosts': sum(r['crawled'] for r in rows),
       'reachable': sum(1 for r in rows if r['c'].get('reachable')), 'all': stats(rows)}
by = collections.defaultdict(list)
for r in rows: by[r['sector']].append(r)
out['sectors'] = {k: stats(v) for k, v in sorted(by.items(), key=lambda kv: -len(kv[1]))}
out['sector_listed'] = {k: len(v) for k, v in by.items()}
out['unreach_reasons'] = collections.Counter(str(r['c'].get('home_error'))[:40] for r in rows if r['crawled'] and not r['c'].get('reachable')).most_common(8)
out['llms_yoast'] = sum(1 for r in rows if r['c'].get('llms') and 'yoast' in (r['c'].get('llms_head') or '').lower())
json.dump(out, open(D+'aggregate.json','w'), indent=1)
print(json.dumps(out, indent=1))
