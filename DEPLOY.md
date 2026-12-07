# PayoutSnap deployment — Cloudflare Workers static assets

This project deploys the Astro `dist/` output as **Workers static assets**. It does
not create or use a Pages project. There is no Worker script, no `main` entry, no
`assets.binding`, no adapter, and no Pages Functions.

**Current state (2026-12-07):** the Worker `payoutsnap` was deployed with
`wrangler deploy` (version `d5d84c95-10bc-46d5-b58c-dd2795a225c6`). The custom domain
**https://payoutsnap.com** is attached and returns HTTP 200; the live verifier passes
53/53. **https://www.payoutsnap.com** is attached to the small `payoutsnap-www` redirect
Worker and returns a 301 to the bare domain. This local network cannot resolve the
workers.dev hostname, so the custom domain is the verification target.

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
- [ ] **7.** Publish the verified build to **Production** (a CLI production deployment
      already exists; complete the Git-integrated flow when the repository is connected).
- [x] **8.** `payoutsnap.com` is attached to Worker `payoutsnap`; the custom domain
      returns HTTP 200 and the live verifier passes 53/53.
- [x] **9.** `www.payoutsnap.com` is attached to the dedicated `payoutsnap-www` Worker,
      which returns a **301** to `https://payoutsnap.com` and preserves the path/query.
      This Worker is used because the current deployment credential cannot edit zone
      Redirect Rules. A zone Redirect Rule with
      `http.host eq "www.payoutsnap.com"` and a path-preserving dynamic destination
      remains an equivalent manual alternative if desired. If adding a Redirect Rule
      later, disable the `payoutsnap-www` route to avoid duplicate redirect layers.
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
