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

Never add prices. The script stops with an error if it finds a currency amount or a "% off".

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
   - sends the quote straight away if *Auto-send quote* is Yes and the price and a payment link
     for the customer's region are filled in (India: INR with Razorpay and UPI; elsewhere: USD
     with Stripe and PayPal; "Other payment" such as bank transfer is added to every quote);
   - otherwise saves the quote as a **draft** in Outlook with `[ADD …]` placeholders to finish
     and send by hand.

Keep the *Offer ID* column in the Prices sheet in step with the `id` values in `offers.json`.

Each offer's brand name (e.g. Reel Moments, Bedtime Hero) lives in `content/names.json` under `studio`, not in `offers.json`, so quotes, forms and Make keep matching on the id and descriptive name. See content/catalog/README.md.

## Translated Studio pages

`/<lang>/studio` pages (12 languages) are built by `scripts/local/build.py` from `content/i18n/<lang>.json`. When you add a Studio offer, add its name and card to each `studio.offers` block there (the build stops if one is missing), then run `python3 scripts/local/build.py` after `node scripts/build-studio.mjs`.
