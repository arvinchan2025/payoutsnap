/**
 * eBay 美国站卖家费率的唯一数据源。
 *
 * 数据来源（核对日期 2026-12-07）：
 * - https://www.ebay.com/sellercenter/selling/start-selling-on-ebay/seller-fees
 * - https://www.ebay.com/help/selling/fees-credits-invoices/selling-fees?id=4822
 *
 * 重要：不要凭记忆修改任何数值。所有金额单位为美元整数分（cents），
 * 百分比使用 13.6 这样的数字表示 13.6%。
 *
 * effectiveDate 为本数据集的生效/核对日期，按项目任务书给定。
 * 上线前如 eBay 已调整费率，必须整体复核本文件并更新日期与页面说明。
 *
 * 常规费率更新只改每条费率对象的 rate（`rule` 内的 `ratePct`）、
 * `effectiveDate`、`sourceUrl` 三类字段；不要为了费率更新改 calc-ebay.ts。
 */

export const EBAY_FEE_SOURCES = {
  sellerCenter:
    'https://www.ebay.com/sellercenter/selling/start-selling-on-ebay/seller-fees',
  helpCenter:
    'https://www.ebay.com/help/selling/fees-credits-invoices/selling-fees?id=4822',
} as const;

export const RATES_EFFECTIVE_DATE = '2026-12-07';
export const RATES_LAST_VERIFIED = RATES_EFFECTIVE_DATE;

/** 标准每单费：订单总额 ≤ $10.00 收 $0.30，> $10.00 收 $0.40。 */
export const STANDARD_PER_ORDER_FEE = {
  atOrBelowCents: 1000,
  lowCents: 30,
  highCents: 40,
} as const;

/** eBay 每月免费刊登额度与超出后的刊登费（本期仅用于说明，不自动计算）。 */
export const INSERTION_FEE = {
  freeListingsPerMonth: 250,
  perExtraListingCents: 35,
} as const;

export type NonStoreCategoryKey =
  | 'most_categories'
  | 'books_movies_music'
  | 'coins_paper_money'
  | 'trading_cards_collectibles'
  | 'bullion'
  | 'jewelry_watches'
  | 'watches_parts'
  | 'sneakers_over_150'
  | 'guitars_basses'
  | 'heavy_equipment'
  | 'womens_bags';

export type StoreOnlyCategoryKey =
  | 'most_auto_parts'
  | 'cameras_phones_consumer_electronics'
  | 'computers'
  | 'trading_cards'
  | 'most_musical_instruments'
  | 'dj_pro_audio'
  | 'stamps'
  | 'video_game_consoles'
  | 'nfts';

export type CategoryKey = NonStoreCategoryKey | StoreOnlyCategoryKey;

export interface FeeTier {
  /** 该档位的累计上限（含），null 表示无上限。 */
  upToCents: number | null;
  ratePct: number;
}

/**
 * 两种不能混用的算法：
 * - tiered：分段累进，每一段用各自的费率。
 * - whole：按金额整体切换，总额落在哪个区间就全程用那个费率。
 * - sneakers：运动鞋专用，达到门槛后按单一费率且不收每单费。
 * - flat：单一费率。
 */
export type FeeRule =
  | { kind: 'tiered'; tiers: readonly FeeTier[] }
  | {
      kind: 'whole';
      thresholdCents: number;
      atOrBelowRatePct: number;
      aboveRatePct: number;
    }
  | {
      kind: 'sneakers';
      thresholdCents: number;
      atOrAboveRatePct: number;
      belowThresholdRatePct: number;
    }
  | { kind: 'flat'; ratePct: number };

export type PerOrderFeeMode = 'standard' | 'none' | 'sneakers';

export interface EbayFeeRate {
  category: CategoryKey;
  label: string;
  /** 每条费率对象都必须带生效日期。 */
  effectiveDate: string;
  /** 该条费率对应的 eBay 官方来源 URL。 */
  sourceUrl: string;
  rule: FeeRule;
  perOrderFee: PerOrderFeeMode;
}

const D = RATES_EFFECTIVE_DATE;
const SOURCE = EBAY_FEE_SOURCES.sellerCenter;

/**
 * 非 Store 订阅（Individual）费率。
 * 未特别说明时，FVF 基数为「成交总额」= 商品价 + 卖家收取的运费 + 销售税。
 */
export const NON_STORE_RATES: Record<NonStoreCategoryKey, EbayFeeRate> = {
  most_categories: {
    category: 'most_categories',
    label: 'Most categories',
    effectiveDate: D,
    sourceUrl: SOURCE,
    rule: {
      kind: 'tiered',
      tiers: [
        { upToCents: 750_000, ratePct: 13.6 },
        { upToCents: null, ratePct: 2.35 },
      ],
    },
    perOrderFee: 'standard',
  },
  books_movies_music: {
    category: 'books_movies_music',
    label: 'Books, movies & music',
    effectiveDate: D,
    sourceUrl: SOURCE,
    rule: {
      kind: 'tiered',
      tiers: [
        { upToCents: 750_000, ratePct: 15.3 },
        { upToCents: null, ratePct: 2.35 },
      ],
    },
    perOrderFee: 'standard',
  },
  coins_paper_money: {
    category: 'coins_paper_money',
    label: 'Coins & paper money',
    effectiveDate: D,
    // 官方 Help Center 完整费率表有独立个人卖家行：
    // "Coins & Paper Money (except Bullion) — 13.25% on total amount
    // of the sale up to $7,500 ... 2.35% on the portion of the sale over
    // $7,500." Seller Center 的个人表不单列该行，但 Help Center 明确单列，
    // 因此保留独立类目，不并回 Most categories。
    sourceUrl: EBAY_FEE_SOURCES.helpCenter,
    rule: {
      kind: 'tiered',
      tiers: [
        { upToCents: 750_000, ratePct: 13.25 },
        { upToCents: null, ratePct: 2.35 },
      ],
    },
    perOrderFee: 'standard',
  },
  trading_cards_collectibles: {
    category: 'trading_cards_collectibles',
    label: 'Trading cards & collectibles',
    effectiveDate: D,
    sourceUrl: SOURCE,
    rule: {
      kind: 'tiered',
      tiers: [
        { upToCents: 750_000, ratePct: 13.25 },
        { upToCents: null, ratePct: 2.35 },
      ],
    },
    perOrderFee: 'standard',
  },
  bullion: {
    category: 'bullion',
    label: 'Bullion',
    effectiveDate: D,
    sourceUrl: SOURCE,
    rule: {
      kind: 'whole',
      thresholdCents: 750_000,
      atOrBelowRatePct: 13.6,
      aboveRatePct: 7,
    },
    perOrderFee: 'standard',
  },
  jewelry_watches: {
    category: 'jewelry_watches',
    label: 'Jewelry & watches',
    effectiveDate: D,
    sourceUrl: SOURCE,
    rule: {
      kind: 'whole',
      thresholdCents: 500_000,
      atOrBelowRatePct: 15,
      aboveRatePct: 9,
    },
    perOrderFee: 'standard',
  },
  watches_parts: {
    category: 'watches_parts',
    label: 'Watches, parts & accessories',
    effectiveDate: D,
    sourceUrl: SOURCE,
    rule: {
      kind: 'tiered',
      tiers: [
        { upToCents: 100_000, ratePct: 15 },
        { upToCents: 750_000, ratePct: 6.5 },
        { upToCents: null, ratePct: 3 },
      ],
    },
    perOrderFee: 'standard',
  },
  sneakers_over_150: {
    category: 'sneakers_over_150',
    label: 'Sneakers over $150',
    effectiveDate: D,
    sourceUrl: SOURCE,
    rule: {
      kind: 'sneakers',
      thresholdCents: 15_000,
      atOrAboveRatePct: 8,
      belowThresholdRatePct: 13.6,
    },
    perOrderFee: 'sneakers',
  },
  guitars_basses: {
    category: 'guitars_basses',
    label: 'Guitars & basses',
    effectiveDate: D,
    sourceUrl: SOURCE,
    rule: {
      kind: 'tiered',
      tiers: [
        { upToCents: 750_000, ratePct: 6.7 },
        { upToCents: null, ratePct: 2.35 },
      ],
    },
    perOrderFee: 'standard',
  },
  // eBay Seller Center 的 Heavy Equipment 行：前 $15,000 为 3%，
  // 超出部分为 0.5%。该行未出现在原始费率摘要中，但完整表需要展示。
  heavy_equipment: {
    category: 'heavy_equipment',
    label: 'Heavy equipment',
    effectiveDate: D,
    sourceUrl: SOURCE,
    rule: {
      kind: 'tiered',
      tiers: [
        { upToCents: 1_500_000, ratePct: 3 },
        { upToCents: null, ratePct: 0.5 },
      ],
    },
    perOrderFee: 'standard',
  },
  womens_bags: {
    category: 'womens_bags',
    label: "Women's bags & handbags",
    effectiveDate: D,
    // Seller Center, individual-seller table:
    // "Women’s Bags & Handbags — 15% if total amount of the sale is
    // $2,000 or less ... 9% if total amount of the sale is over $2,000."
    sourceUrl: SOURCE,
    rule: {
      kind: 'whole',
      thresholdCents: 200_000,
      atOrBelowRatePct: 15,
      aboveRatePct: 9,
    },
    perOrderFee: 'standard',
  },
};

/**
 * Store 订阅费率。
 * 未在 Store 表中单独列出的类目应回退到 NON_STORE_RATES，并由计算结果标记
 * storeFallback。bullion 就属于这种情况。
 */
export const STORE_RATES: Partial<Record<CategoryKey, EbayFeeRate>> = {
  most_categories: {
    category: 'most_categories',
    label: 'Most categories',
    effectiveDate: D,
    sourceUrl: SOURCE,
    rule: {
      kind: 'tiered',
      tiers: [
        { upToCents: 250_000, ratePct: 12.7 },
        { upToCents: null, ratePct: 2.35 },
      ],
    },
    perOrderFee: 'standard',
  },
  most_auto_parts: {
    category: 'most_auto_parts',
    label: 'Most auto parts & accessories',
    effectiveDate: D,
    sourceUrl: SOURCE,
    rule: {
      kind: 'tiered',
      tiers: [
        { upToCents: 100_000, ratePct: 11.5 },
        { upToCents: null, ratePct: 2.35 },
      ],
    },
    perOrderFee: 'standard',
  },
  cameras_phones_consumer_electronics: {
    category: 'cameras_phones_consumer_electronics',
    label: 'Cameras, phones & consumer electronics',
    effectiveDate: D,
    sourceUrl: SOURCE,
    rule: {
      kind: 'tiered',
      tiers: [
        { upToCents: 250_000, ratePct: 9.35 },
        { upToCents: null, ratePct: 2.35 },
      ],
    },
    perOrderFee: 'standard',
  },
  computers: {
    category: 'computers',
    label: 'Computers',
    effectiveDate: D,
    sourceUrl: SOURCE,
    rule: {
      kind: 'tiered',
      tiers: [
        { upToCents: 250_000, ratePct: 7.35 },
        { upToCents: null, ratePct: 2.35 },
      ],
    },
    perOrderFee: 'standard',
  },
  coins_paper_money: {
    category: 'coins_paper_money',
    label: 'Coins & paper money',
    effectiveDate: D,
    sourceUrl: SOURCE,
    rule: {
      kind: 'tiered',
      tiers: [
        { upToCents: 400_000, ratePct: 9 },
        { upToCents: null, ratePct: 2.35 },
      ],
    },
    perOrderFee: 'standard',
  },
  trading_cards: {
    category: 'trading_cards',
    label: 'Trading cards',
    effectiveDate: D,
    sourceUrl: SOURCE,
    rule: {
      kind: 'tiered',
      tiers: [
        { upToCents: 250_000, ratePct: 12.35 },
        { upToCents: null, ratePct: 2.35 },
      ],
    },
    perOrderFee: 'standard',
  },
  jewelry_watches: {
    category: 'jewelry_watches',
    label: 'Jewelry & watches',
    effectiveDate: D,
    sourceUrl: SOURCE,
    rule: {
      kind: 'whole',
      thresholdCents: 500_000,
      atOrBelowRatePct: 13,
      aboveRatePct: 7,
    },
    perOrderFee: 'standard',
  },
  watches_parts: {
    category: 'watches_parts',
    label: 'Watches, parts & accessories',
    effectiveDate: D,
    sourceUrl: SOURCE,
    rule: {
      kind: 'tiered',
      tiers: [
        { upToCents: 100_000, ratePct: 12.5 },
        { upToCents: 500_000, ratePct: 4 },
        { upToCents: null, ratePct: 3 },
      ],
    },
    perOrderFee: 'standard',
  },
  books_movies_music: {
    category: 'books_movies_music',
    label: 'Books, movies & music',
    effectiveDate: D,
    sourceUrl: SOURCE,
    rule: {
      kind: 'tiered',
      tiers: [
        { upToCents: 250_000, ratePct: 15.3 },
        { upToCents: null, ratePct: 2.35 },
      ],
    },
    perOrderFee: 'standard',
  },
  most_musical_instruments: {
    category: 'most_musical_instruments',
    label: 'Most musical instruments',
    effectiveDate: D,
    sourceUrl: SOURCE,
    rule: {
      kind: 'tiered',
      tiers: [
        { upToCents: 250_000, ratePct: 10.35 },
        { upToCents: null, ratePct: 2.35 },
      ],
    },
    perOrderFee: 'standard',
  },
  dj_pro_audio: {
    category: 'dj_pro_audio',
    label: 'DJ & pro audio',
    effectiveDate: D,
    sourceUrl: SOURCE,
    rule: {
      kind: 'tiered',
      tiers: [
        { upToCents: 250_000, ratePct: 9.35 },
        { upToCents: null, ratePct: 2.35 },
      ],
    },
    perOrderFee: 'standard',
  },
  guitars_basses: {
    category: 'guitars_basses',
    label: 'Guitars & basses',
    effectiveDate: D,
    sourceUrl: SOURCE,
    rule: {
      kind: 'tiered',
      tiers: [
        { upToCents: 250_000, ratePct: 6.7 },
        { upToCents: null, ratePct: 2.35 },
      ],
    },
    perOrderFee: 'standard',
  },
  stamps: {
    category: 'stamps',
    label: 'Stamps',
    effectiveDate: D,
    sourceUrl: SOURCE,
    rule: {
      kind: 'tiered',
      tiers: [
        { upToCents: 250_000, ratePct: 9.7 },
        { upToCents: null, ratePct: 2.35 },
      ],
    },
    perOrderFee: 'standard',
  },
  video_game_consoles: {
    category: 'video_game_consoles',
    label: 'Video game consoles',
    effectiveDate: D,
    sourceUrl: SOURCE,
    rule: {
      kind: 'tiered',
      tiers: [
        { upToCents: 250_000, ratePct: 7.35 },
        { upToCents: null, ratePct: 2.35 },
      ],
    },
    perOrderFee: 'standard',
  },
  // Seller Center Store table: "Women’s Bags & Handbags — 13% if total
  // amount of the sale is $2,000 or less ... 7% if ... over $2,000."
  womens_bags: {
    category: 'womens_bags',
    label: "Women's bags",
    effectiveDate: D,
    sourceUrl: SOURCE,
    rule: {
      kind: 'whole',
      thresholdCents: 200_000,
      atOrBelowRatePct: 13,
      aboveRatePct: 7,
    },
    perOrderFee: 'standard',
  },
  sneakers_over_150: {
    category: 'sneakers_over_150',
    label: 'Sneakers over $150',
    effectiveDate: D,
    sourceUrl: SOURCE,
    // 任务书只给出 Store 运动鞋 ≥ $150 的 7% 且免每单费；低于 $150 时
    // 沿用非 Store 表明确写出的 13.6% + 标准每单费，不另造费率。
    rule: {
      kind: 'sneakers',
      thresholdCents: 15_000,
      atOrAboveRatePct: 7,
      belowThresholdRatePct: 13.6,
    },
    perOrderFee: 'sneakers',
  },
  nfts: {
    category: 'nfts',
    label: 'NFTs',
    effectiveDate: D,
    sourceUrl: SOURCE,
    rule: { kind: 'flat', ratePct: 5 },
    perOrderFee: 'standard',
  },
};

export const NON_STORE_CATEGORY_KEYS = Object.keys(
  NON_STORE_RATES,
) as NonStoreCategoryKey[];

export const STORE_CATEGORY_KEYS = Object.keys(
  STORE_RATES,
) as CategoryKey[];

/** Store 下拉框中允许出现、但没有 Store 专属费率的类目（目前只有 bullion）。 */
export function isStoreFallbackCategory(category: CategoryKey): boolean {
  return (
    category in NON_STORE_RATES && STORE_RATES[category] === undefined
  );
}
