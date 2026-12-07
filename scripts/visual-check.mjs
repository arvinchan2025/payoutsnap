import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const BASE = process.env.PREVIEW_URL ?? 'http://127.0.0.1:8787';
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const OUT = '.screenshots';

await mkdir(OUT, { recursive: true });

const browser = await chromium.launch({
  executablePath: CHROME,
  headless: true,
});

const problems = [];
const consoleErrors = [];

async function newPage(width, height) {
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: 1,
  });

  // Do not let local visual checks report fake visits to pvuv.ai.
  await page.route(/pvuv\.ai/, (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/javascript',
      body: '',
    }),
  );

  page.on('console', (message) => {
    if (message.type() === 'error') {
      consoleErrors.push(message.text());
    }
  });
  page.on('pageerror', (error) => {
    consoleErrors.push(error.message);
  });
  page.on('response', (response) => {
    if (response.url().startsWith(BASE) && response.status() >= 400) {
      problems.push(`${response.status()} ${response.url()}`);
    }
  });

  return page;
}

async function auditPage(path, name, width, height, selectors = []) {
  const page = await newPage(width, height);
  const response = await page.goto(`${BASE}${path}`, {
    waitUntil: 'networkidle',
  });

  if (!response || response.status() !== 200) {
    problems.push(`${path} returned ${response?.status()}`);
  }

  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    h1Count: document.querySelectorAll('h1').length,
    h1: Array.from(document.querySelectorAll('h1'))
      .map((element) => element.textContent.trim().replace(/\s+/g, ' '))
      .join(' | '),
    title: document.title,
    brokenImages: Array.from(document.images)
      .filter((image) => !image.complete || image.naturalWidth === 0)
      .map((image) => image.src),
  }));

  if (metrics.scrollWidth > metrics.innerWidth + 1) {
    problems.push(
      `${path} @${width}px overflows: ${metrics.scrollWidth}px > ${metrics.innerWidth}px`,
    );
  }
  if (metrics.h1Count !== 1) {
    problems.push(`${path} @${width}px has ${metrics.h1Count} H1 elements`);
  }
  if (metrics.brokenImages.length > 0) {
    problems.push(
      `${path} has broken images: ${metrics.brokenImages.join(', ')}`,
    );
  }

  const skipLink = await page.evaluate(() => {
    const element = document.querySelector('.skip-link');
    if (!element) return null;
    const rect = element.getBoundingClientRect();
    return { bottom: rect.bottom, top: rect.top };
  });
  if (!skipLink) {
    problems.push(`${path} is missing the skip link.`);
  } else if (skipLink.bottom > 0) {
    problems.push(`${path} shows the skip link at rest (${skipLink.bottom}px).`);
  }

  if (name === 'home') {
    const heroCta = await page.evaluate(() => {
      const element = document.querySelector('.hub-entry .button-primary');
      if (!element) return null;
      const rect = element.getBoundingClientRect();
      return { top: rect.top, bottom: rect.bottom };
    });
    if (!heroCta) {
      problems.push('Homepage is missing the primary hero CTA.');
    } else if (heroCta.bottom > height) {
      problems.push(
        `Primary hero CTA is below the ${width}×${height} first viewport.`,
      );
    } else {
      console.log(
        `[home ${width}px] primary hero CTA visible at ${Math.round(
          heroCta.top,
        )}–${Math.round(heroCta.bottom)}px`,
      );
    }
  }

  console.log(
    `[${name} ${width}px] ${metrics.title} | H1: ${metrics.h1} | scroll ${metrics.scrollWidth}/${metrics.innerWidth}`,
  );

  await page.screenshot({
    path: `${OUT}/${name}-${width}-top.png`,
    fullPage: false,
  });

  for (const selector of selectors) {
    const section = page.locator(selector);
    if (await section.count()) {
      await section.screenshot({
        path: `${OUT}/${name}-${width}-${selector.replace(/[^a-z0-9]+/gi, '')}.png`,
      });
    }
  }

  if (name === 'home') {
    await page.locator('.hub-entry').scrollIntoViewIfNeeded();
    await page.screenshot({
      path: `${OUT}/home-${width}-viewport-entry.png`,
      fullPage: false,
    });
  }

  return page;
}

for (const [path, name] of [
  ['/', 'home'],
  ['/ebay-fee-calculator/', 'ebay-fee-calculator'],
  ['/about/', 'about'],
  ['/privacy/', 'privacy'],
  ['/terms/', 'terms'],
]) {
  for (const [width, height] of [
    [1440, 1000],
    [375, 812],
  ]) {
    const page = await auditPage(
      path,
      name,
      width,
      height,
      name === 'home' ? ['.hub-entry'] : [],
    );
    await page.close();
  }
}

// Functional checks on the production build.
const page = await newPage(1440, 1000);
await page.goto(`${BASE}/ebay-fee-calculator/`, { waitUntil: 'networkidle' });

const payout = () =>
  page.locator('[data-result="payout"]').first().textContent();

async function expectText(label, actual, expected) {
  const trimmed = (actual ?? '').trim();
  if (trimmed !== expected) {
    problems.push(`${label}: expected "${expected}", got "${trimmed}"`);
  } else {
    console.log(`[calculator] ${label}: ${trimmed}`);
  }
}

await expectText('initial payout', await payout(), '$86.00');

await page.fill('#item-price', '100');
await page.fill('#shipping-charged', '10');
await page.fill('#sales-tax', '9.10');
await page.fill('#shipping-cost', '7');
await page.fill('#item-cost', '40');
await page.fill('#other-listing-fees', '1.50');
await page.waitForTimeout(80);

await expectText('payout with shipping, tax, and costs', await payout(), '$93.40');
await expectText(
  'net profit',
  await page.locator('[data-result="net-profit"]').textContent(),
  '$44.90',
);
await expectText(
  'fee rate',
  await page.locator('[data-result="fee-rate"]').textContent(),
  '13.94%',
);
await expectText(
  'sales tax row',
  await page.locator('[data-result="sales-tax"]').textContent(),
  '−$9.10',
);

await page.check('#has-store');
await page.fill('#item-price', '1000');
await page.fill('#shipping-charged', '0');
await page.fill('#sales-tax', '0');
await page.fill('#shipping-cost', '0');
await page.fill('#item-cost', '0');
await page.fill('#other-listing-fees', '0');
await page.waitForTimeout(80);
await expectText('Store rate payout', await payout(), '$872.60');

await page.selectOption('#category-store', 'bullion');
await page.waitForTimeout(80);
await expectText('Store fallback payout', await payout(), '$863.60');
if (!(await page.locator('[data-result="store-warning"]').isVisible())) {
  problems.push('Store fallback warning is not visible for bullion.');
} else {
  console.log('[calculator] Store fallback warning visible');
}
const fallbackContext = (
  await page.locator('[data-result="category-context"]').textContent()
)?.trim();
if (!fallbackContext?.includes('Non-Store rate')) {
  problems.push(
    `Store fallback context should say Non-Store rate, got "${fallbackContext}".`,
  );
} else {
  console.log(`[calculator] Store fallback context: ${fallbackContext}`);
}

await page.fill('#item-price', '-5');
await page.waitForTimeout(80);
if (!(await page.locator('[data-form-error]').isVisible())) {
  problems.push('Invalid price did not show the form error.');
} else {
  console.log('[calculator] Invalid price shows the form error');
}
await expectText('payout while invalid', await payout(), '—');

await page.click('button[type="reset"]');
await page.waitForTimeout(120);
await expectText('payout after reset', await payout(), '$86.00');
if (await page.locator('#has-store').isChecked()) {
  problems.push('Store toggle did not reset.');
}

await page.screenshot({
  path: `${OUT}/home-desktop-interaction.png`,
  fullPage: false,
});

// Long result values must not overflow the card on mobile.
const mobile = await newPage(375, 812);
await mobile.goto(`${BASE}/ebay-fee-calculator/`, { waitUntil: 'networkidle' });
await mobile.fill('#item-price', '999999.99');
await mobile.fill('#shipping-charged', '12345.67');
await mobile.fill('#sales-tax', '9876.54');
await mobile.fill('#promoted-pct', '12.5');
await mobile.waitForTimeout(100);
const mobileMetrics = await mobile.evaluate(() => ({
  scrollWidth: document.documentElement.scrollWidth,
  innerWidth: window.innerWidth,
  payout: document.querySelector('[data-result="payout"]')?.textContent,
}));
if (mobileMetrics.scrollWidth > mobileMetrics.innerWidth + 1) {
  problems.push(
    `Large values overflow mobile: ${mobileMetrics.scrollWidth}px > ${mobileMetrics.innerWidth}px`,
  );
}
console.log(
  `[calculator 375px] large-value payout ${mobileMetrics.payout?.trim()} | scroll ${mobileMetrics.scrollWidth}/${mobileMetrics.innerWidth}`,
);
await mobile.screenshot({
  path: `${OUT}/home-mobile-large-values.png`,
  fullPage: false,
});

await page.close();
await mobile.close();
await browser.close();

if (consoleErrors.length > 0) {
  console.log('\nConsole errors:');
  for (const error of consoleErrors) console.log(`  - ${error}`);
  process.exitCode = 1;
}

if (problems.length > 0) {
  console.log('\nPROBLEMS:');
  for (const problem of problems) console.log(`  - ${problem}`);
  process.exitCode = 1;
} else if (consoleErrors.length === 0) {
  console.log('\nAll visual and functional checks passed.');
}
