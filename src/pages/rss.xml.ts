import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getCases, summaryOf, caseHref, SITE_NAME, SITE_DESC } from '../lib/cases';

export async function GET(context: APIContext) {
  const cases = await getCases();
  return rss({
    title: SITE_NAME,
    description: SITE_DESC,
    site: context.site!,
    items: cases.map((c) => ({
      title: `${c.data.site}：${c.data.title}`,
      description: summaryOf(c),
      pubDate: c.data.date,
      link: caseHref(c),
      categories: c.data.tags,
    })),
    customData: '<language>zh-Hant</language>',
  });
}
