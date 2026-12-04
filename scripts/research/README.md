# AI search readiness survey (4 Dec 2026)

Scripts behind the Insights study "AI Search Readiness of 489 Listed Indian SME Websites". No company data is stored in this repository; only the aggregated CSV in `assets/data/`.

1. Download the NSE Emerge equity list (`SME_EQUITY_L.csv`) and drop the rights-entitlement lines (symbols ending in `-RE`).
2. `python3 -I scripts/research/lookup_sites.py list.csv meta.jsonl` finds each company's official website and sector label (Screener company page, about one request per second overall).
3. `python3 -I scripts/research/survey_crawl.py meta.jsonl crawl.jsonl` fetches the homepage, /robots.txt, /llms.txt and up to three sitemap addresses per site, at least 1.5 s apart per site, with a generic user agent.
4. `python3 -I scripts/research/aggregate.py <folder with meta.jsonl, crawl.jsonl, sectors.txt>` prints the aggregate figures. `sectors.txt` maps Screener sector codes (IN01 to IN12) to names.

Limits are listed in the article. Re-running on another date will give different numbers.
