# Service catalog

`practices-1.json` and `practices-2.json` hold the 17 practices and their services.
`extras.json` holds the bundles and the industry pages added in November 2026.

`scripts/build-catalog.mjs` turns them into:

- `/practices/` (hub) and `/practices/<slug>.html` (one page per practice)
- `/industries/<slug>.html` for each industry in `extras.json`
- `/assets/catalog.json`, which the Ask MarketCentaur assistant reads
- the practice blocks on the homepage, services page, how-it-works page and industries page
- sitemap.xml and llms.txt entries

## Editing

1. Edit the JSON. Each service has an `id`, `name`, `type` (`diagnose`, `build` or `run`),
   `timeline`, `summary` and `includes`. An optional `studio` names the matching Studio offer id
   (content/studio/offers.json); the card then links to the personal version.
2. Push. The Build Insights workflow runs the script and commits the pages. To preview
   locally: `node scripts/build-catalog.mjs`.

Never type prices into the practice or extras JSON. The script stops with an error if it finds a
currency amount or a "% off" there. Since 12 Dec 2026 (owner decision) services that cost far less
than the usual market rate show "Starting US$X": add the service id to `starting-prices.json`
(`usd`, optional `unit` such as "a month"). The build shows it on the card, in JSON-LD (minPrice),
assets/catalog.json and llms.txt. Services not listed there stay "fixed quote after a scoping call".

## Switches

- **Lead copies to Make.com:** paste a webhook URL into `MAKE_WEBHOOK_URL` in `assets/forms.js`.
- **AI answers in the assistant:** add `ANTHROPIC_API_KEY` under Cloudflare Pages → Settings →
  Environment variables. Without it the assistant matches questions to the catalog in the browser.

## Brand names

Every service has a brand name in `content/names.json` (December 2026), shown above the
descriptive name in card headings, in JSON-LD (`alternateName`), in `assets/catalog.json` and in
llms.txt. The descriptive name stays the main name for search, and ids, URLs, form values and the
Prices sheet keys never change.

- **B2B:** each practice has a family name and every service in it is "Family + plain word":
  Compass (AI strategy), Workhorse (automation and agents), Frontline (customer experience),
  Inkwell (marketing, content, video), Wayfinder (search, web, ecommerce), Stride (sales and
  RevOps), Marquee (events), Keystone (strategy advisory), Sightline (intelligence), Gauge (data),
  Folio (knowledge and documents), Scaffold (web and apps), Groundwork (cloud and workplace),
  Rampart (security and privacy), Uplift (people and training), Charter (governance and ESG),
  Backbone (operations and finance). Example: Compass Scan = AI Readiness Scan.
- **Studio:** a short two-word name per offer, e.g. Reel Moments = personalised occasion videos.
- **Flagship pages** (services.html sprints and managed AI services) are named by hand from the
  `flagship` list.

A new service needs a name here too (the build warns if one is missing). Keep names plain (no
hype words), unique, and check a new name against well-known products in the same field.
