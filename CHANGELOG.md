# Changelog

## 2026-12-17 — High-intent long-tail GEO & SEO guide pages (Task 002)

- Added 3 static, crawlable long-tail guide/reference pages computed at build time from `src/data/ebay-fees-us.ts` and `calculateEbayFees()`:
  - `/ebay-sales-tax-fees/` — direct answer, 0% vs. 8% sales tax comparison (`$1.20` FVF difference), and 3 FAQs synced with `FAQPage` JSON-LD.
  - `/ebay-promoted-listings-calculator/` — 0%, 2%, 5%, and 10% standard Promoted Listings comparison table and scope limits.
  - `/ebay-fee-rates-by-category/` — full 11 individual-seller and 17 eBay Store category tables with tiered vs. whole-amount notes and `Rates last verified`.
- Added 3 OG share cards (`public/og/ebay-*.png`), one-hop 301 rules in `public/_redirects`, interactive intermediate breadcrumbs in `Base.astro`, internal guide links on `/` and `/ebay-fee-calculator/`, and updated `finalize-sitemap.mjs`, `scripts/indexnow.mjs`, and `/llms.txt` to cover all 8 URLs.
- Deployed Worker version `241de7ce-f27b-4f5c-acc3-332bb7e0effe` to `https://payoutsnap.com` (live `verify-seo.mjs` 68/68 PASS) and submitted all 8 URLs via IndexNow (HTTP 200).
- Kept all existing `<title>`, `<h1>`, canonicals, fee numbers, and calculator logic unchanged.

## 2026-12-17 — Static worked examples, expanded FAQs, and JSON-LD enhancements

- Added 4 build-time static worked examples on `/ebay-fee-calculator/` computed directly via `calculateEbayFees()` (low-ticket ≤ $10 tier, standard ~$50 sale, $150+ sneaker waiver, and Promoted Listings + eBay Store electronics), explicitly separating Buyer Total, eBay Fees, Sales Tax Remitted, Bank Payout, and Net Profit.
- Added `WebSite` JSON-LD on `/`, upgraded application JSON-LD to `["WebApplication", "SoftwareApplication"]`, and expanded `/ebay-fee-calculator/` FAQs to 8 visible Q&As synced 1:1 with `FAQPage` JSON-LD (adding dedicated net-profit and no-login/privacy FAQs).
- Added explicit `Rates last verified` and U.S. single-item scope/limitations wording to `FeeTable.astro` and synced `/llms.txt` with all 4 worked examples and limitations.
- Deployed Worker version `5562b0a0-ab55-41b8-91da-7bedbf6e1ef2` to `https://payoutsnap.com` (live `verify-seo.mjs` 53/53) and submitted all 5 URLs via IndexNow (HTTP 200).
- Kept all URLs, `<title>`, `<h1>`, canonicals, OG images, fee numbers, and calculator math unchanged.

## 2026-12-14 — SEO and GEO copywriting optimization

- Unified `BRAND_DEFINITION` across the homepage, About page, `Organization` JSON-LD, and `/llms.txt` while preserving the 14-day launch freeze on all URLs, `<title>`, `<h1>`, canonical tags, and OG images.
- Replaced hardcoded rate copy and the `"Read / Calculate"` CTA on `/` with data-derived rates from `src/data/ebay-fees-us.ts` and descriptive internal anchor text (`"Open eBay Fee Calculator"`).
- Upgraded `/ebay-fee-calculator/` with an answer-first hero formula summary, dual `$100` baseline vs. `$100 + $10 shipping + $8 sales tax` worked examples, 6 search-intent FAQs synced 1:1 with `FAQPage` JSON-LD, `HowTo` JSON-LD, and eBay Store category rate highlights in `FeeTable.astro`.
- Expanded `/about/` methodology details (integer-cent calculation order, tiered vs. whole-amount rules, and sneaker `$150+` waiver), added `Home` as position 1 in `BreadcrumbList` JSON-LD, and fixed the hosting description in `/privacy/` from Cloudflare Pages to Cloudflare Workers static assets.
- Enriched `/llms.txt` with the 4-step integer-cent calculation sequence, all 11 individual-seller rates, all 17 eBay Store rates, and 3 verified worked examples derived directly from `calculateEbayFees()`.
- Fixed Windows CRLF trailing-newline validation in `scripts/indexnow.mjs`, deployed Worker version `d98413d8-5274-4cd8-bc1c-8ab7665edf94` to `https://payoutsnap.com` (live `verify-seo.mjs` 53/53), and submitted all 5 URLs via IndexNow (HTTP 200).
- No calculation logic, fee numbers, URLs, `<title>`, `<h1>`, or analytics script parameters changed.

## 2026-12-07 — Workers static-assets deployment setup

- Added `wrangler.jsonc` for Cloudflare Workers static assets with
  `force-trailing-slash`, `404-page`, and `compatibility_date: "2026-12-07"`.
  No `main`, no asset binding, no `@astrojs/cloudflare` adapter, and no Pages project.
- Added explicit one-hop **301** rules in `public/_redirects` for the four non-slash public
  paths; Workers' built-in trailing-slash redirect is a 307.
- Changed `npm run preview` to `npm run build && wrangler dev` and added
  `npm run deploy` as `npm run build && wrangler deploy`; Wrangler 4.171 is now a
  devDependency.
- Local Wrangler checks passed: all six pages, the custom 404 page, one-hop 301s,
  robots/sitemap, and no `/cdn-cgi/` listing.
- Deployed the Worker `payoutsnap` with `wrangler deploy`; current version
  `d5d84c95-10bc-46d5-b58c-dd2795a225c6`. Attached and verified **https://payoutsnap.com**
  (HTTP 200, live `verify-seo.mjs` 53/53). The workers.dev URL remains available but is
  not reachable from this local network. `www.payoutsnap.com` is attached and redirects
  to the bare domain.
- Added `workers_dev: true` for smoke tests and a persistent custom-domain route in
  `wrangler.jsonc`.
- Added `wrangler.www.jsonc` and `workers/www-redirect.js`: a dedicated
  `payoutsnap-www` Worker, bound to `www.payoutsnap.com`, returns a one-hop path/query
  preserving **301** to `https://payoutsnap.com`. This is used because the deployment
  credential cannot write zone Redirect Rules; the existing apex Worker remains a static
  assets Worker with no application script.
- Node 22.12+ is required by current Wrangler. The requested `NODE_VERSION=20` cannot run
  Wrangler 4.171 while honoring `compatibility_date: 2026-12-07`; use `NODE_VERSION=22`.
- Detached the two pending custom domains from the earlier unused Pages project so they do
  not block the Workers domain. The Pages project itself is left for explicit cleanup.
- No calculation logic, rate data, or page templates changed.
- Updated `DEPLOY.md` and `DEPLOY-CHECKLIST.md` with the Workers console steps and manual
  GSC/Bing/pvuv/email checks.

## 2026-12-07 — post-launch rate and metadata corrections

- Added **Women's bags & handbags** as an 11th non-Store category: 15% when the
  total sale is $2,000 or less, 9% on the whole amount above $2,000, standard per-order
  fee. The Store rate remains the separately verified 13% / 7% whole-amount rule.
- Confirmed Coins & Paper Money from the eBay Help Center: it remains a separate
  individual-seller category at 13.25% up to $7,500 and 2.35% above, so the
  "most categories" fallback sentence was **not** added to About. Its `sourceUrl` now
  points to the Help Center row that publishes it.
- Added the rate-table source labels for both official eBay pages and the Women's Bags
  whole-amount Notes wording.
- Added three Women's Bags unit tests; the suite is now 46 tests.
- Set the inner `og:title` / `twitter:title` to
  `eBay Fee Calculator 2026 — Exact Fees & Your Real Payout`; the page `<title>` is
  `eBay Fee Calculator 2026 — Fees & Real Payout | PayoutSnap` (58 characters).
- Changed the homepage title to
  `PayoutSnap — Fee Calculators for eBay Sellers & More`; the homepage Organization and
  WebApplication descriptions now both use the hub description.
- Changed the Privacy `<title>` and description to cover the whole fee-calculator site;
  replaced the unverified hostname configuration claim with “This site uses one pvuv.ai
  configuration for both payoutsnap.com and www.payoutsnap.com”.
- Added `Disallow: /cdn-cgi/` to robots.txt and a build-date `<lastmod>` to every sitemap
  URL.
- Added the pvuv.ai domain-list verification TODO to DEPLOY.md.
- No calculation logic, existing category numbers, legal sections, or OG images changed.

## 2026-12-07 — Cloudflare Pages deployment

- Created the `payoutsnap` Cloudflare Pages project and uploaded the production
  `dist` build directly.
- Live URLs: https://payoutsnap.pages.dev and
  https://589072d5.payoutsnap.pages.dev. Live `verify-seo.mjs`: 53/53.
- Attached `payoutsnap.com` and `www.payoutsnap.com` as custom domains; both remain
  pending until proxied CNAME records point to `payoutsnap.pages.dev`. `www` → apex 301
  and Always Use HTTPS still need to be configured after validation.
- The Pages project is a direct upload, not a GitHub Git integration; future GitHub
  pushes will not deploy automatically until connected.
- No application code, rate data, or copy changed for the deployment.

## 2026-12-07 — rate table, six FAQs, title, and verifier rules

- Added the complete individual-seller rate table to `/ebay-fee-calculator/#rate-table`:
  10 categories including the 7 special categories, per-order fees, calculation notes,
  the 2026-12-07 check date, and an official eBay source link. All values come from
  `src/data/ebay-fees-us.ts`.
- Added the `heavy_equipment` rate record from eBay Seller Center (3% up to $15,000,
  0.5% above) and included it in the table and tests. The brief listed 3% only; the table
  shows the official two-tier rule. No calculation formula or order changed.
- Added two calculated FAQs on the inner page (total: 6), covering fees on shipping and
  sales tax and a Store break-even example. Visible FAQ text and FAQPage JSON-LD match.
- Changed the inner page `<title>` to
  `eBay Fee Calculator 2026 — Exact Fees & Your Real Payout | PayoutSnap`; the H1, URL,
  canonical, and OG image are unchanged, and the OG/Twitter title is preserved separately.
- Replaced the outdated “full rate tables on the homepage” links with `#rate-table` and
  “PayoutSnap fee calculator hub” links.
- Added `seo-verify.config.json` and updated the global verifier: homepage rules
  (Organization + WebApplication/SoftwareApplication, no FAQPage, no rate table, H1 without
  the core phrase), inner-page rules (WebApplication + FAQPage, ≥ 6 visible FAQs matching
  JSON-LD, rate table id/date/source, core phrase in H1), internal-link target checks, and
  the “on the homepage” anchor-text check.
- Local production preview: 53/53 verifier checks pass; 73 internal links checked with
  0 broken. Visual/functional checks pass at 1440 px and 375 px.
- Added `DEPLOY-CHECKLIST.md` for the remaining Cloudflare, domain, GSC/Bing, pvuv.ai,
  and external email-delivery steps.
- Privacy copy, Terms, `sameAs`, and the calculation formula/order were not changed.

## 2026-12-07 — pre-launch hub correction

- Changed `/` to a fee-calculator hub with the requested title/H1, eBay entry card, and
  plain-text “more platforms coming soon” line.
- Removed the calculator, full rate table, FAQ, FAQPage, and HowTo from the homepage.
- Added homepage Organization + WebApplication JSON-LD with no `sameAs`; no verified
  external profiles exist.
- Confirmed `feedback@payoutsnap.com` is configured and retained.
- Kept `/terms/` indexable and in the sitemap/footer.
- No calculation logic, rate data, or privacy copy changed.

## 2026-12-07 — pre-launch deployment

- Added the focused `/ebay-fee-calculator/` page with its own OG image.
- Added `@astrojs/sitemap` and `scripts/finalize-sitemap.mjs`; `dist/sitemap.xml` now
  contains only the five public URLs, all with trailing slashes.
- Added `DEPLOY.md` covering Cloudflare Pages, domain redirects, Search Console/Bing,
  pvuv.ai hostnames, and the 14-day launch freeze.
- Added the pvuv.ai hostname list to the Privacy page.
- No calculation logic or fee-rate values changed.

## 2026-12-07

- Added pvuv.ai visit analytics to `src/layouts/Base.astro`: `is:inline`, production
  only, with the approved site/API parameters. No SPA or ad-blocking attributes.
- Updated the Privacy Policy to disclose pvuv.ai, including what the tool collects,
  IP/network hashing and approximate location, cookie/localStorage terms, retention
  limits, and visitor choices.
- Replaced the privacy OG image with “Analytics: pvuv.ai · no ad trackers.”
- Updated README and project CLAUDE.md; the privacy disclosure blocker is resolved.
- No calculation logic, fee rates, or non-privacy page copy changed.
