// 視覺拆解的登記資料（純資料、不 import 任何東西，astro.config.mjs 也會讀這個檔產生 sitemap）
// 每篇是一個獨立的 HTML 頁面，放在 public/visuals/<slug>/（入口 index.html、圖片在 img/）

export interface Visual {
  slug: string;     // = public/visuals/<slug>/
  site: string;     // 顯示用網域
  url: string;      // 原網站
  title: string;    // 一句話標題
  summary: string;  // 卡片摘要、RSS 描述
  date: string;     // 分析日期 YYYY-MM-DD
  tags: string[];   // 版面／體驗手法
  cover: string;    // 封面圖，相對於該篇資料夾
}

export const VISUALS: Visual[] = [
  {
    slug: 'kindai-graffiti',
    site: 'kindai-graffiti.kindai.ac.jp',
    url: 'https://kindai-graffiti.kindai.ac.jp/',
    title: '把大學招生簡章，做成一本街頭文化雜誌',
    summary: '近畿大學招生網站 KINDAI GRAFFITI 的排版與閱讀體驗拆解：定位、資訊架構、首頁閱讀流程、色彩字體與版面手法、時間割頁拆解，每段文字旁都附上網站實際截圖與標註框。',
    date: '2026-12-16',
    tags: ['雜誌式版面', '大小大節奏', '色彩分類導覽', '圖片即內容', '延遲載入'],
    cover: 'img/hero.jpg',
  },
];
