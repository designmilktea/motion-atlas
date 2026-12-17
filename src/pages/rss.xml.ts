import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getCases, getEssays, summaryOf, caseHref, essayHref, SITE_NAME, SITE_DESC } from '../lib/cases';
import { getVisuals, visualHref } from '../lib/visuals';

export async function GET(context: APIContext) {
  const cases = await getCases();
  const essays = await getEssays();
  return rss({
    title: SITE_NAME,
    description: SITE_DESC,
    site: context.site!,
    items: [
      ...cases.map((c) => ({
        title: `${c.data.site}：${c.data.title}`,
        description: summaryOf(c),
        pubDate: c.data.date,
        link: caseHref(c),
        categories: c.data.tags,
      })),
      ...getVisuals().map((v) => ({
        title: `${v.site}：${v.title}`,
        description: v.summary,
        pubDate: new Date(v.date),
        link: visualHref(v),
        categories: ['視覺拆解', ...v.tags],
      })),
      ...essays.map((e) => ({
        title: e.data.title,
        description: e.data.summary,
        pubDate: e.data.date,
        link: essayHref(e),
        categories: e.data.tags,
      })),
    ].sort((a, b) => b.pubDate.getTime() - a.pubDate.getTime()),
    customData: '<language>zh-Hant</language>',
  });
}
