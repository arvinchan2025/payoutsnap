import { describe, expect, it } from 'vitest';

import {
  NON_STORE_RATES,
  RATES_EFFECTIVE_DATE,
  STORE_RATES,
  type CategoryKey,
} from '../src/data/ebay-fees-us';
import {
  calculateEbayFees,
  formatCents,
  parseDollarInput,
} from '../src/lib/calc-ebay';

/**
 * 项目任务书第六节被截断，未包含 4 个官方算例的原文。这里的官方算例
 * 直接取自任务书指定的两个 eBay 来源页面（2026-12-07 抓取）：
 * - https://www.ebay.com/sellercenter/selling/start-selling-on-ebay/seller-fees
 *   Marco / Val / Chad / Jodie 四个示例
 * - https://www.ebay.com/help/selling/fees-credits-invoices/selling-fees?id=4822
 *   两个 $400 / $9,500 费用计算示例
 * 官方页面只给金额，不给完整输入拆分；下列输入按页面文字还原，
 * 断言金额保留官方原文并允许 ±$0.01 的取整差。
 */

describe('eBay official worked examples', () => {
  it('reproduces Marco’s $150 golf club sale with shipping and tax', () => {
    // $150 item + $50 shipping + $10.50 tax = $210.50
    const result = calculateEbayFees({
      itemPriceCents: 15_000,
      shippingChargedCents: 5_000,
      salesTaxCents: 1_050,
      shippingCostCents: 5_000,
    });

    expect(result.totalCents).toBe(21_050);
    // Official page: final value fees are $29.03
    expect(result.feeTotalCents).toBe(2_903);
    // Official page: eBay deposits $170.97; Marco nets $120.97
    expect(result.payoutCents).toBe(17_097);
    expect(result.netProfitCents).toBe(12_097);
    expect(result.formatted.payout).toBe('$170.97');
  });

  it('reproduces Val’s $80 skirt sale with insertion and subtitle fees', () => {
    // $85.60 after sales tax; $0.35 insertion + $2.00 subtitle
    const result = calculateEbayFees({
      itemPriceCents: 8_000,
      salesTaxCents: 560,
      shippingCostCents: 500,
      otherListingFeesCents: 235,
    });

    expect(result.totalCents).toBe(8_560);
    // Official page: final value fees are $12.04
    expect(result.feeTotalCents).toBe(1_204);
    // Official page: eBay deposits $67.96; Val nets $60.61
    expect(result.payoutCents).toBe(6_796);
    expect(result.netProfitCents).toBe(6_061);
  });

  it('reproduces Chad’s $270 sneaker sale with no per-order fee', () => {
    // Official page gives the post-tax total ($270) and the $21.60 fee,
    // but not the tax split. Assert the fee that the page publishes.
    const result = calculateEbayFees({
      itemPriceCents: 27_000,
      category: 'sneakers_over_150',
    });

    expect(result.fvfCents).toBe(2_160);
    expect(result.perOrderFeeCents).toBe(0);
    expect(result.feeTotalCents).toBe(2_160);
  });

  it('reproduces Jodie’s $500 phone sale without a Store', () => {
    // $500 item + $5 shipping + $35.35 tax (7% of $505) = $540.35
    const result = calculateEbayFees({
      itemPriceCents: 50_000,
      shippingChargedCents: 500,
      salesTaxCents: 3_535,
      shippingCostCents: 500,
    });

    // Official page: $73.89 in fees; nets $426.11
    expect(result.feeTotalCents).toBe(7_389);
    expect(result.payoutCents).toBe(43_111);
    expect(result.netProfitCents).toBe(42_611);
  });

  it('reproduces Jodie’s $500 phone sale with a Basic Store', () => {
    const result = calculateEbayFees({
      itemPriceCents: 50_000,
      shippingChargedCents: 500,
      salesTaxCents: 3_535,
      shippingCostCents: 500,
      category: 'cameras_phones_consumer_electronics',
      hasStore: true,
    });

    // Official page: $50.92 in fees; nets $449.08 before the $21.95/month fee
    expect(result.feeTotalCents).toBe(5_092);
    expect(result.payoutCents).toBe(45_408);
    expect(result.netProfitCents).toBe(44_908);
  });

  it('reproduces eBay Help Center’s $400 example', () => {
    // $400 item + $24 sales tax (6%) = $424; $0.35 insertion fee
    const result = calculateEbayFees({
      itemPriceCents: 40_000,
      salesTaxCents: 2_400,
      otherListingFeesCents: 35,
    });

    expect(result.totalCents).toBe(42_400);
    // Official page: final value fees $58.06; seller receives $341.59
    expect(result.feeTotalCents).toBe(5_806);
    expect(result.payoutCents).toBe(34_194);
    expect(result.netProfitCents).toBe(34_159);
  });

  it('reproduces eBay Help Center’s $9,500 trading card example', () => {
    // $9,500 item + $570 tax (6%) = $10,070; bold $4.00 + insertion $0.35
    const result = calculateEbayFees({
      itemPriceCents: 950_000,
      salesTaxCents: 57_000,
      otherListingFeesCents: 435,
      category: 'trading_cards_collectibles',
    });

    expect(result.totalCents).toBe(1_007_000);
    // Official page: final value fees $1,054.55; seller receives $8,441.10
    expect(result.feeTotalCents).toBe(105_455);
    expect(result.payoutCents).toBe(844_545);
    expect(result.netProfitCents).toBe(844_110);
  });
});

describe('calculateEbayFees — standard categories (no Store)', () => {
  it('calculates a $100 sale in most categories', () => {
    const result = calculateEbayFees({ itemPriceCents: 10_000 });

    expect(result.totalCents).toBe(10_000);
    expect(result.fvfCents).toBe(1_360);
    expect(result.perOrderFeeCents).toBe(40);
    expect(result.feeTotalCents).toBe(1_400);
    expect(result.payoutCents).toBe(8_600);
    expect(result.netProfitCents).toBe(8_600);
    expect(result.feeRatePct).toBe(14);
    expect(result.formatted.payout).toBe('$86.00');
    expect(result.formatted.feeRate).toBe('14.00%');
    expect(result.rateDescription).toBe(
      '13.6% on the first $7,500; 2.35% above $7,500',
    );
  });

  it('charges the 13.6% FVF on shipping charged to the buyer', () => {
    const result = calculateEbayFees({
      itemPriceCents: 10_000,
      shippingChargedCents: 1_000,
    });

    expect(result.totalCents).toBe(11_000);
    expect(result.fvfCents).toBe(1_496);
    expect(result.perOrderFeeCents).toBe(40);
    expect(result.payoutCents).toBe(9_464);
  });

  it('uses the tiered rate above $7,500', () => {
    const result = calculateEbayFees({ itemPriceCents: 1_000_000 });

    // $7,500 × 13.6% = $1,020.00; $2,500 × 2.35% = $58.75
    expect(result.fvfCents).toBe(107_875);
    expect(result.perOrderFeeCents).toBe(40);
    expect(result.feeTotalCents).toBe(107_915);
    expect(result.payoutCents).toBe(892_085);
    expect(result.feeRatePct).toBe(10.79);
  });

  it('does not apply the 2.35% tier at exactly $7,500', () => {
    const result = calculateEbayFees({ itemPriceCents: 750_000 });

    expect(result.fvfCents).toBe(102_000);
    expect(result.payoutCents).toBe(647_960);
  });

  it('rounds FVF to the nearest cent', () => {
    const result = calculateEbayFees({ itemPriceCents: 1_999 });

    // $19.99 × 13.6% = $2.71864 → $2.72
    expect(result.fvfCents).toBe(272);
    expect(result.feeTotalCents).toBe(312);
    expect(result.payoutCents).toBe(1_687);
    expect(result.formatted.payout).toBe('$16.87');
  });

  it('rounds exact half-cent FVFs up without float drift', () => {
    // $10.00 × 13.25% = $1.325 → $1.33
    const coins = calculateEbayFees({
      itemPriceCents: 1_000,
      category: 'coins_paper_money',
    });
    expect(coins.fvfCents).toBe(133);
    expect(coins.payoutCents).toBe(837);

    // $10.00 × 12.35% = $1.235 → $1.24
    const cards = calculateEbayFees({
      itemPriceCents: 1_000,
      category: 'trading_cards',
      hasStore: true,
    });
    expect(cards.fvfCents).toBe(124);
    expect(cards.payoutCents).toBe(846);

    // $1,001.00: $1,000 × 15% = $150.00, then $1.00 × 6.5% = $0.065 → $150.07
    const watches = calculateEbayFees({
      itemPriceCents: 100_100,
      category: 'watches_parts',
    });
    expect(watches.fvfCents).toBe(15_007);
    expect(watches.payoutCents).toBe(85_053);
  });

  it('uses the $0.30 per-order fee at $10.00 and $0.40 above it', () => {
    const atTen = calculateEbayFees({ itemPriceCents: 1_000 });
    const aboveTen = calculateEbayFees({ itemPriceCents: 1_001 });

    expect(atTen.perOrderFeeCents).toBe(30);
    expect(atTen.payoutCents).toBe(834);

    expect(aboveTen.perOrderFeeCents).toBe(40);
    expect(aboveTen.payoutCents).toBe(825);
  });
});

describe('sales tax handling', () => {
  it('adds sales tax to the FVF base, then subtracts the tax from payout', () => {
    const result = calculateEbayFees({
      itemPriceCents: 10_000,
      shippingChargedCents: 1_000,
      salesTaxCents: 910,
    });

    expect(result.totalCents).toBe(11_910);
    expect(result.fvfCents).toBe(1_620);
    expect(result.feeTotalCents).toBe(1_660);
    // $119.10 − $16.60 fees − $9.10 sales tax
    expect(result.payoutCents).toBe(9_340);
    expect(result.formatted.salesTax).toBe('$9.10');
  });

  it('does not let the seller keep the sales tax', () => {
    const withTax = calculateEbayFees({
      itemPriceCents: 10_000,
      salesTaxCents: 800,
    });

    expect(withTax.totalCents).toBe(10_800);
    expect(withTax.fvfCents).toBe(1_469);
    expect(withTax.feeTotalCents).toBe(1_509);
    expect(withTax.payoutCents).toBe(8_491);
  });
});

describe('special category algorithms', () => {
  it('applies 9% to the whole $6,000 jewelry sale, not a tiered blend', () => {
    const result = calculateEbayFees({
      itemPriceCents: 600_000,
      category: 'jewelry_watches',
    });

    // Whole-amount switch: $6,000 × 9% = $540.00
    expect(result.fvfCents).toBe(54_000);
    expect(result.feeTotalCents).toBe(54_040);
    expect(result.payoutCents).toBe(545_960);
    expect(result.formatted.payout).toBe('$5,459.60');
  });

  it('applies 13.6% to bullion at $7,500 and 7% to the whole amount above it', () => {
    const atThreshold = calculateEbayFees({
      itemPriceCents: 750_000,
      category: 'bullion',
    });
    const aboveThreshold = calculateEbayFees({
      itemPriceCents: 800_000,
      category: 'bullion',
    });

    expect(atThreshold.fvfCents).toBe(102_000);
    expect(atThreshold.payoutCents).toBe(647_960);

    expect(aboveThreshold.fvfCents).toBe(56_000);
    expect(aboveThreshold.feeTotalCents).toBe(56_040);
    expect(aboveThreshold.payoutCents).toBe(743_960);
  });

  it('walks all three watches, parts & accessories tiers', () => {
    const result = calculateEbayFees({
      itemPriceCents: 800_000,
      category: 'watches_parts',
    });

    // $1,000 × 15% = $150; $6,500 × 6.5% = $422.50; $500 × 3% = $15
    expect(result.fvfCents).toBe(58_750);
    expect(result.perOrderFeeCents).toBe(40);
    expect(result.payoutCents).toBe(741_210);
  });

  it('charges 8% and no per-order fee on sneakers at exactly $150', () => {
    const result = calculateEbayFees({
      itemPriceCents: 15_000,
      category: 'sneakers_over_150',
    });

    expect(result.fvfCents).toBe(1_200);
    expect(result.perOrderFeeCents).toBe(0);
    expect(result.perOrderFeeWaived).toBe(true);
    expect(result.payoutCents).toBe(13_800);
  });

  it('charges 13.6% plus a per-order fee just below $150', () => {
    const result = calculateEbayFees({
      itemPriceCents: 14_999,
      category: 'sneakers_over_150',
    });

    expect(result.fvfCents).toBe(2_040);
    expect(result.perOrderFeeCents).toBe(40);
    expect(result.perOrderFeeWaived).toBe(false);
    expect(result.payoutCents).toBe(12_919);
  });
});

describe("Women's bags & handbags rates", () => {
  it('charges 15% on a $500 non-Store sale', () => {
    const result = calculateEbayFees({
      itemPriceCents: 50_000,
      category: 'womens_bags',
    });

    expect(result.fvfCents).toBe(7_500);
    expect(result.perOrderFeeCents).toBe(40);
    expect(result.feeTotalCents).toBe(7_540);
    expect(result.formatted.feeTotal).toBe('$75.40');
  });

  it('charges 9% on the whole $2,500 non-Store sale', () => {
    const result = calculateEbayFees({
      itemPriceCents: 250_000,
      category: 'womens_bags',
    });

    expect(result.fvfCents).toBe(22_500);
    expect(result.perOrderFeeCents).toBe(40);
    expect(result.feeTotalCents).toBe(22_540);
    expect(result.formatted.feeTotal).toBe('$225.40');
  });

  it('uses 15% at exactly $2,000', () => {
    const result = calculateEbayFees({
      itemPriceCents: 200_000,
      category: 'womens_bags',
    });

    expect(result.fvfCents).toBe(30_000);
    expect(result.perOrderFeeCents).toBe(40);
    expect(result.feeTotalCents).toBe(30_040);
  });
});

describe('eBay Store subscription rates', () => {
  it('uses the Store rate for most categories', () => {
    const result = calculateEbayFees({
      itemPriceCents: 100_000,
      hasStore: true,
    });

    expect(result.hasStore).toBe(true);
    expect(result.storeFallback).toBe(false);
    expect(result.fvfCents).toBe(12_700);
    expect(result.perOrderFeeCents).toBe(40);
    expect(result.payoutCents).toBe(87_260);
  });

  it('uses the Store tier for computers', () => {
    const result = calculateEbayFees({
      itemPriceCents: 300_000,
      category: 'computers',
      hasStore: true,
    });

    // $2,500 × 7.35% = $183.75; $500 × 2.35% = $11.75
    expect(result.fvfCents).toBe(19_550);
    expect(result.payoutCents).toBe(280_410);
  });

  it('charges 7% and no per-order fee on Store sneakers at $150+', () => {
    const result = calculateEbayFees({
      itemPriceCents: 20_000,
      category: 'sneakers_over_150',
      hasStore: true,
    });

    expect(result.fvfCents).toBe(1_400);
    expect(result.perOrderFeeCents).toBe(0);
    expect(result.payoutCents).toBe(18_600);
  });

  it('applies 5% to NFTs plus the standard per-order fee', () => {
    const result = calculateEbayFees({
      itemPriceCents: 100_000,
      category: 'nfts',
      hasStore: true,
    });

    expect(result.fvfCents).toBe(5_000);
    expect(result.perOrderFeeCents).toBe(40);
    expect(result.payoutCents).toBe(94_960);
  });

  it('falls back to the non-Store rate and flags the result for bullion', () => {
    const result = calculateEbayFees({
      itemPriceCents: 100_000,
      category: 'bullion',
      hasStore: true,
    });

    expect(result.storeFallback).toBe(true);
    expect(result.storeFallbackNotice).toMatch(/non-Store rate/i);
    expect(result.fvfCents).toBe(13_600);
    expect(result.payoutCents).toBe(86_360);
  });
});

describe('promoted listings and seller costs', () => {
  it('calculates promoted listings as a percentage of the total', () => {
    const result = calculateEbayFees({
      itemPriceCents: 10_000,
      promotedPct: 5,
    });

    expect(result.adFeeCents).toBe(500);
    expect(result.feeTotalCents).toBe(1_900);
    expect(result.payoutCents).toBe(8_100);
    expect(result.feeRatePct).toBe(19);
  });

  it('subtracts seller costs from payout to get net profit', () => {
    const result = calculateEbayFees({
      itemPriceCents: 10_000,
      shippingChargedCents: 1_000,
      salesTaxCents: 800,
      shippingCostCents: 700,
      itemCostCents: 4_000,
      otherListingFeesCents: 150,
    });

    expect(result.totalCents).toBe(11_800);
    expect(result.fvfCents).toBe(1_605);
    expect(result.feeTotalCents).toBe(1_645);
    expect(result.payoutCents).toBe(9_355);
    expect(result.netProfitCents).toBe(4_505);
    expect(result.formatted.netProfit).toBe('$45.05');
  });

  it('includes other listing fees in net profit but not in the eBay fee rate', () => {
    const result = calculateEbayFees({
      itemPriceCents: 10_000,
      otherListingFeesCents: 350,
    });

    expect(result.feeTotalCents).toBe(1_400);
    expect(result.netProfitCents).toBe(8_250);
    expect(result.feeRatePct).toBe(14);
  });
});

describe('money input parsing and formatting', () => {
  it('parses dollar strings into integer cents without float drift', () => {
    expect(parseDollarInput('1,234.56')).toBe(123_456);
    expect(parseDollarInput('$0.99')).toBe(99);
    expect(parseDollarInput('.5')).toBe(50);
    expect(parseDollarInput('100')).toBe(10_000);
    expect(parseDollarInput(' 19.99 ')).toBe(1_999);
  });

  it('rejects malformed or negative money input', () => {
    expect(parseDollarInput('')).toBeNull();
    expect(parseDollarInput('12.345')).toBeNull();
    expect(parseDollarInput('-1.00')).toBeNull();
    expect(parseDollarInput('1,2,3')).toBeNull();
    expect(parseDollarInput('abc')).toBeNull();
  });

  it('formats cents as US dollars', () => {
    expect(formatCents(0)).toBe('$0.00');
    expect(formatCents(123_456)).toBe('$1,234.56');
    expect(formatCents(-1_234)).toBe('-$12.34');
  });
});

describe('input validation', () => {
  it('rejects a missing or zero item price', () => {
    expect(() => calculateEbayFees({ itemPriceCents: 0 })).toThrow(
      RangeError,
    );
    expect(() =>
      calculateEbayFees({ itemPriceCents: 100.5 }),
    ).toThrow(RangeError);
  });

  it('rejects negative amounts', () => {
    expect(() =>
      calculateEbayFees({
        itemPriceCents: 1_000,
        shippingCostCents: -1,
      }),
    ).toThrow(RangeError);
  });

  it('rejects promoted listing rates outside 0–100%', () => {
    expect(() =>
      calculateEbayFees({ itemPriceCents: 1_000, promotedPct: 101 }),
    ).toThrow(RangeError);
    expect(() =>
      calculateEbayFees({ itemPriceCents: 1_000, promotedPct: -1 }),
    ).toThrow(RangeError);
  });

  it('rejects promoted rates with more than two decimal places', () => {
    expect(() =>
      calculateEbayFees({ itemPriceCents: 1_000, promotedPct: 5.555 }),
    ).toThrow(RangeError);
  });

  it('rejects Store-only categories when there is no Store subscription', () => {
    expect(() =>
      calculateEbayFees({
        itemPriceCents: 1_000,
        category: 'computers',
        hasStore: false,
      }),
    ).toThrow(RangeError);
  });

  it('rejects unknown categories', () => {
    expect(() =>
      calculateEbayFees({
        itemPriceCents: 1_000,
        category: 'not_a_category' as CategoryKey,
      }),
    ).toThrow(RangeError);
  });
});

describe('rate data matches the project rate table', () => {
  const nonStoreExpected = {
    most_categories: {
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
      rule: {
        kind: 'whole',
        thresholdCents: 750_000,
        atOrBelowRatePct: 13.6,
        aboveRatePct: 7,
      },
      perOrderFee: 'standard',
    },
    jewelry_watches: {
      rule: {
        kind: 'whole',
        thresholdCents: 500_000,
        atOrBelowRatePct: 15,
        aboveRatePct: 9,
      },
      perOrderFee: 'standard',
    },
    watches_parts: {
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
      rule: {
        kind: 'sneakers',
        thresholdCents: 15_000,
        atOrAboveRatePct: 8,
        belowThresholdRatePct: 13.6,
      },
      perOrderFee: 'sneakers',
    },
    guitars_basses: {
      rule: {
        kind: 'tiered',
        tiers: [
          { upToCents: 750_000, ratePct: 6.7 },
          { upToCents: null, ratePct: 2.35 },
        ],
      },
      perOrderFee: 'standard',
    },
    heavy_equipment: {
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
      rule: {
        kind: 'whole',
        thresholdCents: 200_000,
        atOrBelowRatePct: 15,
        aboveRatePct: 9,
      },
      perOrderFee: 'standard',
    },
  } as const;

  const storeExpected = {
    most_categories: {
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
      rule: {
        kind: 'whole',
        thresholdCents: 500_000,
        atOrBelowRatePct: 13,
        aboveRatePct: 7,
      },
      perOrderFee: 'standard',
    },
    watches_parts: {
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
      rule: {
        kind: 'tiered',
        tiers: [
          { upToCents: 250_000, ratePct: 7.35 },
          { upToCents: null, ratePct: 2.35 },
        ],
      },
      perOrderFee: 'standard',
    },
    womens_bags: {
      rule: {
        kind: 'whole',
        thresholdCents: 200_000,
        atOrBelowRatePct: 13,
        aboveRatePct: 7,
      },
      perOrderFee: 'standard',
    },
    sneakers_over_150: {
      rule: {
        kind: 'sneakers',
        thresholdCents: 15_000,
        atOrAboveRatePct: 7,
        belowThresholdRatePct: 13.6,
      },
      perOrderFee: 'sneakers',
    },
    nfts: {
      rule: { kind: 'flat', ratePct: 5 },
      perOrderFee: 'standard',
    },
  } as const;

  it('matches every non-Store rule and per-order mode', () => {
    for (const [key, expected] of Object.entries(nonStoreExpected)) {
      const rate = NON_STORE_RATES[key as keyof typeof NON_STORE_RATES];
      expect(rate.rule).toEqual(expected.rule);
      expect(rate.perOrderFee).toBe(expected.perOrderFee);
    }
  });

  it('matches every Store rule and per-order mode', () => {
    for (const [key, expected] of Object.entries(storeExpected)) {
      const rate = STORE_RATES[key as CategoryKey];
      expect(rate).toBeDefined();
      expect(rate!.rule).toEqual(expected.rule);
      expect(rate!.perOrderFee).toBe(expected.perOrderFee);
    }
  });
});

describe('rate data invariants', () => {
  it('gives every rate object an effective date and source URL', () => {
    for (const rate of Object.values(NON_STORE_RATES)) {
      expect(rate.effectiveDate).toBe(RATES_EFFECTIVE_DATE);
      expect(rate.sourceUrl).toMatch(/^https:\/\/www\.ebay\.com\//);
    }
    for (const rate of Object.values(STORE_RATES)) {
      expect(rate.effectiveDate).toBe(RATES_EFFECTIVE_DATE);
      expect(rate.sourceUrl).toMatch(/^https:\/\/www\.ebay\.com\//);
    }
  });

  it('contains all 11 non-Store categories and 17 Store categories', () => {
    expect(Object.keys(NON_STORE_RATES)).toHaveLength(11);
    expect(Object.keys(STORE_RATES)).toHaveLength(17);
  });

  it('matches the category key to its record key', () => {
    for (const [key, rate] of Object.entries(NON_STORE_RATES)) {
      expect(rate.category).toBe(key);
    }
    for (const [key, rate] of Object.entries(STORE_RATES)) {
      expect(rate.category).toBe(key);
    }
  });
});
