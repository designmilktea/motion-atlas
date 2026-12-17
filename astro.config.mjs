// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { VISUALS } from './src/lib/visuals.data.ts';

// 部署網址：GitHub Pages 的專案頁 https://<帳號>.github.io/<repo>/
// 之後若綁自己的網域，只要改 SITE、把 BASE 設成 '/'
const SITE = process.env.SITE ?? 'https://designmilktea.github.io';
const BASE = process.env.BASE ?? '/motion-atlas';

export default defineConfig({
  site: SITE,
  base: BASE,
  trailingSlash: 'always',
  // 視覺拆解是 public/ 裡的靜態頁，sitemap 不會自動收錄，這裡補上
  integrations: [sitemap({ customPages: VISUALS.map((v) => `${SITE}${BASE}/visuals/${v.slug}/`) })],
  markdown: {
    syntaxHighlight: false, // 維持 Ollama 設計系統的純黑白程式碼樣式
  },
});
