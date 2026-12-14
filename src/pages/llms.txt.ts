import type { APIRoute } from 'astro';

import {
  EBAY_FEE_SOURCES,
  INSERTION_FEE,
  NON_STORE_CATEGORY_KEYS,
  NON_STORE_RATES,
  RATES_EFFECTIVE_DATE,
  STANDARD_PER_ORDER_FEE,
  STORE_CATEGORY_KEYS,
  STORE_RATES,
  type EbayFeeRate,
} from '../data/ebay-fees-us';
import {
  BRAND_DEFINITION,
  PATHS,
  RATES_CHECKED_LABEL,
  absoluteUrl,
} from '../data/site';
import { calculateEbayFees, formatCents } from '../lib/calc-ebay';
import {
  describeFeeRule,
  describePerOrderFee,
  formatRateThreshold,
} from '../lib/describe-rate';

export const prerender = true;

const nonStoreCount = NON_STORE_CATEGORY_KEYS.length;
const storeCount = STORE_CATEGORY_KEYS.length;
const standardRule = describeFeeRule(
  NON_STORE_RATES.most_categories.rule,
);
const sneakerRule = NON_STORE_RATES.sneakers_over_150.rule;
const sneakerThreshold =
  sneakerRule.kind === 'sneakers'
    ? formatRateThreshold(sneakerRule.thresholdCents)
    : '$150';
const perOrderLow = formatCents(STANDARD_PER_ORDER_FEE.lowCents);
const perOrderHigh = formatCents(STANDARD_PER_ORDER_FEE.highCents);
const perOrderThreshold = formatCents(
  STANDARD_PER_ORDER_FEE.atOrBelowCents,
);
const extraInsertionFee = formatCents(INSERTION_FEE.perExtraListingCents);

const nonStoreLines = NON_STORE_CATEGORY_KEYS.map((key) => {
  const rate = NON_STORE_RATES[key];
  return `- ${rate.label}: ${describeFeeRule(rate.rule)} (per-order fee: ${describePerOrderFee(rate)})`;
});

const storeLines = STORE_CATEGORY_KEYS.map((key) => STORE_RATES[key])
  .filter((rate): rate is EbayFeeRate => Boolean(rate))
  .map(
    (rate) =>
      `- ${rate.label}: ${describeFeeRule(rate.rule)} (per-order fee: ${describePerOrderFee(rate)})`,
  );

const baselineExample = calculateEbayFees({
  itemPriceCents: 10_000,
  category: 'most_categories',
  hasStore: false,
});

const taxShippingExample = calculateEbayFees({
  itemPriceCents: 10_000,
  shippingChargedCents: 1_000,
  salesTaxCents: 800,
  category: 'most_categories',
  hasStore: false,
});

const storePhoneNonStore = calculateEbayFees({
  itemPriceCents: 50_000,
  shippingChargedCents: 500,
  salesTaxCents: 3_535,
  category: 'most_categories',
  hasStore: false,
});
const storePhoneWithStore = calculateEbayFees({
  itemPriceCents: 50_000,
  shippingChargedCents: 500,
  salesTaxCents: 3_535,
  category: 'cameras_phones_consumer_electronics',
  hasStore: true,
});
const storePhoneSaving = formatCents(
  storePhoneNonStore.feeTotalCents - storePhoneWithStore.feeTotalCents,
);

const pages = [
  {
    path: PATHS.home,
    label: 'PayoutSnap Fee Calculators',
    description:
      'Hub of free fee calculators for online sellers; start with the 2026 U.S. eBay fee calculator for payout, sales tax handling, and net profit.',
  },
  {
    path: PATHS.ebayFeeCalculator,
    label: 'eBay Fee Calculator (2026)',
    description:
      `Interactive U.S. eBay fee and profit calculator covering ${nonStoreCount} individual-seller and ${storeCount} Store categories, shipping and sales tax handling, promoted listings, worked examples, full rate table, and FAQs.`,
  },
  {
    path: PATHS.about,
    label: 'About PayoutSnap',
    description:
      'Independent rate verification methodology, integer-cent calculation sequence, tiered vs. whole-amount rules, official eBay sources, and calculator limits.',
  },
  {
    path: PATHS.privacy,
    label: 'Privacy Policy',
    description:
      'Browser-only calculator processing, Cloudflare Workers static-assets logs, pvuv.ai visit analytics, cookies, retention, and feedback email handling.',
  },
  {
    path: PATHS.terms,
    label: 'Terms of Service',
    description:
      'Estimate accuracy limits, acceptable use, disclaimers, and intellectual property terms.',
  },
];

export const GET: APIRoute = () => {
  const body = `# PayoutSnap

> ${BRAND_DEFINITION}

PayoutSnap is a free, no-login web tool built for online sellers, starting with U.S. eBay sales. It computes the final value fee on the buyer's full sale total (item price + shipping charged + collected sales tax), adds the per-order fee and any Promoted Listings ad fee, removes remitted sales tax before displaying bank payout, and subtracts seller costs to show net profit.

## Core mechanism and formula

- Calculation sequence (integer cents):
  1. Total amount of the sale = Item price + Shipping charged to buyer + Sales tax collected
  2. Total eBay fees = Category final value fee (on total sale) + Per-order fee + Promoted Listings fee (ad % × total sale)
  3. eBay bank payout = Total amount of the sale − Total eBay fees − Sales tax collected
  4. Net profit = eBay bank payout − Item cost − Actual shipping label cost − Other listing fees
- Coverage: ${nonStoreCount} individual-seller categories and ${storeCount} eBay Store categories, each with an effective check date and official eBay source URL.
- Standard individual-seller rate (Most categories): ${standardRule}.
- Per-order fee: ${perOrderLow} when the total sale is ${perOrderThreshold} or less; ${perOrderHigh} above ${perOrderThreshold}. Waived completely on qualifying sneakers at ${sneakerThreshold}+.
- Tiered vs. whole-amount rules: Progressive tiered categories charge each slice of the sale at its tier rate; whole-amount categories (Bullion, Jewelry & watches, Women's bags & handbags) apply the threshold rate to the entire sale amount. Store categories without a dedicated Store rate (such as Bullion) fall back to the non-Store rate with a visible warning.
- Insertion quota note: First ${INSERTION_FEE.freeListingsPerMonth} eBay listings per month have no insertion fee; extra listings cost ${extraInsertionFee} each and can be entered under Other listing fees.
- Privacy: All calculations execute locally in the visitor's browser. Zero sale data is uploaded or stored on a server.

## 2026 U.S. eBay individual-seller category rates

${nonStoreLines.join('\n')}

## 2026 U.S. eBay Store category rates

${storeLines.join('\n')}

## Worked examples (verified in integer cents)

- $100 item, most categories, $0 shipping, $0 sales tax, non-Store: Final value fee ${baselineExample.formatted.fvf} + per-order fee ${baselineExample.formatted.perOrderFee} = ${baselineExample.formatted.feeTotal} total fees; eBay payout = ${baselineExample.formatted.payout}.
- $100 item + $10 buyer-paid shipping + $8 sales tax (${taxShippingExample.formatted.total} total), most categories, non-Store: Final value fee ${taxShippingExample.formatted.fvf} + per-order fee ${taxShippingExample.formatted.perOrderFee} = ${taxShippingExample.formatted.feeTotal} total fees; ${taxShippingExample.formatted.salesTax} sales tax remitted; eBay payout = ${taxShippingExample.formatted.payout} before seller costs.
- $500 cell phone + $5 shipping + $35.35 sales tax (${storePhoneWithStore.formatted.total} total): Non-Store fee is ${storePhoneNonStore.formatted.feeTotal} vs. eBay Store (Cameras, phones & consumer electronics) fee of ${storePhoneWithStore.formatted.feeTotal}—a ${storePhoneSaving} single-sale saving.

## Pages

${pages
  .map(
    (page) =>
      `- [${page.label}](${absoluteUrl(page.path)}): ${page.description}`,
  )
  .join('\n')}

## Not indexed

- The 404 error page (/404.html) is marked noindex and excluded from sitemap.xml.
- No account, login, dashboard, checkout, or user-specific private pages exist.

## Rate data and official sources

- Rates checked: ${RATES_EFFECTIVE_DATE} (${RATES_CHECKED_LABEL})
- eBay Seller Center: ${EBAY_FEE_SOURCES.sellerCenter}
- eBay Help Center: ${EBAY_FEE_SOURCES.helpCenter}

PayoutSnap is independent and is not affiliated with, endorsed by, or sponsored by eBay Inc. Rates can change; eBay's invoice is the final authority.
`;

  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
};
