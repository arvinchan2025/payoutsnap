import type {
  EbayFeeRate,
  FeeRule,
} from '../data/ebay-fees-us';

const thresholdFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

export function formatRateThreshold(cents: number): string {
  return thresholdFormatter.format(cents / 100);
}

export function formatRatePct(value: number): string {
  return `${value}%`;
}

/** 把费率规则描述成人类可读的一句话，供表格和结果卡共用。 */
export function describeFeeRule(rule: FeeRule): string {
  switch (rule.kind) {
    case 'tiered': {
      const parts: string[] = [];
      let lower = 0;

      rule.tiers.forEach((tier, index) => {
        if (tier.upToCents === null) {
          parts.push(
            `${formatRatePct(tier.ratePct)} above ${formatRateThreshold(
              lower,
            )}`,
          );
          return;
        }

        if (index === 0) {
          parts.push(
            `${formatRatePct(
              tier.ratePct,
            )} on the first ${formatRateThreshold(tier.upToCents)}`,
          );
        } else {
          parts.push(
            `${formatRatePct(
              tier.ratePct,
            )} from ${formatRateThreshold(
              lower,
            )} to ${formatRateThreshold(tier.upToCents)}`,
          );
        }
        lower = tier.upToCents;
      });

      return parts.join('; ');
    }
    case 'whole':
      return `${formatRatePct(rule.atOrBelowRatePct)} up to ${formatRateThreshold(
        rule.thresholdCents,
      )}; ${formatRatePct(rule.aboveRatePct)} above ${formatRateThreshold(
        rule.thresholdCents,
      )} (whole amount)`;
    case 'sneakers':
      return `${formatRatePct(
        rule.atOrAboveRatePct,
      )} at ${formatRateThreshold(
        rule.thresholdCents,
      )}+; ${formatRatePct(
        rule.belowThresholdRatePct,
      )} below ${formatRateThreshold(rule.thresholdCents)}`;
    case 'flat':
      return formatRatePct(rule.ratePct);
  }
}

export function describePerOrderFee(rate: EbayFeeRate): string {
  if (rate.perOrderFee === 'none') return 'None';
  if (rate.perOrderFee === 'sneakers' && rate.rule.kind === 'sneakers') {
    const threshold = formatRateThreshold(rate.rule.thresholdCents);
    return `None at ${threshold}+; standard below ${threshold}`;
  }
  return '$0.30 or $0.40';
}
