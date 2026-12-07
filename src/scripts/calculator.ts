import {
  calculateEbayFees,
  formatCents,
  parseDollarInput,
} from '../lib/calc-ebay';
import type { CategoryKey } from '../data/ebay-fees-us';

function byId<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing calculator element #${id}`);
  return element as T;
}

function bySelector<T extends Element>(
  root: ParentNode,
  selector: string,
): T {
  const element = root.querySelector(selector);
  if (!element) throw new Error(`Missing calculator element ${selector}`);
  return element as T;
}

const form = document.querySelector<HTMLFormElement>('#fee-calculator');

if (form) {
  init(form);
}

function init(root: HTMLFormElement): void {
  const itemPriceInput = byId<HTMLInputElement>('item-price');
  const shippingChargedInput = byId<HTMLInputElement>('shipping-charged');
  const salesTaxInput = byId<HTMLInputElement>('sales-tax');
  const itemCostInput = byId<HTMLInputElement>('item-cost');
  const shippingCostInput = byId<HTMLInputElement>('shipping-cost');
  const otherListingFeesInput = byId<HTMLInputElement>('other-listing-fees');
  const promotedInput = byId<HTMLInputElement>('promoted-pct');
  const storeToggle = byId<HTMLInputElement>('has-store');
  const nonStoreSelect = byId<HTMLSelectElement>('category-nonstore');
  const storeSelect = byId<HTMLSelectElement>('category-store');
  const nonStoreField = bySelector<HTMLElement>(
    root,
    '[data-category-field="nonstore"]',
  );
  const storeField = bySelector<HTMLElement>(
    root,
    '[data-category-field="store"]',
  );
  const categoryHelp = bySelector<HTMLElement>(
    root,
    '[data-category-help]',
  );
  const errorBox = bySelector<HTMLElement>(root, '[data-form-error]');
  const resultElements = new Map<string, HTMLElement>();

  document
    .querySelectorAll<HTMLElement>('[data-result]')
    .forEach((element) => {
      const key = element.dataset.result;
      if (key) resultElements.set(key, element);
    });

  function setResult(key: string, value: string): void {
    const element = resultElements.get(key);
    if (element) element.textContent = value;
  }

  function minus(cents: number, formatted: string): string {
    return cents > 0 ? `−${formatted}` : formatted;
  }

  function hideError(): void {
    errorBox.hidden = true;
    errorBox.textContent = '';
  }

  function showError(message: string): void {
    errorBox.hidden = false;
    errorBox.textContent = message;
  }

  function clearResults(): void {
    const amountKeys = [
      'payout',
      'total',
      'fee-total',
      'fee-rate',
      'fvf',
      'per-order',
      'ad-fee',
      'sales-tax',
      'net-profit',
      'rate-description',
    ];

    for (const key of amountKeys) setResult(key, '—');
    setResult('per-order-note', '');
    setResult('cost-note', '');

    const warning = resultElements.get('store-warning');
    if (warning) {
      warning.hidden = true;
      warning.textContent = '';
    }
  }

  function readMoney(
    input: HTMLInputElement,
    label: string,
    required: boolean,
    problems: string[],
  ): number | null {
    const raw = input.value.trim();

    if (!raw) {
      if (!required) return 0;
      input.setAttribute('aria-invalid', 'true');
      problems.push(`Enter a valid ${label} in dollars, like 19.99.`);
      return null;
    }

    const cents = parseDollarInput(raw);
    if (cents === null) {
      input.setAttribute('aria-invalid', 'true');
      problems.push(`Enter a valid ${label} in dollars, like 19.99.`);
      return null;
    }

    return cents;
  }

  function readPromotedPct(problems: string[]): number {
    const raw = promotedInput.value.trim();
    if (!raw) return 0;

    const value = Number(raw);
    if (
      !/^(?:\d+|\d*\.\d{1,2})$/.test(raw) ||
      !Number.isFinite(value) ||
      value < 0 ||
      value > 100
    ) {
      promotedInput.setAttribute('aria-invalid', 'true');
      problems.push('Promoted listings must be a percentage from 0 to 100.');
      return 0;
    }

    return value;
  }

  function hasOption(select: HTMLSelectElement, value: string): boolean {
    return Array.from(select.options).some(
      (option) => option.value === value,
    );
  }

  function syncCategoryFields(): void {
    const usingStore = storeToggle.checked;

    nonStoreField.hidden = usingStore;
    storeField.hidden = !usingStore;
    nonStoreSelect.disabled = usingStore;
    storeSelect.disabled = !usingStore;

    categoryHelp.textContent = usingStore
      ? 'Store rates apply. Categories without a separate Store rate use the non-Store rate and show a warning.'
      : 'Individual seller rates apply. Turn on the Store toggle to use Store rates.';
  }

  function swapCategoryOnStoreChange(): void {
    const usingStore = storeToggle.checked;
    const from = usingStore ? nonStoreSelect : storeSelect;
    const to = usingStore ? storeSelect : nonStoreSelect;
    let nextValue = from.value;

    if (!hasOption(to, nextValue)) {
      if (
        nextValue === 'trading_cards_collectibles' &&
        hasOption(to, 'trading_cards')
      ) {
        nextValue = 'trading_cards';
      } else if (
        nextValue === 'trading_cards' &&
        hasOption(to, 'trading_cards_collectibles')
      ) {
        nextValue = 'trading_cards_collectibles';
      } else {
        nextValue = 'most_categories';
      }
    }

    to.value = nextValue;
  }

  function recalculate(): void {
    hideError();

    for (const input of [
      itemPriceInput,
      shippingChargedInput,
      salesTaxInput,
      itemCostInput,
      shippingCostInput,
      otherListingFeesInput,
      promotedInput,
    ]) {
      input.removeAttribute('aria-invalid');
    }

    const problems: string[] = [];

    const itemPriceCents = readMoney(
      itemPriceInput,
      'item price',
      true,
      problems,
    );
    const shippingChargedCents = readMoney(
      shippingChargedInput,
      'shipping amount',
      false,
      problems,
    );
    const salesTaxCents = readMoney(
      salesTaxInput,
      'sales tax amount',
      false,
      problems,
    );
    const itemCostCents = readMoney(
      itemCostInput,
      'item cost',
      false,
      problems,
    );
    const shippingCostCents = readMoney(
      shippingCostInput,
      'shipping cost',
      false,
      problems,
    );
    const otherListingFeesCents = readMoney(
      otherListingFeesInput,
      'other listing fees',
      false,
      problems,
    );
    const promotedPct = readPromotedPct(problems);

    if (problems.length > 0 || itemPriceCents === null) {
      showError(problems[0] ?? 'Check the amounts above.');
      clearResults();
      return;
    }

    const activeSelect = storeToggle.checked
      ? storeSelect
      : nonStoreSelect;
    const result = calculateEbayFees({
      itemPriceCents,
      shippingChargedCents: shippingChargedCents ?? 0,
      salesTaxCents: salesTaxCents ?? 0,
      itemCostCents: itemCostCents ?? 0,
      shippingCostCents: shippingCostCents ?? 0,
      otherListingFeesCents: otherListingFeesCents ?? 0,
      category: activeSelect.value as CategoryKey,
      hasStore: storeToggle.checked,
      promotedPct,
    });

    setResult('payout', result.formatted.payout);
    setResult('total', result.formatted.total);
    setResult('fee-total', result.formatted.feeTotal);
    setResult('fee-rate', result.formatted.feeRate);
    setResult('fvf', minus(result.fvfCents, result.formatted.fvf));
    setResult(
      'per-order',
      minus(result.perOrderFeeCents, result.formatted.perOrderFee),
    );
    setResult('ad-fee', minus(result.adFeeCents, result.formatted.adFee));
    setResult(
      'sales-tax',
      minus(result.salesTaxCents, result.formatted.salesTax),
    );
    setResult('net-profit', result.formatted.netProfit);
    setResult(
      'per-order-note',
      result.perOrderFeeWaived ? 'waived' : '',
    );
    const effectiveRateContext =
      result.hasStore && !result.storeFallback
        ? 'Store rate'
        : 'Non-Store rate';
    setResult(
      'category-context',
      `${result.categoryLabel} · ${effectiveRateContext}`,
    );
    setResult('rate-context', effectiveRateContext);
    setResult('rate-description', result.rateDescription);

    const costTotal =
      result.shippingCostCents +
      result.itemCostCents +
      result.otherListingFeesCents;
    setResult(
      'cost-note',
      costTotal > 0
        ? `After ${formatCents(
            costTotal,
          )} in item, shipping, and other listing costs.`
        : 'No item, shipping, or listing costs added.',
    );

    const warning = resultElements.get('store-warning');
    if (warning) {
      warning.textContent = result.storeFallbackNotice ?? '';
      warning.hidden = !result.storeFallback;
    }
  }

  root.addEventListener('submit', (event) => {
    event.preventDefault();
  });

  root.addEventListener('input', (event) => {
    if (event.target === storeToggle) return;
    recalculate();
  });

  root.addEventListener('change', (event) => {
    if (event.target === storeToggle) {
      swapCategoryOnStoreChange();
      syncCategoryFields();
    }
    recalculate();
  });

  root.addEventListener('reset', () => {
    window.setTimeout(() => {
      syncCategoryFields();
      hideError();
      recalculate();
    }, 0);
  });

  syncCategoryFields();
  recalculate();
}
