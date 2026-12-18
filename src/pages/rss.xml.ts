import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { SITE } from '@/config/site';
import { getLocalizedCollection } from '@/utils/content';

export async function GET(context: APIContext) {
  const posts = await getLocalizedCollection('writing', 'zh');
  return rss({
    title: SITE.title.zh,
    description: SITE.description.zh,
    site: context.site ?? SITE.url,
    trailingSlash: false,
    items: posts.map((item) => ({
      title: item.entry.data.title,
      pubDate: item.entry.data.date,
      description: item.entry.data.excerpt,
      link: `/writing/${item.slug}`,
      categories: item.entry.data.tags,
    })),
    customData: '<language>zh-CN</language>',
  });
}
