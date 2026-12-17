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

const lowTicketExample = calculateEbayFees({
  itemPriceCents: 800,
  shippingChargedCents: 150,
  salesTaxCents: 50,
  itemCostCents: 200,
  shippingCostCents: 125,
  category: 'most_categories',
  hasStore: false,
});

const standardSaleExample = calculateEbayFees({
  itemPriceCents: 5_000,
  shippingChargedCents: 800,
  salesTaxCents: 464,
  itemCostCents: 1_800,
  shippingCostCents: 650,
  category: 'most_categories',
  hasStore: false,
});

const sneakerExample = calculateEbayFees({
  itemPriceCents: 20_000,
  shippingChargedCents: 1_500,
  salesTaxCents: 1_720,
  itemCostCents: 11_000,
  shippingCostCents: 1_400,
  category: 'sneakers_over_150',
  hasStore: false,
});

const promotedStoreExample = calculateEbayFees({
  itemPriceCents: 15_000,
  shippingChargedCents: 1_000,
  salesTaxCents: 1_280,
  itemCostCents: 7_000,
  shippingCostCents: 850,
  category: 'cameras_phones_consumer_electronics',
  hasStore: true,
  promotedPct: 5,
});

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
    path: PATHS.ebaySalesTaxFees,
    label: 'Does eBay Charge Fees on Sales Tax?',
    description:
      'Explains how eBay includes collected sales tax in the final value fee base while excluding remitted tax from bank payout, with a 0% vs. 8% comparison and 3 FAQs.',
  },
  {
    path: PATHS.ebayPromotedListings,
    label: 'eBay Promoted Listings Fee Impact',
    description:
      'Static build-time comparison table of 0%, 2%, 5%, and 10% standard Promoted Listings ad rates showing total fees, bank payout, net profit, and effective fee percentage.',
  },
  {
    path: PATHS.ebayFeeRatesByCategory,
    label: '2026 U.S. eBay Fee Rates by Category',
    description:
      `Complete verified reference tables across all ${nonStoreCount} individual-seller and ${storeCount} eBay Store categories, explaining tiered vs. whole-amount thresholds and scope limits.`,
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

- Low-ticket ($8.00 item + $1.50 shipping + $0.50 sales tax; Most categories, non-Store; $2.00 item cost, $1.25 actual shipping): Buyer total ${lowTicketExample.formatted.total} | eBay fees ${lowTicketExample.formatted.feeTotal} (${lowTicketExample.formatted.fvf} FVF + ${lowTicketExample.formatted.perOrderFee} per-order) | Sales tax remitted ${lowTicketExample.formatted.salesTax} | Bank payout ${lowTicketExample.formatted.payout} | Net profit ${lowTicketExample.formatted.netProfit}.
- Standard sale ($50.00 item + $8.00 shipping + $4.64 sales tax; Most categories, non-Store; $18.00 item cost, $6.50 actual shipping): Buyer total ${standardSaleExample.formatted.total} | eBay fees ${standardSaleExample.formatted.feeTotal} (${standardSaleExample.formatted.fvf} FVF + ${standardSaleExample.formatted.perOrderFee} per-order) | Sales tax remitted ${standardSaleExample.formatted.salesTax} | Bank payout ${standardSaleExample.formatted.payout} | Net profit ${standardSaleExample.formatted.netProfit}.
- High-ticket sneakers ($200.00 item + $15.00 shipping + $17.20 sales tax; Sneakers over $150, non-Store; $110.00 item cost, $14.00 actual shipping): Buyer total ${sneakerExample.formatted.total} | eBay fees ${sneakerExample.formatted.feeTotal} (${sneakerExample.formatted.fvf} FVF + $0.00 per-order waived) | Sales tax remitted ${sneakerExample.formatted.salesTax} | Bank payout ${sneakerExample.formatted.payout} | Net profit ${sneakerExample.formatted.netProfit}.
- Promoted Listings + eBay Store ($150.00 electronics + $10.00 shipping + $12.80 sales tax; Cameras, phones & electronics Store rate + 5% ad rate; $70.00 item cost, $8.50 actual shipping): Buyer total ${promotedStoreExample.formatted.total} | eBay fees ${promotedStoreExample.formatted.feeTotal} (${promotedStoreExample.formatted.fvf} FVF + ${promotedStoreExample.formatted.perOrderFee} per-order + ${promotedStoreExample.formatted.adFee} ads) | Sales tax remitted ${promotedStoreExample.formatted.salesTax} | Bank payout ${promotedStoreExample.formatted.payout} | Net profit ${promotedStoreExample.formatted.netProfit}.

## Scope and limitations

- Covers U.S. domestic single-item eBay sales using published individual-seller and eBay Store fee tables.
- Does not model multi-item orders, combined shipping, international fees, Top Rated Seller discounts, below-standard seller surcharges, or income/VAT taxes.
- Informational estimates only; confirm final charges in eBay Seller Hub or on your eBay invoice.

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

- Rates last verified: ${RATES_EFFECTIVE_DATE} (${RATES_CHECKED_LABEL})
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
