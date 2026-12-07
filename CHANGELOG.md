# Changelog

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
