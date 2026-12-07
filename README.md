# PayoutSnap

PayoutSnap is a free, no-login eBay fee calculator for U.S. sellers. It calculates the
final value fee on the total amount of the sale (item + shipping charged to the buyer +
sales tax), adds the per-order and promoted listings fees, subtracts the sales tax that
was never seller revenue, and shows both the eBay payout and net profit after costs.

Production domain: **https://payoutsnap.com**

## Stack

- Astro 5, static output, configured for **Cloudflare Workers static assets**
  (`wrangler.jsonc`; production console deployment still pending)
- Hand-written CSS, no UI framework
- Native TypeScript for the calculator — all amounts are integer cents internally
- Vitest for the calculation test suite
- Playwright Core (local Chrome) for visual and interaction checks
- Wrangler 4.171 for local Workers serving and GitHub/Workers deployment

## Commands

```bash
npm install
npm run dev            # Astro development server
npm run test           # unit tests
npx astro check        # type check
npm run build          # production build to dist/
npm run preview        # build, then wrangler dev on http://127.0.0.1:8787
npm run deploy         # build, then wrangler deploy (apex static Worker)
npm run deploy:www     # deploy the www → apex redirect Worker
npm run visual         # requires the Wrangler preview + local Chrome
npm run og             # regenerate OG PNGs + brand icon (Python + Pillow)
```

Node **22.12+** is required for Wrangler 4.171. The original deployment brief said
`NODE_VERSION=20`, but current Wrangler cannot run on Node 20 while also supporting
`compatibility_date: "2026-12-07"`. Use Node 22.12+ / `NODE_VERSION=22` in Cloudflare.

## Project layout

```text
src/data/ebay-fees-us.ts     Fee rates, the single data source
src/data/site.ts             Domain, brand definition, page dates, OG map
src/lib/calc-ebay.ts         Pure calculation, integer cents
src/lib/describe-rate.ts     Shared rate descriptions for tables and result card
src/lib/reports.ts           Phase 2 placeholder only (comments, no implementation)
src/components/              FeeCalculator, ResultCard, FeeTable
src/layouts/Base.astro       Title/H1/canonical/OG/JSON-LD/breadcrumbs/footer
src/pages/                   Home, ebay-fee-calculator, about, privacy, terms, 404, prerender llms
src/scripts/calculator.ts    Client-side form wiring
tests/calc-ebay.test.ts      Calculation tests
wrangler.jsonc               Workers static-assets config
wrangler.www.jsonc           www → apex redirect Worker config
workers/www-redirect.js      Dedicated www 301 redirect Worker
public/                      robots.txt, _headers, _redirects, favicon, OG images
```

## Rate data

Sources, checked **2026-12-07**:

- https://www.ebay.com/sellercenter/selling/start-selling-on-ebay/seller-fees
- https://www.ebay.com/help/selling/fees-credits-invoices/selling-fees?id=4822

Every rate record carries an `effectiveDate`, a `sourceUrl`, and the category's rate
rule. Rates cover 11 individual-seller categories and 17 eBay Store categories. Missing
Store categories fall back to the non-Store rate and the UI shows a warning.

The complete individual-seller table is on
`/ebay-fee-calculator/#rate-table`; the home page stays a hub. The table is generated
only from `src/data/ebay-fees-us.ts` and includes the rate check date and links to both
official eBay pages. Coins & paper money is sourced from the Help Center row (13.25% up
to $7,500, then 2.35%); the Seller Center individual table does not list it separately,
so the data comment records the evidence. Heavy equipment uses eBay's published
two-tier rule: 3% up to $15,000 and 0.5% above $15,000. Women's bags & handbags uses
the official whole-amount rule: 15% at or below $2,000 and 9% above it.

The calculation order is fixed:

1. `total = itemPrice + shippingCharged + salesTax`
2. `fvf` on the total, using the category rule
3. per-order fee ($0.30 at ≤ $10, $0.40 above; sneakers $150+ pay none)
4. promoted listings fee
5. eBay fee total
6. `payout = total - fees - salesTax`
7. `netProfit = payout - shippingCost - itemCost - otherListingFees`
8. effective fee rate

## Cloudflare Workers static assets

- Deployment is defined by `wrangler.jsonc`; there is no Pages project in this workflow.
  Build command: `npm run build`; deploy command: `npx wrangler deploy`.
- `wrangler.jsonc` has no `main` and no `assets.binding`: Workers serves `./dist` directly.
- The three static-assets settings are intentional:
  - `html_handling: "force-trailing-slash"` keeps the five canonical URLs and all internal
    links on trailing slashes instead of generating avoidable auto-slash redirects.
  - `not_found_handling: "404-page"` serves the project's `dist/404.html`; Workers does not
    guess a Pages-style 404.
  - `compatibility_date: "2026-12-07"` pins runtime behavior to the deployment date.
- Workers' built-in slash normalization is a 307, so `public/_redirects` supplies explicit
  one-hop **301** rules for `/ebay-fee-calculator`, `/about`, `/privacy`, and `/terms`.
- No `functions/` directory, no Worker script, no Pages Functions, no D1, no database, and
  no server-side runtime or secrets.
- `src/pages/llms.txt.ts` is an Astro **prerender** endpoint: it runs only during the
  build and emits static `dist/llms.txt`.
- `@astrojs/sitemap` generates the sitemap at build time; `scripts/finalize-sitemap.mjs`
  writes the single `dist/sitemap.xml` with a build-date `lastmod`, validates the
  trailing-slash URLs, and removes the integration's index/chunk files.
- `public/_headers` supplies security/cache headers; `public/robots.txt` is static and
  includes `Disallow: /cdn-cgi/`.
- `wrangler.www.jsonc` deploys a separate `payoutsnap-www` Worker whose only job is a
  301 from `www.payoutsnap.com` to the bare domain, preserving path and query. This is
  isolated from the static-assets Worker and does not handle sale data.
- No Cloudflare analytics, Web Analytics, or dashboard data is read by the app. Do not
  add analytics-driven logic. The only third-party script is pvuv.ai (visit statistics),
  injected in production only; it is never used by the calculator or page rendering.
- `workers_dev: true` keeps the `https://payoutsnap.arvinchan2023.workers.dev` smoke-test
  URL available while the production custom domain is being attached.
- **Deployment status (2026-12-07):** Worker `payoutsnap` deployed with `wrangler deploy`;
  the custom domain **https://payoutsnap.com** is attached and returns HTTP 200, and the
  live verifier passes 53/53. The latest deployment version is
  `d5d84c95-10bc-46d5-b58c-dd2795a225c6`. **www.payoutsnap.com** is attached to the small
  `payoutsnap-www` redirect Worker and returns a 301 to the bare domain. `workers.dev`
  remains available for smoke tests but is not reachable from this local network.
- **Existing Pages project:** an earlier workspace attempt created a Pages project named
  `payoutsnap`. Its pending custom-domain attachments were detached so they do not block
  the Workers domain. It is not part of this deployment; do not create another Pages
  project. Delete the old project only with explicit confirmation.

### Visit analytics (pvuv.ai)

The only third-party script is pvuv.ai, injected once in `src/layouts/Base.astro` so
every page gets it:

```html
<script defer
  src="https://www.pvuv.ai/f.js"
  data-api="https://in.pvuv.ai"
  data-site="5jE99Rz5"></script>
```

Implementation requirements:

- `is:inline` is required so Astro does not bundle or rewrite the external script.
- It is wrapped in `import.meta.env.PROD`; `npm run dev` must not load or report it.
- No `data-spa`, `data-adguard`, or `data-adclient` attributes.
- It is not used by any calculation, rendering decision, or content logic.

Production build verification: all six generated HTML pages contain exactly one pvuv.ai
script tag; the Astro dev server contains zero. `npm run preview` serves a production
build through Wrangler, so it will load pvuv.ai and can record a visit — use `npm run dev`
for ordinary local browsing. The Playwright visual check fulfills pvuv.ai requests locally
with an empty response so the check does not pollute production statistics.

**Privacy disclosure (resolved 2026-12-07):** the Privacy page now states that
PayoutSnap uses pvuv.ai, lists the data pvuv.ai collects, explains the keyed IP/network
hash and approximate location, describes retention limits and visitor choices, includes
a cookie/storage table without invented names, and links to
https://www.pvuv.ai/privacy. The privacy OG image now reads
“Analytics: pvuv.ai · no ad trackers.” No legal-compliance or anonymity claims were
added.

### Updating eBay fees

For a routine rate change, edit **only** `src/data/ebay-fees-us.ts`:

1. `rate` — the `ratePct` value(s) inside the category's `rule`
2. `effectiveDate`
3. `sourceUrl`

Push to the connected Workers Git branch, or run `npm run deploy`; the Workers build
rebuilds and deploys. **Do not change `src/lib/calc-ebay.ts` or the calculation order for
a rate change.** The eBay calculator page copy, FAQ numbers, generated `llms.txt`, and the
focused calculator page derive from this data file. If category rules or category counts
change, also regenerate the OG images with `npm run og` and re-run the checks.

`LEGAL_LAST_UPDATED_ISO` remains the content date used by Terms and by the Privacy
hero/schema. The Privacy footer month is generated from the build date, as requested.

## Current verification status

- `npx astro check`: 0 errors, 0 warnings, 0 hints
- `npx vitest run`: 46 passed, 0 todo
- Production build: 6 HTML pages + single `sitemap.xml` with 5 URLs, each carrying the
  build-date `lastmod`
- Workers deployment: version `d5d84c95-10bc-46d5-b58c-dd2795a225c6`; the custom domain
  `https://payoutsnap.com` returns HTTP 200 and the live verifier passes **53/53**
- `www.payoutsnap.com` returns **301** to `https://payoutsnap.com` (including paths with
  a trailing slash in one hop)
- Global `verify-seo.mjs` with `/ebay-fee-calculator/` as a core page: **53/53 PASS** on
  both the local Wrangler static-assets preview and the live custom domain
- Wrangler local route checks: the seven checks in `DEPLOY.md` pass, including a one-hop
  **301** from `/ebay-fee-calculator` to `/ebay-fee-calculator/` and the project's own
  404 page
- Lighthouse on the inner page (local Wrangler preview, mobile default, pvuv.ai blocked):
  Performance 100, Accessibility 100, Best Practices 100, SEO 100
- Verifier core checks: 6 visible FAQs match the FAQPage JSON-LD; the rate table has
  `id="rate-table"`, 11 non-Store rows, the 2026-12-07 check date, and official eBay source
  links
- Internal links: 73 checked, **0 broken**; no “on the homepage” anchor violations
- Homepage checks: Organization + WebApplication, no FAQPage, 0 rate-table data rows,
  and an H1 that does not contain `eBay Fee Calculator` (2026-12-07)
- Visual/interaction check at 1440 px and 375 px: no horizontal overflow, no console
  errors, calculator interactions verified (store toggle, fallback warning, validation,
  reset, large values); the inner table and 6 FAQs were included in this run
- pvuv.ai script: 1 occurrence in each of the six production HTML pages; 0 in dev
- Privacy page: forbidden strings (`no analytics`, `analytics cookies`, `None`) have 0
  matches; three pvuv.ai disclosure sections, cookie table, pvuv.ai privacy link, and
  build-generated footer month are present; privacy OG image regenerated

## Known issues

- **Inner title vs social title:** the task specified a 58-character page title
  (`eBay Fee Calculator 2026 — Fees & Real Payout | PayoutSnap`) and a different
  56-character OG/Twitter title (`eBay Fee Calculator 2026 — Exact Fees & Your Real
  Payout`). Both are implemented, so the inner page is the only page whose `og:title`
  and `<title>` differ; the other five pages match. A strict empty-difference check
  requires choosing one string.
- **Remaining console work:** the Worker, `payoutsnap.com`, and the `www` 301 are live,
  but the Workers Git integration, GSC/Bing/pvuv/email checks must still be done manually.
  The `workers.dev` hostname is not reachable from this local network, so the custom
  domain is the verification target. `DEPLOY.md` has the exact checklist.
- **Node version deviation:** the brief requested `NODE_VERSION=20`, but Wrangler 4.171
  requires Node 22.12+ and the newest Node-20-compatible Wrangler cannot support
  `compatibility_date: "2026-12-07"`. The local checks use Node 22; the console must use
  `NODE_VERSION=22`.
- **Existing Pages project:** an earlier workspace attempt created `payoutsnap` as a
  Pages project. Its pending custom domains were detached; it is not used here. Do not
  create another Pages project. Delete it only with explicit confirmation.
- GSC/Bing submissions, the pvuv.ai dashboard domain list, and external delivery to
  `feedback@payoutsnap.com` have not been executed/verified in this environment. Use
  `DEPLOY.md` and mark each item only after completing it in the relevant console.

## Official worked examples

Section 6 of the brief was truncated before the four examples, so the test suite rebuilds
them from the two eBay source pages and records the published figures verbatim:

- Seller Center: Marco ($150 golf clubs), Val ($80 skirt), Chad ($270 sneakers),
  Jodie ($500 phone, with and without a Store)
- Help Center: the $400 example and the $9,500 trading card example

46 tests pass, including the three new Women's bags & handbags cases and all six official worked examples. Chad’s example only asserts
the published $21.60 fee because eBay does not publish the pre-tax/tax split for that
order.

See `DEPLOY.md` for the Workers, Git integration, domain, Search Console/Bing, pvuv.ai
domain, and first-production-flight checklist, including the external
`feedback@payoutsnap.com` delivery test.

## Launch blockers

Resolved in this pass:

- [x] Privacy page and privacy OG image updated for pvuv.ai (2026-12-07)
- [x] `feedback@payoutsnap.com` Email Routing configured
- [x] Full individual-seller rate table added to `/ebay-fee-calculator/#rate-table`,
      with 11 categories, 7 special-category rows, the check date, and source links
- [x] Six visible FAQs on the inner page, matched by FAQPage JSON-LD
- [x] Project verifier rules encoded in `seo-verify.config.json`; 53/53 PASS
- [x] Inner page title changed to the requested 2026 title while preserving the existing
      H1, URL, canonical, and OG image

See `CLAUDE.md` → “上线前必须处理”. The remaining launch items include confirmation of
eBay’s actual effective dates, the truncated About-page requirements, the business model,
and the production Cloudflare Workers deployment. Section 6 of the brief should still be
compared against the reconstructed official cases when the original text is available.
