/**
 * A dedicated host-redirect Worker for www.payoutsnap.com.
 *
 * The zone-level Ruleset API is not available to the deployment credentials,
 * so this small Worker performs the same one-hop permanent redirect without
 * adding a script or a custom-domain binding to the static-assets Worker.
 */
const trailingSlashPaths = new Set([
  '/ebay-fee-calculator',
  '/about',
  '/privacy',
  '/terms',
]);

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const pathname = trailingSlashPaths.has(url.pathname)
      ? `${url.pathname}/`
      : url.pathname;

    return Response.redirect(
      `https://payoutsnap.com${pathname}${url.search}`,
      301,
    );
  },
};
