# PayoutSnap

PayoutSnap is a free, no-login eBay fee calculator for U.S. sellers. It calculates the
final value fee on the total amount of the sale (item + shipping charged to the buyer +
sales tax), adds the per-order and promoted listings fees, subtracts the sales tax that
was never seller revenue, and shows both the eBay payout and net profit after costs.

Production domain: **https://payoutsnap.com**

## Stack

- Astro 5, static output, deployed to Cloudflare Pages (`pages.dev` live; custom domain pending)
- Hand-written CSS, no UI framework
- Native TypeScript for the calculator — all amounts are integer cents internally
- Vitest for the calculation test suite
- Playwright Core (local Chrome) for visual and interaction checks

## Commands

```bash
npm install
npm run dev            # local dev server
npm run test           # unit tests
npx astro check        # type check
npm run build          # production build to dist/
npm run preview        # http://127.0.0.1:4173
npm run visual         # requires preview + local Chrome
npm run og             # regenerate OG PNGs + brand icon (Python + Pillow)
```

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
public/                      robots.txt, _headers, favicon, OG images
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

## Cloudflare Pages deployment

- Pages project type: **static**. Build command: `npm run build`. Output directory: `dist`.
  Use Node 20.19+ (Pages' Node 22 default is fine; Astro 5.18.2 is pinned).
- No `functions/` directory, no Pages Functions, no Workers, no D1, no database, no
  server-side runtime, and no environment variables or secrets.
- `src/pages/llms.txt.ts` is an Astro **prerender** endpoint: it runs only during the
  build and emits static `dist/llms.txt`. It is not a Pages Function and never runs in
  production.
- `@astrojs/sitemap` generates the sitemap at build time; `scripts/finalize-sitemap.mjs`
  writes the single `dist/sitemap.xml`, validates the trailing-slash URLs, and removes
  the integration's index/chunk files. No sitemap runtime exists.
- `public/_headers` supplies security/cache headers; `public/robots.txt` is static.
- Connect the repository to Cloudflare Pages and set the production branch. A push to
  that branch rebuilds and deploys automatically. Add `payoutsnap.com` as the custom
  domain and configure `www` → apex plus `http` → `https` redirects in Cloudflare.
- No Cloudflare analytics, Web Analytics, or dashboard data is read by the app. Do not
  add analytics-driven logic. The only third-party script is pvuv.ai (visit statistics),
  injected in production only; it is never used by the calculator or page rendering.
- **Deployment status (2026-12-07):** the `payoutsnap` Pages project was created and the
  first production deployment was uploaded directly from `dist`:
  - https://payoutsnap.pages.dev (production alias)
  - https://589072d5.payoutsnap.pages.dev (deployment URL)
  - `payoutsnap.com` and `www.payoutsnap.com` are attached to the Pages project, but
    both are still **pending** because the zone has no CNAME record yet. Add proxied
    CNAME records for both hostnames to `payoutsnap.pages.dev`, then configure the
    `www` → apex 301 and Always Use HTTPS rules.
  - This was a direct upload, not a Git integration. The GitHub repository is not
    connected to the Pages project yet; future deployments need either a new upload or
    a Pages Git integration.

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
script tag; the dev server contains zero. `npm run preview` serves a production build, so
it will load pvuv.ai and can record a visit — use `npm run dev` for ordinary local
browsing. The Playwright visual check fulfills pvuv.ai requests locally with an empty
response so the check does not pollute production statistics.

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

Push to the production branch. Cloudflare Pages rebuilds and deploys automatically;
**do not change `src/lib/calc-ebay.ts` or the calculation order for a rate change.**
The eBay calculator page copy, FAQ numbers, generated `llms.txt`, and the focused calculator
page derive from this data file. If category rules or category counts change,
also regenerate the OG images with `npm run og` and re-run the checks.

`LEGAL_LAST_UPDATED_ISO` remains the content date used by Terms and by the Privacy
hero/schema. The Privacy footer month is generated from the build date, as requested.

## Current verification status

- `npx astro check`: 0 errors, 0 warnings, 0 hints
- `npx vitest run`: 46 passed, 0 todo
- Production build: 6 HTML pages + single `sitemap.xml` with 5 URLs, each carrying the
  build-date `lastmod`
- Global `verify-seo.mjs` with `/ebay-fee-calculator/` as a core page: **53/53 PASS** on
  both the local production preview and the live Pages deployment
- Lighthouse on the inner page (local production preview, mobile default, pvuv.ai blocked):
  Performance 100, Accessibility 100, Best Practices 100, SEO 100
- Live Pages deployment: `https://payoutsnap.pages.dev` and
  `https://589072d5.payoutsnap.pages.dev` return HTTP 200; `_headers` security headers are
  present; `robots.txt`, `llms.txt`, and `sitemap.xml` are served as their correct content
  types. The custom domains are still pending DNS.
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
- **Custom domains are pending:** `payoutsnap.com` and `www.payoutsnap.com` are attached
  to the Pages project, but Cloudflare reports `CNAME record not set`. Add proxied CNAME
  records for both hostnames to `payoutsnap.pages.dev`, then configure `www` → apex 301
  and Always Use HTTPS. Until then, use the `pages.dev` URL and do not submit the domain
  as final to search engines.
- **No Pages Git integration:** the first deployment was a direct `dist` upload. Pushes
  to GitHub do not deploy automatically until the repository is connected to the Pages
  project.
- GSC/Bing submissions, the pvuv.ai dashboard domain list, and external delivery to
  `feedback@payoutsnap.com` have not been executed/verified in this environment. Use
  `DEPLOY-CHECKLIST.md` and mark each item only after completing it in the relevant
  console.

## Official worked examples

Section 6 of the brief was truncated before the four examples, so the test suite rebuilds
them from the two eBay source pages and records the published figures verbatim:

- Seller Center: Marco ($150 golf clubs), Val ($80 skirt), Chad ($270 sneakers),
  Jodie ($500 phone, with and without a Store)
- Help Center: the $400 example and the $9,500 trading card example

46 tests pass, including the three new Women's bags & handbags cases and all six official worked examples. Chad’s example only asserts
the published $21.60 fee because eBay does not publish the pre-tax/tax split for that
order.

See `DEPLOY.md` for the Cloudflare Pages, domain, Search Console/Bing, pvuv.ai domain,
and 14-day launch-freeze checklist, and `DEPLOY-CHECKLIST.md` for the tick-box version
including the external `feedback@payoutsnap.com` delivery test.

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

See `CLAUDE.md` → “上线前必须处理”. The remaining launch items include confirmation of eBay’s actual effective dates, the truncated About-page requirements, the business model, and the production Cloudflare Pages deployment. Section 6 of the brief should still be compared against the
reconstructed official cases when the original text is available.
