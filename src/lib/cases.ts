import { getCollection, type CollectionEntry } from 'astro:content';

export type Case = CollectionEntry<'cases'>;

/** 已發佈的文章，新的在前 */
export async function getCases(): Promise<Case[]> {
  const all = await getCollection('cases', (c) => !c.data.draft);
  return all.sort((a, b) => b.data.date.getTime() - a.data.date.getTime() || a.id.localeCompare(b.id));
}

/**
 * 摘要 = 筆記「## 0. 一句話結論」底下的第一段文字（純程式規則，不經 AI）
 * 找不到就讓建置失敗，避免上線一篇沒有摘要的文章
 */
export function summaryOf(c: Case): string {
  const m = (c.body ?? '').match(/^##\s*0\..*\r?\n+([\s\S]*?)(?:\r?\n\s*\r?\n|\r?\n#|$)/m);
  const text = m?.[1]
    ?.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1') // 連結只留文字
    .replace(/[*_`]/g, '')                   // 粗體、斜體、行內程式碼記號
    .replace(/\s*\r?\n\s*/g, ' ')
    .trim();
  if (!text) throw new Error(`「${c.id}.md」缺少「## 0. 一句話結論」底下的第一段文字（摘要來源）`);
  return text;
}

/** 依 base 組出站內網址 */
export function href(path = ''): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return `${base}/${path.replace(/^\//, '')}`;
}

export const caseHref = (c: Case) => href(`cases/${c.id}/`);
export const demoHref = (c: Case) => href(`cases/${c.id}/demo/index.html`);

export type Essay = CollectionEntry<'essays'>;

/** 已發佈的心得，新的在前 */
export async function getEssays(): Promise<Essay[]> {
  const all = await getCollection('essays', (e) => !e.data.draft);
  return all.sort((a, b) => b.data.date.getTime() - a.data.date.getTime() || a.id.localeCompare(b.id));
}
export const essayHref = (e: Essay) => href(`essays/${e.id}/`);

export const SITE_NAME = 'Motion Atlas';
export const SITE_DESC = '網站動畫拆解圖書館：拆解好網站的動畫設計與架構，附可互動的重構示範、時間軸與可直接使用的程式範本。';
