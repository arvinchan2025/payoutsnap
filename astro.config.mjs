import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

const is404Page = (url) => {
  const { pathname } = new URL(url);
  return (
    pathname === '/404' ||
    pathname === '/404/' ||
    pathname === '/404.html'
  );
};

export default defineConfig({
  site: 'https://payoutsnap.com',
  // 全站 URL 统一带尾斜杠，canonical、内链、sitemap 保持一致。
  trailingSlash: 'always',
  integrations: [
    sitemap({
      filter: (page) => !is404Page(page),
    }),
  ],
  build: {
    format: 'directory',
  },
});
