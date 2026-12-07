/**
 * Phase 2 extension point only. There is intentionally no implementation
 * in Phase 1.
 *
 * Future "user reports a fee error" flow, when it is actually approved and
 * built:
 * - Cloudflare Pages Functions handle the submission endpoint.
 * - Cloudflare D1 stores reports in a table named `reports`.
 * - Server-side validation, rate limiting, a replay/idempotency mechanism,
 *   and CSRF protection are required before accepting public submissions.
 *
 * Phase 1 has no backend, no Pages Functions, no Workers, and no D1 binding.
 * Do not import this file from the calculator or any public page.
 */
