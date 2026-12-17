/**
 * 站点级常量的单一来源：域名、品牌定义、核对日期、分享图。
 * 修改这里即可同步 canonical、OG、结构化数据与页脚。
 */

import { RATES_EFFECTIVE_DATE } from './ebay-fees-us';

export const SITE_URL = 'https://payoutsnap.com';
export const SITE_NAME = 'PayoutSnap';

/**
 * 全站统一实体定义。首页、About 页与 llms.txt 逐字一致，不做改写。
 */
export const BRAND_DEFINITION =
  'PayoutSnap is a free online seller fee calculator hub that applies verified marketplace fee rules—including shipping and sales tax handling—so sellers can see their exact payout and net profit before listing.';

function formatDateLabel(isoDate: string): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${isoDate}T00:00:00Z`));
}

export const RATES_CHECKED_ISO = RATES_EFFECTIVE_DATE;
export const RATES_CHECKED_LABEL = formatDateLabel(RATES_CHECKED_ISO);

export const LEGAL_LAST_UPDATED_ISO = '2026-12-07';
export const LEGAL_LAST_UPDATED_LABEL = formatDateLabel(
  LEGAL_LAST_UPDATED_ISO,
);

/** 已在 Cloudflare Email Routing 配置转发的反馈地址。 */
export const FEEDBACK_EMAIL = 'feedback@payoutsnap.com';

export const PATHS = {
  home: '/',
  ebayFeeCalculator: '/ebay-fee-calculator/',
  ebaySalesTaxFees: '/ebay-sales-tax-fees/',
  ebayPromotedListings: '/ebay-promoted-listings-calculator/',
  ebayFeeRatesByCategory: '/ebay-fee-rates-by-category/',
  about: '/about/',
  privacy: '/privacy/',
  terms: '/terms/',
} as const;

export interface OgImage {
  path: string;
  alt: string;
}

export const OG_IMAGES: Record<string, OgImage> = {
  [PATHS.home]: {
    path: '/og/home.png',
    alt: 'PayoutSnap fee calculators for online sellers share card.',
  },
  [PATHS.ebayFeeCalculator]: {
    path: '/og/ebay-fee-calculator.png',
    alt: 'PayoutSnap eBay fee calculator page share card for U.S. sellers.',
  },
  [PATHS.ebaySalesTaxFees]: {
    path: '/og/ebay-sales-tax-fees.png',
    alt: 'PayoutSnap guide explaining how eBay charges final value fees on sales tax.',
  },
  [PATHS.ebayPromotedListings]: {
    path: '/og/ebay-promoted-listings-calculator.png',
    alt: 'PayoutSnap guide comparing eBay Promoted Listings fee impact at 0%, 2%, 5%, and 10%.',
  },
  [PATHS.ebayFeeRatesByCategory]: {
    path: '/og/ebay-fee-rates-by-category.png',
    alt: 'PayoutSnap 2026 U.S. eBay fee rates by individual and Store category.',
  },
  [PATHS.about]: {
    path: '/og/about.png',
    alt: 'About PayoutSnap, an independent eBay fee calculator and its rate methodology.',
  },
  [PATHS.privacy]: {
    path: '/og/privacy.png',
    alt: 'PayoutSnap privacy policy share card explaining pvuv.ai visit analytics.',
  },
  [PATHS.terms]: {
    path: '/og/terms.png',
    alt: 'PayoutSnap terms of service share card for the free eBay fee calculator.',
  },
};

export function absoluteUrl(path: string): string {
  return new URL(path, SITE_URL).href;
}

export const FEEDBACK_HREF = `mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(
  'PayoutSnap fee report',
)}`;
