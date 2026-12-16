// 拆解文章的資料結構。每篇 = src/content/cases/<slug>.md（front matter + 筆記）
// 欄位漏填或格式錯誤，npm run build 會直接報錯，不會上線
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const cases = defineCollection({
  loader: glob({ pattern: '[^_]*.md', base: './src/content/cases' }),
  schema: z.object({
    site: z.string(),                       // 顯示用網域，例：kusumusubi.jp
    url: z.union([z.string().url(), z.literal('')]).default(''), // 原網站；私人網站留空＝不顯示連結
    title: z.string(),                      // 這篇的一句話標題
    date: z.coerce.date(),                  // 分析日期，用於排序與 RSS
    builtWith: z.string(),                  // 原站的建置方式
    architecture: z.string(),               // 動畫的組織方式（比較表用）
    kitName: z.string(),                    // 重構範本名稱
    tags: z.array(z.string()).min(1),       // 技術標籤（篩選用）
    techniques: z.array(z.string()).min(1), // 技法（技法索引用，同一技法請用相同寫法）
    stats: z.array(z.object({ label: z.string(), value: z.string() })).min(1).max(3),
    snippet: z.string(),                    // 核心寫法
    draft: z.boolean().default(false),      // true = 不上線
  }),
});

// 學習心得：拆解之外的反思文章。每篇 = src/content/essays/<slug>.md
const essays = defineCollection({
  loader: glob({ pattern: '[^_]*.md', base: './src/content/essays' }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),                    // 卡片摘要與搜尋引擎描述
    date: z.coerce.date(),
    kind: z.string().default('學習心得'),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
  }),
});

export const collections = { cases, essays };
