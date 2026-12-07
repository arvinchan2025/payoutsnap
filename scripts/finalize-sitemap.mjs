import {
  readFile,
  readdir,
  unlink,
  writeFile,
} from 'node:fs/promises';
import { join } from 'node:path';

const DIST = 'dist';
const ORIGIN = 'https://payoutsnap.com';
const ALLOWED_PATHS = new Set([
  '/',
  '/ebay-fee-calculator/',
  '/about/',
  '/privacy/',
  '/terms/',
]);

const files = await readdir(DIST);
const chunks = files.filter((file) => /^sitemap-\d+\.xml$/.test(file));

if (chunks.length !== 1) {
  throw new Error(
    `Expected one @astrojs/sitemap chunk, found ${chunks.length}: ${chunks.join(', ')}`,
  );
}

const chunkPath = join(DIST, chunks[0]);
const xml = await readFile(chunkPath, 'utf8');
const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
  (match) => match[1],
);

if (locs.length !== ALLOWED_PATHS.size) {
  throw new Error(
    `Expected ${ALLOWED_PATHS.size} sitemap URLs, found ${locs.length}: ${locs.join(', ')}`,
  );
}

const seen = new Set();

for (const loc of locs) {
  let url;
  try {
    url = new URL(loc);
  } catch {
    throw new Error(`Invalid sitemap URL: ${loc}`);
  }

  if (url.origin !== ORIGIN) {
    throw new Error(`Sitemap URL has the wrong origin: ${loc}`);
  }
  if (!url.pathname.endsWith('/')) {
    throw new Error(`Sitemap URL must end with "/": ${loc}`);
  }
  if (url.pathname.includes('404')) {
    throw new Error(`404 page must not enter the sitemap: ${loc}`);
  }
  if (url.search || url.hash) {
    throw new Error(`Sitemap URL must not have query/hash: ${loc}`);
  }
  if (!ALLOWED_PATHS.has(url.pathname)) {
    throw new Error(`Unexpected page in sitemap: ${loc}`);
  }
  if (seen.has(url.pathname)) {
    throw new Error(`Duplicate page in sitemap: ${loc}`);
  }
  seen.add(url.pathname);
}

for (const path of ALLOWED_PATHS) {
  if (!seen.has(path)) {
    throw new Error(`Required page missing from sitemap: ${path}`);
  }
}

await writeFile(join(DIST, 'sitemap.xml'), xml, 'utf8');

for (const file of files) {
  if (/^sitemap-(?:index|\d+)\.xml$/.test(file)) {
    await unlink(join(DIST, file));
  }
}

console.log(
  `sitemap.xml finalized (${locs.length} URLs): ${locs.join(', ')}`,
);
