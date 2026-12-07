import type { APIRoute } from 'astro';

import {
  EBAY_FEE_SOURCES,
  NON_STORE_RATES,
  RATES_EFFECTIVE_DATE,
  STANDARD_PER_ORDER_FEE,
  STORE_RATES,
} from '../data/ebay-fees-us';
import {
  BRAND_DEFINITION,
  PATHS,
  RATES_CHECKED_LABEL,
  absoluteUrl,
} from '../data/site';
import {
  describeFeeRule,
  formatRateThreshold,
} from '../lib/describe-rate';

export const prerender = true;

const nonStoreCount = Object.keys(NON_STORE_RATES).length;
const storeCount = Object.keys(STORE_RATES).length;
const standardRule = describeFeeRule(
  NON_STORE_RATES.most_categories.rule,
);
const sneakerRule = NON_STORE_RATES.sneakers_over_150.rule;
const sneakerThreshold =
  sneakerRule.kind === 'sneakers'
    ? formatRateThreshold(sneakerRule.thresholdCents)
    : '$150';
const perOrderLow = `$${(STANDARD_PER_ORDER_FEE.lowCents / 100).toFixed(2)}`;
const perOrderHigh = `$${(STANDARD_PER_ORDER_FEE.highCents / 100).toFixed(2)}`;
const perOrderThreshold = `$${(
  STANDARD_PER_ORDER_FEE.atOrBelowCents / 100
).toFixed(2)}`;

const pages = [
  {
    path: PATHS.home,
    label: 'PayoutSnap Fee Calculators',
    description:
      'Hub for online seller fee calculators; start with the eBay fee calculator for payout and sales-tax handling.',
  },
  {
    path: PATHS.ebayFeeCalculator,
    label: 'eBay Fee Calculator',
    description:
      'A focused calculator page for running a single U.S. eBay sale and seeing the fees, payout, and net profit.',
  },
  {
    path: PATHS.about,
    label: 'About PayoutSnap',
    description:
      'Independent rate methodology, data sources, update policy, and calculator limits.',
  },
  {
    path: PATHS.privacy,
    label: 'Privacy Policy',
    description:
      'What the calculator processes in the browser, hosting logs, cookies, and email handling.',
  },
  {
    path: PATHS.terms,
    label: 'Terms of Service',
    description:
      'Accuracy limits, acceptable use, disclaimers, and intellectual property terms.',
  },
];

export const GET: APIRoute = () => {
  const body = `# PayoutSnap

> ${BRAND_DEFINITION}

PayoutSnap is a free, no-login web tool for U.S. eBay sellers. It calculates the final value fee on the total amount of the sale (item price + shipping charged to the buyer + sales tax), adds the per-order fee and any promoted listings fee, subtracts the sales tax that was never seller revenue, and shows both the eBay payout and net profit after seller costs.

## Core mechanism

- Rates cover ${nonStoreCount} individual-seller categories and ${storeCount} eBay Store categories, with per-category effective dates.
- Most individual-seller categories use ${standardRule}.
- The per-order fee is ${perOrderLow} when the order total is ${perOrderThreshold} or less and ${perOrderHigh} when it is more. Sneakers at ${sneakerThreshold}+ have no per-order fee.
- Special categories use separate tiered or whole-amount rules, including jewelry, bullion, watches, sneakers, and trading cards.
- Sales tax is included in the final value fee base, then subtracted from the seller payout because eBay remits it.
- All calculations run in the visitor's browser. No account, upload, or server-side sale data.

## Pages

${pages
  .map(
    (page) =>
      `- [${page.label}](${absoluteUrl(page.path)}): ${page.description}`,
  )
  .join('\n')}

## Not indexed

- The 404 error page is marked noindex and excluded from the sitemap.
- No account, dashboard, checkout, or user-specific pages exist in this release.

## Rate data

- Rates checked: ${RATES_EFFECTIVE_DATE} (${RATES_CHECKED_LABEL})
- Seller Center: ${EBAY_FEE_SOURCES.sellerCenter}
- Help Center: ${EBAY_FEE_SOURCES.helpCenter}

PayoutSnap is independent and is not affiliated with, endorsed by, or sponsored by eBay Inc. Rates can change; eBay's invoice is the final authority.
`;

  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
};
