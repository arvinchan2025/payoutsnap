# PayoutSnap deployment checklist

Mark each item only after it is done in the Cloudflare / Google / Bing / pvuv.ai consoles.

## Completed in this session

- [x] Cloudflare Pages project `payoutsnap` created (direct upload, not a Worker).
- [x] Production branch `main`; `npm run build` passed with 6 HTML pages and a single
      `sitemap.xml`; 46 tests passed.
- [x] Production deployment uploaded:
      https://payoutsnap.pages.dev (alias) and
      https://589072d5.payoutsnap.pages.dev.
- [x] Live `verify-seo.mjs`: 53/53; `_headers` security headers present.
- [x] GitHub repository pushed: https://github.com/arvinchan2025/payoutsnap.

## Manual console work

- [ ] Cloudflare Pages project → **Connect Git** (the initial deploy was a direct upload;
      GitHub pushes will not deploy automatically until this is connected).
- [ ] Build command: `npm run build`
- [ ] Output directory: `dist`
- [ ] Environment variable `NODE_VERSION=20`
- [ ] **Bare domain `payoutsnap.com` is the primary hostname.**
- [ ] Add **proxied CNAME** records for the apex and `www`:
      - `payoutsnap.com` → `payoutsnap.pages.dev`
      - `www.payoutsnap.com` → `payoutsnap.pages.dev`
      Cloudflare currently reports `CNAME record not set` for both attached custom
      domains; certificate validation is pending.
- [ ] `www.payoutsnap.com` has a permanent **301** redirect to
      `https://payoutsnap.com/` (Cloudflare Redirect Rule or equivalent).
- [ ] **Always Use HTTPS** is enabled in Cloudflare.
- [ ] Cloudflare SSL/TLS mode is valid for the Pages custom domain after the CNAMEs
      validate.
- [ ] In Google Search Console, create/verify the **Domain property**
      `sc-domain:payoutsnap.com`.
- [ ] Submit `https://payoutsnap.com/sitemap.xml` in GSC.
- [ ] Use URL Inspection → **Request indexing** for
      `https://payoutsnap.com/ebay-fee-calculator/`.
- [ ] Add and verify the site in **Bing Webmaster Tools**, then submit the same sitemap.
- [ ] In the **pvuv.ai dashboard**, the site's allowed-domain list contains both
      `payoutsnap.com` and `www.payoutsnap.com`.
- [ ] Send a test message from an external mailbox to `feedback@payoutsnap.com`;
      confirm it is received/forwarded. This is an **external delivery test**, not a
      code check.

## Production checks after DNS is live

- [ ] `https://payoutsnap.com/` returns 200 and the hub page renders.
- [ ] `https://payoutsnap.com/ebay-fee-calculator/` returns 200; rate table and 6 FAQs
      render.
- [ ] `https://payoutsnap.com/about/`, `/privacy/`, `/terms/` return 200.
- [ ] `https://payoutsnap.com/robots.txt` is `text/plain` and contains
      `Sitemap: https://payoutsnap.com/sitemap.xml`.
- [ ] `https://payoutsnap.com/sitemap.xml` is XML and contains exactly five trailing-slash
      URLs (home, eBay calculator, about, privacy, terms).
- [ ] `/ebay-fee-calculator/` is the page listed for `eBay Fee Calculator` in the
      sitemap; `/` remains the fee-calculator hub.
- [ ] pvuv.ai script loads once on all six HTML pages and is not rewritten to `/_astro/`.
- [ ] pvuv.ai does **not** load on `npm run dev` (local development).
- [ ] No console errors; 375 px and desktop have no horizontal overflow.
- [ ] Run the project verifier against production:

```bash
node ~/.claude/scripts/verify-seo.mjs https://payoutsnap.com \
  https://payoutsnap.com/ebay-fee-calculator/ \
  https://payoutsnap.com/about/ https://payoutsnap.com/privacy/ \
  https://payoutsnap.com/terms/ \
  --core https://payoutsnap.com/ebay-fee-calculator/ --source .
```

- [ ] Verifier reports PASS; homepage has Organization + WebApplication/SoftwareApplication,
      no FAQPage, no rate table, and an H1 without `eBay Fee Calculator`.
- [ ] Verifier reports 0 broken internal links and 0 `on the homepage` anchor violations.
- [ ] GSC/Bing have no immediate fatal coverage errors.

## First 14 days

- [ ] Do not change page titles, H1s, or URL structure for 14 days after launch.
- [ ] Watch indexing, pvuv.ai bot share, Search Console coverage, and Bing coverage.
- [ ] Fix only factual errors, one variable at a time.
