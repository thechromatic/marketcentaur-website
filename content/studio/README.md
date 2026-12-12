# MarketCentaur Studio

Studio is the consumer (B2C) side of MarketCentaur: done-for-you AI services for individuals and
families, at `/studio` and `/studio/<offer-id>`.

## Pages

`offers.json` holds the Studio offers (21 in December 2026); an optional `forTeams` list names catalog service ids, shown as "For teams and employers" cards. `scripts/build-studio.mjs` turns it into:

- `studio.html` (hub) and `studio/<offer-id>.html` (one page per offer, each with a brief form)
- the Studio entries in `sitemap.xml` and `llms.txt` (between the `studio:start` / `studio:end` markers)

After editing `offers.json`, run from the repo root:

```
node scripts/build-studio.mjs
python3 scripts/seo/og-images.py   # share images for new pages
node scripts/seo/audit.mjs
```

## Payment methods (`payments.json`)

`payments.json` is the one source for how customers can pay: the chips and sentence on Studio offer
pages, the hub FAQ, bundle pages and llms.txt. List only methods that work today. As of 11 Dec 2026
that is PayPal checkout (cards and PayPal accounts, almost any country), UPI for buyers in India, and
bank transfer for larger orders. When Razorpay (cards, netbanking, wallets in India), Stripe, Apple Pay
or Google Pay goes live, add it there and rebuild (`node scripts/build-studio.mjs`,
`node scripts/build-bundles.mjs`). Region guides (`scripts/regions/build.py`) and the language pages
(`content/i18n/*.json`) carry their own short payment line; update them too. Legal pages list
providers separately and change only with the owner.

## Prices (shown on the site since 6 Dec 2026)

Studio is the one place the site shows prices (owner decision, 6 Dec 2026; B2B work still says
"fixed quote after a scoping call"). `prices.json` holds a US dollar list price and an India rupee
price for every offer and package, plus the express-delivery and multi-service rules. The site shows
only the global US dollar price (owner decision, 9 Dec 2026: no separate India or INR prices in any
content); the rupee price is kept for quotes only. The build shows the USD price on package cards ("From" on hub and home cards), in the Offer JSON-LD and in llms.txt, and stops
if any package lacks a price. Never type prices into `offers.json`, `packages.json` or
`collections.json`: the script stops on a currency amount or a "% off" there.

When a price changes, change `prices.json` **and** the Prices and Package prices sheets in
*MarketCentaur Studio.xlsx* (the quote scenario reads the sheets). Costs, margins and supplier notes
are private and never go in this repo. Research behind the prices: project file
`research/studio-pricing-2026-12-06.md`.

## Packages, editions and life-moment pages

- `packages.json`: every offer has the same three fixed-scope packages (Essential, Signature,
  Complete) with what's included and the usual delivery time, plus personalised `editions` (by
  country, culture, occasion or stage of life). They show on each offer page, and the brief form
  gets a required **Package** select and an optional **Edition** select. Links such as
  `/studio/career-makeover?package=Signature&edition=US%20resume%20edition#brief` preselect both.
- `collections.json`: one page per life moment at `/studio/for/<slug>` (weddings, job seekers,
  students and parents, families, creators, moving abroad), each with picks (offer + edition +
  package). Seasonal pushes and social posts link here.
- The build stops if an offer lacks the three packages or a collection names an unknown offer,
  package or edition. Prices sheet: one row per Offer ID and Package.

## Quote-then-pay flow

1. A customer sends a brief. `assets/studio.js` adds an order ref (`MCS-YYMMDD-XXXX`) and writes
   every answer into one `message` field.
2. `assets/forms.js` sends it as usual (email to hello@ and the "MarketCentaur website leads"
   scenario, which logs it in *MarketCentaur Leads.xlsx*) and, for Studio forms only, also to the
   Studio webhook (`STUDIO_WEBHOOK_URL`).
3. The Make.com scenario **MarketCentaur Studio quotes** adds the order to the *Orders* sheet of
   *MarketCentaur Studio.xlsx* (adi@marketcentaur.com OneDrive), looks the offer up on the
   *Prices* sheet, and then:
   - sends the quote (the confirmed package price) straight away if *Auto-send quote* is Yes and the price and a payment link
     for the customer's region are filled in (elsewhere: USD with the PayPal link, which takes cards
     and PayPal accounts; India: UPI, and Razorpay once it is live; "Other payment" such as bank transfer is
     added to every quote);
   - otherwise saves the quote as a **draft** in Outlook with `[ADD …]` placeholders to finish
     and send by hand.

Keep the *Offer ID* column in the Prices sheet in step with the `id` values in `offers.json`.

Each offer's brand name (e.g. Reel Moments, Bedtime Hero) lives in `content/names.json` under `studio`, not in `offers.json`, so quotes, forms and Make keep matching on the id and descriptive name. See content/catalog/README.md.

## Translated Studio pages

`/<lang>/studio` pages (12 languages) are built by `scripts/local/build.py` from `content/i18n/<lang>.json`. When you add a Studio offer, add its name and card to each `studio.offers` block there (the build stops if one is missing), then run `python3 scripts/local/build.py` after `node scripts/build-studio.mjs`.

## Bundles and cross-sell

`content/bundles.json` holds every bundle (Studio-only "you", business "business", and "both" for employers,
founders and teams that pair business services with Studio services). `node scripts/build-bundles.mjs`
(run after `build-studio.mjs` and `build-catalog.mjs`; the nightly Build Insights workflow runs it) builds
`/bundles` and `/bundles/<id>`, and adds "Bundle and save" blocks to Studio offer pages, the Studio hub,
the Studio thank-you box and practice pages. Studio bundles show a price only when `content/studio/prices.json`
exists (sum of the package prices less its `bundle.percent`). Business and "both" bundles never show prices.
Studio bundle briefs reach the Studio quotes scenario with Offer ID `bundle-<id>` and Package "Bundle";
keep a Prices sheet row per Studio bundle. Every bundle needs a two-word brand name that doesn't clash with
`content/names.json` (the build checks). The 7 catalog bundles in `content/catalog/extras.json` also have pages here.

## Free kits (lead magnets)

`free-kits.json` holds one free, email-gated kit per life-moment collection (prompt pack + checklist PDF,
most with a CSV sheet). Each kit nudges to ONE Studio offer. `node scripts/build-free-kits.mjs` (run after
`build-bundles.mjs`; the nightly Build Insights workflow runs it) builds `/free-kits`, `/free-kits/<slug>` and
the noindex `/free-kits/<slug>/download` pages, writes the CSVs, and adds an inline form to the matching
`/studio/for/<collection>` page, a pointer on the offer page and a strip on the Studio hub (between
`free-kits:start/end` markers). After changing a kit's sections, re-render its PDF with
`node scripts/free-kits/render-pdfs.mjs [slug]`. The form posts as `free-kit` with `request_type`
"Free kit: <name>", `kit`, `nudge_offer` and an unticked `nurture_opt_in`; only people who tick it get the
three follow-up emails (copy kept in project files, not in this public repo). No prices in the JSON.
Follow-up emails: `content/studio/free-kit-emails.md` → `node scripts/free-kits/build-emails.mjs` → `free-kits/emails.json`.
The Make "MarketCentaur website leads" scenario reads that file for opted-in sign-ups, sends email 1 through Brevo
and schedules emails 2 and 3 (day 1 and day 3; Brevo schedules at most 72 hours ahead). `/unsubscribe` (noindex)
posts as form `unsubscribe`, and the same scenario blocks the contact in Brevo and cancels scheduled emails.

## Employee offers (At work)

`work-ai-kit` (Role Ready) and `promotion-pack` (Next Rung) are for employees paying from their own pocket, with an
optional request note for their employer. `/studio/for/at-work` groups them with AI coaching and certificate study
plans; the `career-climb` bundle pairs them. `at-work.json` maps each industry page to a work-kit edition, and
`scripts/build-bundles.mjs` adds a "For people who work here" block to every `industries/<slug>.html` (between
`at-work:start/end` markers). A new industry page gets the general links until it is added to `at-work.json`.
