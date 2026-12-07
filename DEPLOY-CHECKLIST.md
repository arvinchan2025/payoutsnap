# PayoutSnap Workers deployment checklist

The canonical procedure is in `DEPLOY.md`. Every Cloudflare/GSC/Bing/pvuv.ai action
below is **manual**.

## Local verification (agent-completed)

- [x] `wrangler.jsonc` uses Workers static assets; no `main`, no binding, no Pages.
- [x] Node 22.12+ runtime used for Wrangler 4.171. (`NODE_VERSION=20` cannot run current
      Wrangler and cannot support `compatibility_date: 2026-12-07`.)
- [x] `npm run build` passes: 46 tests, 6 HTML pages, 5-URL sitemap with build-date
      `lastmod`.
- [x] `wrangler dev` on `127.0.0.1:8787` passes the seven route/content checks, including
      the one-hop 301 for `/ebay-fee-calculator` and the custom 404 page.
- [x] `astro check`: 0 errors.
- [x] `verify-seo.mjs`: 53/53 against the local Wrangler preview.
- [x] Lighthouse inner page: Performance/Accessibility/Best Practices/SEO all 100.
- [x] Worker deployed with `wrangler deploy`; current version
      `d5d84c95-10bc-46d5-b58c-dd2795a225c6`; `payoutsnap.com` custom domain attached.
- [x] `payoutsnap-www` redirect Worker deployed; `www.payoutsnap.com` 301s to the bare
      domain (current redirect-worker version `683773e6-dd21-4f50-852c-f5698f8232bd`).
- [x] Live `verify-seo.mjs` on `https://payoutsnap.com`: 53/53.
- [ ] External smoke checks from a different network remain.

## Cloudflare console (manual)

- [ ] Workers & Pages → Create → Workers → Connect to Git → repository
      `arvinchan2025/payoutsnap`.
- [ ] Build command: `npm run build`.
- [ ] Deploy command: `npx wrangler deploy`.
- [ ] Root directory: `/`.
- [ ] Environment variable: `NODE_VERSION=22` (required by Wrangler 4.171; see
      `DEPLOY.md`).
- [ ] Preview deployment created; run all seven checks against the preview URL.
- [ ] Production deployment published only after the preview passes.
- [x] `payoutsnap.com` custom domain attached to Worker `payoutsnap`; HTTP 200 and live
      verifier 53/53.
- [x] `www.payoutsnap.com` attached to the `payoutsnap-www` redirect Worker; returns a
      301 to `https://payoutsnap.com` and preserves path/query.
- [ ] SSL/TLS → Edge Certificates → Always Use HTTPS enabled.
- [ ] No extra rewrite rule stacks a second redirect.

## Cleanup (manual / confirmation required)

- [ ] An earlier workspace attempt created a Pages project named `payoutsnap`. Its pending
      custom domains have been detached. The project is not used by Workers. Delete it
      only after confirming that its `pages.dev` deployment is no longer needed.
- [ ] Do not create another Pages project.

## First production hour (manual)

- [ ] pvuv.ai dashboard: allowed domains include both `payoutsnap.com` and
      `www.payoutsnap.com`.
- [ ] GSC Domain property `sc-domain:payoutsnap.com` verified; sitemap submitted; `/` and
      `/ebay-fee-calculator/` requested for indexing.
- [ ] Bing Webmaster Tools: site verified and sitemap submitted.
- [ ] External mailbox sends a message to `feedback@payoutsnap.com` and receives it.
- [ ] `curl -I https://payoutsnap.com/ebay-fee-calculator` is a one-hop 301 to the
      trailing-slash URL.
- [x] `curl -I https://www.payoutsnap.com/ebay-fee-calculator/` is a one-hop 301 to the
      bare-domain URL.
- [ ] `/cdn-cgi/` exposes no directory listing.
