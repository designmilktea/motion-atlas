// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// 部署網址：GitHub Pages 的專案頁 https://<帳號>.github.io/<repo>/
// 之後若綁自己的網域，只要改 SITE、把 BASE 設成 '/'
const SITE = process.env.SITE ?? 'https://designmilktea.github.io';
const BASE = process.env.BASE ?? '/motion-atlas';

export default defineConfig({
  site: SITE,
  base: BASE,
  trailingSlash: 'always',
  integrations: [sitemap()],
  markdown: {
    syntaxHighlight: false, // 維持 Ollama 設計系統的純黑白程式碼樣式
  },
});
