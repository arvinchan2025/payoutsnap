# PayoutSnap deployment checklist

For a shorter tick-box version that also covers the external
`feedback@payoutsnap.com` delivery test, use `DEPLOY-CHECKLIST.md`.

## 1. Cloudflare Pages

- Project type: **Pages**, static output. Do not add an SSR adapter or a Workers runtime.
- Build command: `npm run build`
- Output directory: `dist`
- Node version: set `NODE_VERSION=20` in the Pages project environment.
- Production branch: `main` (or the repository's production branch) — pushes to this
  branch publish to production.
- No `functions/` directory, no Pages Functions, no D1 binding, no database, and no
  runtime environment secrets are required.
- `npm run build` runs the Vitest suite first, then `astro build`, then
  `scripts/finalize-sitemap.mjs`. The finalizer converts the `@astrojs/sitemap` chunk into
  the single required `/sitemap.xml` and removes the index/chunk files.

## 2. Domain and HTTPS

- Primary hostname: `payoutsnap.com` (bare domain).
- Add `www.payoutsnap.com` as an additional hostname and configure a permanent **301**
  redirect from `www.payoutsnap.com` to `https://payoutsnap.com`.
- Enable **Always Use HTTPS** in Cloudflare.
- Keep the canonical host set to `https://payoutsnap.com`; do not serve the site as the
  canonical host on `www`.

## 3. Manual submissions after the first deploy

1. In Google Search Console, create/verify the **Domain property**
   `sc-domain:payoutsnap.com`.
2. Submit `https://payoutsnap.com/sitemap.xml`.
3. Use **URL Inspection → Request indexing** for
   `https://payoutsnap.com/ebay-fee-calculator/`.
4. Add and verify the site in **Bing Webmaster Tools**, then submit the same sitemap.

## 4. pvuv.ai domain configuration

The Privacy page lists the two pvuv.ai hostnames:

- `payoutsnap.com`
- `www.payoutsnap.com`

In the pvuv.ai dashboard, the site's allowed-domain list must contain **both** hostnames
as well. The `www` host must still 301 to the bare domain; the pvuv entry is only for
the transition/redirect hostname.

- [ ] TODO: In the pvuv.ai dashboard, verify that both `payoutsnap.com` and
      `www.payoutsnap.com` are in the allowed-domain list; do not treat the Privacy
      page's description of the configuration as proof that both domains are active.

## 5. Launch freeze

For the first **14 days after launch**, do not change:

- page titles
- H1 headings
- URL structure

Use that window to observe indexing, pvuv.ai bot share, and Search Console/Bing
coverage. Fix factual errors only through a controlled, single-variable change.

## Page manifest (dist)

Six HTML pages:

- `/` — hub / `fee calculators for online sellers`
- `/ebay-fee-calculator/` — core `eBay fee calculator` page
- `/about/`
- `/privacy/`
- `/terms/` — existing legal page retained for Terms coverage
- `/404.html` — custom not-found page, `noindex`, excluded from the sitemap

Protocol/static files:

- `/robots.txt` — includes `Sitemap: https://payoutsnap.com/sitemap.xml`
- `/sitemap.xml` — five public URLs, all with trailing slashes; excludes `/404.html`

Do **not** generate `/paypal-fee-calculator/`, `/etsy-fee-calculator/`,
`/grailed-fee-calculator/`, or `/price/` pages in this release. Their rates have not been
reconciled against official sources.

## Sitemap verification

After build, confirm:

```bash
grep -o '<loc>[^<]*</loc>' dist/sitemap.xml
```

Every URL must use `https://payoutsnap.com/` and end with `/`. The files
`sitemap-index.xml` and `sitemap-0.xml` must not remain in `dist`.
