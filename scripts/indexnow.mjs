import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const HOST = 'payoutsnap.com';
const BASE_URL = `https://${HOST}`;
const URL_LIST = [
  `${BASE_URL}/`,
  `${BASE_URL}/ebay-fee-calculator/`,
  `${BASE_URL}/ebay-sales-tax-fees/`,
  `${BASE_URL}/ebay-promoted-listings-calculator/`,
  `${BASE_URL}/ebay-fee-rates-by-category/`,
  `${BASE_URL}/about/`,
  `${BASE_URL}/privacy/`,
  `${BASE_URL}/terms/`,
];
const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow';

const sourcePath = fileURLToPath(
  new URL('../src/data/indexnow.ts', import.meta.url),
);
const source = await readFile(sourcePath, 'utf8');
const keyMatch = source.match(
  /export const INDEXNOW_KEY\s*=\s*['"]([a-f0-9]{32})['"]/,
);

if (!keyMatch) {
  throw new Error('Could not read a 32-character INDEXNOW_KEY from src/data/indexnow.ts');
}

const key = keyMatch[1];
const keyFileUrl = new URL(`../public/${key}.txt`, import.meta.url);
const keyFile = await readFile(keyFileUrl, 'utf8');

if (keyFile !== key && keyFile !== `${key}\n` && keyFile !== `${key}\r\n`) {
  throw new Error(
    `public/${key}.txt must contain only the key (optionally one trailing newline)`,
  );
}

if (URL_LIST.length !== 8) {
  throw new Error(`Expected exactly 8 URLs, found ${URL_LIST.length}`);
}
for (const url of URL_LIST) {
  const parsed = new URL(url);
  if (parsed.origin !== BASE_URL || !parsed.pathname.endsWith('/')) {
    throw new Error(`Invalid trailing-slash site URL: ${url}`);
  }
}

const payload = {
  host: HOST,
  key,
  keyLocation: `${BASE_URL}/${key}.txt`,
  urlList: URL_LIST,
};

console.log('IndexNow payload:');
console.log(JSON.stringify(payload, null, 2));

const response = await fetch(INDEXNOW_ENDPOINT, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json; charset=utf-8',
    'User-Agent': 'PayoutSnap-IndexNow/1.0',
  },
  body: JSON.stringify(payload),
});

const responseBody = await response.text();
console.log(`HTTP status: ${response.status}`);
console.log(`Response body: ${responseBody || '(empty)'}`);

if (!response.ok) {
  console.error(
    `IndexNow submission failed: HTTP ${response.status} ${response.statusText}`,
  );
  process.exitCode = 1;
}
