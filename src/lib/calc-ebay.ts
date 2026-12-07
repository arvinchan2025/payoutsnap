/**
 * eBay 美国站手续费纯函数计算。
 *
 * 所有金额在内部一律使用美元整数分（cents）运算，避免浮点误差。
 * 计算顺序严格按项目任务书执行，不要调整：
 *   1. total
 *   2. FVF
 *   3. per-order fee
 *   4. promoted listings ad fee
 *   5. fee total
 *   6. payout（必须扣掉销售税）
 *   7. net profit
 *   8. effective fee rate
 */

import {
  NON_STORE_RATES,
  STANDARD_PER_ORDER_FEE,
  STORE_RATES,
  type CategoryKey,
  type EbayFeeRate,
  type FeeRule,
  type NonStoreCategoryKey,
} from '../data/ebay-fees-us';
import { describeFeeRule } from './describe-rate';

export interface EbayFeeInput {
  /** 商品成交价（单件，分）。必填且大于 0。 */
  itemPriceCents: number;
  /** 向买家收取的运费（分）。 */
  shippingChargedCents?: number;
  /** eBay 代收的销售税金额（分）。不是卖家收入。 */
  salesTaxCents?: number;
  /** 卖家实际付出的运费成本（分）。 */
  shippingCostCents?: number;
  /** 商品成本（分）。 */
  itemCostCents?: number;
  category?: CategoryKey;
  hasStore?: boolean;
  /** 推广广告费率，例如 5 表示 5%。 */
  promotedPct?: number;
  /** 其他上架相关费用：insertion fees、subtitle、bold 等（分）。 */
  otherListingFeesCents?: number;
}

export interface EbayFeeResult {
  totalCents: number;
  fvfCents: number;
  perOrderFeeCents: number;
  adFeeCents: number;
  feeTotalCents: number;
  salesTaxCents: number;
  payoutCents: number;
  shippingCostCents: number;
  itemCostCents: number;
  otherListingFeesCents: number;
  netProfitCents: number;
  feeRatePct: number;

  category: CategoryKey;
  categoryLabel: string;
  /** 当前类目与 Store 状态对应的 FVF 规则说明。 */
  rateDescription: string;
  hasStore: boolean;
  /** true 表示这个类目没有 Store 专属费率，结果按非 Store 口径计算。 */
  storeFallback: boolean;
  storeFallbackNotice: string | null;
  /** 运动鞋 ≥ $150 时免收每单费。 */
  perOrderFeeWaived: boolean;
  effectiveDate: string;

  formatted: {
    total: string;
    fvf: string;
    perOrderFee: string;
    adFee: string;
    feeTotal: string;
    salesTax: string;
    payout: string;
    shippingCost: string;
    itemCost: string;
    otherListingFees: string;
    netProfit: string;
    feeRate: string;
  };
}

const STORE_FALLBACK_NOTICE =
  'This category has no separate eBay Store rate. The result uses the non-Store rate — check your eBay invoice to confirm.';

function assertCents(name: string, value: unknown): asserts value is number {
  if (
    typeof value !== 'number' ||
    !Number.isSafeInteger(value) ||
    value < 0
  ) {
    throw new RangeError(
      `${name} must be a non-negative integer number of cents.`,
    );
  }
}

function roundPercent(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * 百分比转为万分之一（basis points）：13.6% → 1360，13.25% → 1325。
 * 这样 FVF 可以完全用整数运算，避免 12.35% 这类费率在二进制浮点里
 * 出现 123.499999... 导致少收一分钱。
 */
function rateBasisPoints(ratePct: number): number {
  return Math.round(ratePct * 100);
}

/** 正数四舍五入：numerator / 10000，返回整数分。 */
function divideByTenThousandHalfUp(numerator: number): number {
  return Math.floor((numerator + 5_000) / 10_000);
}

function applyRateCents(cents: number, ratePct: number): number {
  return divideByTenThousandHalfUp(
    cents * rateBasisPoints(ratePct),
  );
}

/**
 * 按费率规则计算 FVF（分）。
 * 分段累进与按金额整体切换必须保持区分：
 * - tiered 只对落在每一档内的金额乘该档费率；
 * - whole 用总额乘其所在区间的单一费率。
 */
export function calculateFvfCents(
  totalCents: number,
  rule: FeeRule,
): number {
  switch (rule.kind) {
    case 'tiered': {
      let feeNumerator = 0;
      let lowerBound = 0;

      for (const tier of rule.tiers) {
        const upperBound = tier.upToCents ?? Number.POSITIVE_INFINITY;
        const portion = Math.max(
          0,
          Math.min(totalCents, upperBound) - lowerBound,
        );
        feeNumerator += portion * rateBasisPoints(tier.ratePct);
        lowerBound = upperBound;
        if (lowerBound >= totalCents) break;
      }

      // 各档位先累加精确分子，最后只做一次四舍五入。
      return divideByTenThousandHalfUp(feeNumerator);
    }
    case 'whole': {
      const rate =
        totalCents <= rule.thresholdCents
          ? rule.atOrBelowRatePct
          : rule.aboveRatePct;
      return applyRateCents(totalCents, rate);
    }
    case 'sneakers': {
      const rate =
        totalCents >= rule.thresholdCents
          ? rule.atOrAboveRatePct
          : rule.belowThresholdRatePct;
      return applyRateCents(totalCents, rate);
    }
    case 'flat': {
      return applyRateCents(totalCents, rule.ratePct);
    }
  }
}

export function calculatePerOrderFeeCents(
  rate: EbayFeeRate,
  totalCents: number,
): number {
  if (rate.perOrderFee === 'none') return 0;

  if (rate.perOrderFee === 'sneakers') {
    const threshold =
      rate.rule.kind === 'sneakers' ? rate.rule.thresholdCents : 15_000;
    return totalCents >= threshold ? 0 : calculateStandardPerOrderFee(totalCents);
  }

  return calculateStandardPerOrderFee(totalCents);
}

function calculateStandardPerOrderFee(totalCents: number): number {
  return totalCents <= STANDARD_PER_ORDER_FEE.atOrBelowCents
    ? STANDARD_PER_ORDER_FEE.lowCents
    : STANDARD_PER_ORDER_FEE.highCents;
}

function isNonStoreCategory(
  category: CategoryKey,
): category is NonStoreCategoryKey {
  return Object.prototype.hasOwnProperty.call(NON_STORE_RATES, category);
}

function resolveRate(
  category: CategoryKey,
  hasStore: boolean,
): { rate: EbayFeeRate; storeFallback: boolean } {
  const nonStoreRate = isNonStoreCategory(category)
    ? NON_STORE_RATES[category]
    : undefined;
  const storeRate = hasStore ? STORE_RATES[category] : undefined;

  if (storeRate) return { rate: storeRate, storeFallback: false };
  if (nonStoreRate) {
    return { rate: nonStoreRate, storeFallback: hasStore };
  }

  throw new RangeError(
    'This category requires an eBay Store subscription and has no non-Store rate.',
  );
}

export function calculateEbayFees(input: EbayFeeInput): EbayFeeResult {
  const itemPriceCents = input.itemPriceCents;
  assertCents('itemPriceCents', itemPriceCents);
  if (itemPriceCents <= 0) {
    throw new RangeError('itemPriceCents must be greater than 0.');
  }

  const shippingChargedCents = input.shippingChargedCents ?? 0;
  const salesTaxCents = input.salesTaxCents ?? 0;
  const shippingCostCents = input.shippingCostCents ?? 0;
  const itemCostCents = input.itemCostCents ?? 0;
  const otherListingFeesCents = input.otherListingFeesCents ?? 0;
  const promotedPct = input.promotedPct ?? 0;

  assertCents('shippingChargedCents', shippingChargedCents);
  assertCents('salesTaxCents', salesTaxCents);
  assertCents('shippingCostCents', shippingCostCents);
  assertCents('itemCostCents', itemCostCents);
  assertCents('otherListingFeesCents', otherListingFeesCents);

  if (
    typeof promotedPct !== 'number' ||
    !Number.isFinite(promotedPct) ||
    promotedPct < 0 ||
    promotedPct > 100
  ) {
    throw new RangeError('promotedPct must be between 0 and 100.');
  }

  const promotedBasisPointsExact = promotedPct * 100;
  const promotedBasisPoints = Math.round(promotedBasisPointsExact);
  if (Math.abs(promotedBasisPointsExact - promotedBasisPoints) > 1e-7) {
    throw new RangeError(
      'promotedPct supports at most two decimal places.',
    );
  }

  const hasStore = input.hasStore ?? false;
  if (typeof hasStore !== 'boolean') {
    throw new RangeError('hasStore must be a boolean.');
  }

  const category = input.category ?? 'most_categories';
  if (
    typeof category !== 'string' ||
    (!isNonStoreCategory(category) &&
      !Object.prototype.hasOwnProperty.call(STORE_RATES, category))
  ) {
    throw new RangeError('Unknown eBay fee category.');
  }

  const { rate, storeFallback } = resolveRate(category, hasStore);

  // 1. 成交总额 = 商品价 + 卖家收取的运费 + 销售税。
  const totalCents =
    itemPriceCents + shippingChargedCents + salesTaxCents;

  if (
    !Number.isSafeInteger(totalCents) ||
    totalCents > Math.floor(Number.MAX_SAFE_INTEGER / 10_000)
  ) {
    throw new RangeError('Sale total is too large to calculate safely.');
  }

  // 2. FVF 以成交总额为基数。
  //    本期只算单件订单；多件订单应逐件计算 FVF 后相加。
  const fvfCents = calculateFvfCents(totalCents, rate.rule);

  // 3. 每单费按订单收一次，不按件。
  const perOrderFeeCents = calculatePerOrderFeeCents(rate, totalCents);

  // 4. 推广广告费按成交总额的百分比，百分比先转为万分之一整数。
  const adFeeCents = divideByTenThousandHalfUp(
    totalCents * promotedBasisPoints,
  );

  // 5. eBay 扣费合计（不含销售税回流，也不含卖家的成本）。
  const feeTotalCents = fvfCents + perOrderFeeCents + adFeeCents;

  // 6. 销售税不是卖家收入：eBay 扣完费用后会把代收的销售税拿走。
  const payoutCents = totalCents - feeTotalCents - salesTaxCents;

  // 7. 再扣卖家自己的成本。
  const netProfitCents =
    payoutCents - shippingCostCents - itemCostCents - otherListingFeesCents;

  // 8. 有效费率 = eBay 费用合计 / 成交总额。
  const feeRatePct =
    totalCents > 0 ? roundPercent((feeTotalCents / totalCents) * 100) : 0;

  const perOrderFeeWaived =
    rate.perOrderFee === 'sneakers' && perOrderFeeCents === 0;

  return {
    totalCents,
    fvfCents,
    perOrderFeeCents,
    adFeeCents,
    feeTotalCents,
    salesTaxCents,
    payoutCents,
    shippingCostCents,
    itemCostCents,
    otherListingFeesCents,
    netProfitCents,
    feeRatePct,

    category,
    categoryLabel: rate.label,
    rateDescription: describeFeeRule(rate.rule),
    hasStore,
    storeFallback,
    storeFallbackNotice: storeFallback ? STORE_FALLBACK_NOTICE : null,
    perOrderFeeWaived,
    effectiveDate: rate.effectiveDate,

    formatted: {
      total: formatCents(totalCents),
      fvf: formatCents(fvfCents),
      perOrderFee: formatCents(perOrderFeeCents),
      adFee: formatCents(adFeeCents),
      feeTotal: formatCents(feeTotalCents),
      salesTax: formatCents(salesTaxCents),
      payout: formatCents(payoutCents),
      shippingCost: formatCents(shippingCostCents),
      itemCost: formatCents(itemCostCents),
      otherListingFees: formatCents(otherListingFeesCents),
      netProfit: formatCents(netProfitCents),
      feeRate: formatPercent(feeRatePct),
    },
  };
}

const USD_FORMATTER = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatCents(cents: number): string {
  if (!Number.isSafeInteger(cents)) {
    throw new RangeError('formatCents expects an integer number of cents.');
  }
  return USD_FORMATTER.format(cents / 100);
}

export function formatPercent(value: number): string {
  return `${value.toFixed(2)}%`;
}

/**
 * 把用户输入的美元字符串安全转成整数分。
 * 支持 "1,234.56"、"$1234.5"、".99"；拒绝负数、超过两位小数和空值。
 * 可选字段的空字符串由调用方判断。
 */
export function parseDollarInput(raw: string): number | null {
  const value = raw.trim().replace(/^\$/, '');
  const hasGroupingCommas = value.includes(',');
  const pattern = hasGroupingCommas
    ? /^\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?$/
    : /^(?:\d+|\d*\.\d{1,2})$/;

  if (!pattern.test(value)) return null;

  const cleaned = value.replace(/,/g, '');
  const [wholePart, fractionPart = ''] = cleaned.split('.');
  const cents =
    Number(wholePart || '0') * 100 +
    Number(`${fractionPart}00`.slice(0, 2));

  return Number.isSafeInteger(cents) ? cents : null;
}
