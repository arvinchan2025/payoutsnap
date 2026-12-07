# PayoutSnap deployment — Cloudflare Workers static assets

This project deploys the Astro `dist/` output as **Workers static assets**. It does
not create or use a Pages project. There is no Worker script, no `main` entry, no
`assets.binding`, no adapter, and no Pages Functions.

**Current state (2026-12-07):** the Worker `payoutsnap` was deployed with
`wrangler deploy` (version `520fe72d-52fc-4403-9ec4-a8c94c407c1f`) at
`https://payoutsnap.arvinchan2023.workers.dev`. This local network cannot resolve/reach
the workers.dev hostname, so external checks are pending. The custom domain is not
attached yet; the console steps below remain manual.

An attempted `wrangler deploy --domains payoutsnap.com` was rejected with Cloudflare code
`100117`: the hostname already has externally managed A/CNAME records. Remove or replace
those records in DNS before attaching the Worker custom domain. The OAuth session used
for deployment has Workers write but not DNS write, so this cleanup must be done in the
Cloudflare dashboard or with a DNS-capable API token.

## Runtime prerequisite

**Use Node.js 22.12 or newer.** The current Wrangler (`4.171.0`) requires
Node.js >= 22.12; Node 20 cannot run its CLI. This is the one place where the original
instruction to set `NODE_VERSION=20` cannot be followed with current Wrangler and
`compatibility_date: "2026-12-07"`:

- Wrangler 4.86 is the last Node-20-compatible release, but its local Workers runtime
  stops at compatibility date `2026-05-03`, so it cannot honor the required date.
- Pinning Wrangler 4.86 and lowering the compatibility date would violate the requested
  deployment configuration.

Set **`NODE_VERSION=22`** (or `22.12`) in the Cloudflare build environment.

## Local verification

```bash
npm install
npm run build
npx wrangler dev
```

`npm run preview` is the same as `npm run build && wrangler dev`. The local server listens
on `http://127.0.0.1:8787` by default. `public/_redirects` supplies permanent 301s for
the four non-slash public paths; Workers' built-in slash normalization uses a temporary
redirect, so the explicit rules are required for the requested 301 behavior.

Local checks (all must pass before touching the Cloudflare console):

- `/` — 200, hub, no rate table, no visible FAQ
- `/ebay-fee-calculator/` — 200, rate table, 6 FAQs, calculator controls
- `/ebay-fee-calculator` — 301 to `/ebay-fee-calculator/` (one hop, no loop)
- `/about/`, `/privacy/`, `/terms/` — 200
- `/this-page-does-not-exist/` — 404 with this project's own 404 page
- `/robots.txt`, `/sitemap.xml` — 200 with the build output
- `/cdn-cgi/` — no directory listing

## Manual Cloudflare console work

All steps below are **manual** and must be done in the Cloudflare dashboard. Do not create
another Pages project.

- [ ] **1.** Workers & Pages → Create → **Workers** → Connect to Git. Select
      `arvinchan2025/payoutsnap`.
- [ ] **2.** Build command: `npm run build`
- [ ] **3.** Deploy command: `npx wrangler deploy`
- [ ] **4.** Root directory: `/` (default).
- [ ] **5.** Environment variable: `NODE_VERSION=22` (see the prerequisite above).
- [ ] **6.** Wait for the **Preview** deployment. Run the seven local checks against the
      preview URL. If any check fails, stop and fix it; do not publish.
- [ ] **7.** Publish the verified build to **Production**.
- [ ] **8.** Settings → Domains & Routes → add `payoutsnap.com`.
- [ ] **9.** Add a `www.payoutsnap.com` → `https://payoutsnap.com` **301** Redirect Rule:
      - Match: `http.host eq "www.payoutsnap.com"`
      - Dynamic destination:
        `concat("https://payoutsnap.com", http.request.uri.path)`
      - Status: `301`; preserve query string.
- [ ] **10.** SSL/TLS → Edge Certificates → enable **Always Use HTTPS**.
- [ ] **11.** Turn off incidental rewrite rules that would stack with the trailing-slash
      handling. Keep **Automatic HTTPS Rewrites** only if it does not create a second
      redirect hop.

### Existing Pages project cleanup

A previous attempt in this workspace created a Pages project named `payoutsnap`; its two
pending custom-domain attachments have been detached so they do not block the Workers
custom domain. The Pages project itself is not used by this Workers deployment. Do not
create another Pages project. Delete the old project only after confirming that decision
and that its `pages.dev` deployment is no longer needed; deletion is irreversible.

## After the first production deployment (manual, within one hour)

- [ ] In the pvuv.ai dashboard, confirm the allowed-domain list contains **both**
      `payoutsnap.com` and `www.payoutsnap.com`.
- [ ] Google Search Console: create/verify the Domain property
      `sc-domain:payoutsnap.com`, submit `https://payoutsnap.com/sitemap.xml`, and request
      indexing for `/` and `/ebay-fee-calculator/`.
- [ ] Bing Webmaster Tools: add the site and submit the same sitemap.
- [ ] Send a message from an external mailbox to `feedback@payoutsnap.com` and confirm
      delivery.
- [ ] Check the permanent redirects are one hop, not chains:

```bash
curl -I https://payoutsnap.com/ebay-fee-calculator
# Expect: 301 with Location: /ebay-fee-calculator/ or the absolute equivalent

curl -I https://www.payoutsnap.com/ebay-fee-calculator/
# Expect: 301 directly to https://payoutsnap.com/ebay-fee-calculator/
```

- [ ] Confirm `/cdn-cgi/` does not expose a directory listing in production.

## Workers configuration summary

`wrangler.jsonc` contains the required static-assets fields:

- `assets.directory`: `./dist`
- `assets.html_handling`: `force-trailing-slash`
- `assets.not_found_handling`: `404-page`
- `compatibility_date`: `2026-12-07`
- `workers_dev: true`: keeps the smoke-test URL available while the custom domain is
  configured

There is no `main` key and no `assets.binding`. `@astrojs/cloudflare` is not installed;
Astro still builds static output.

The only production traffic/analytics exception remains pvuv.ai, injected by the existing
production-only inline script. Calculations and sale inputs never leave the browser.
