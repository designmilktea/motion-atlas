// 視覺拆解：閱讀體驗、閱讀流程、體驗架構與視覺排版的拆解
// 每篇是一個獨立的 HTML 頁面，放在 public/visuals/<slug>/（入口 index.html、圖片在 img/）
// 這裡只登記首頁卡片、RSS、sitemap 需要的資料；累積幾篇、格式穩定後再整理成統一版型
import { href } from './cases';
import { VISUALS, type Visual } from './visuals.data';

export type { Visual };

/** 新的在前 */
export const getVisuals = (): Visual[] => [...VISUALS].sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
export const visualHref = (v: Visual) => href(`visuals/${v.slug}/`);
export const visualCover = (v: Visual) => href(`visuals/${v.slug}/${v.cover}`);
