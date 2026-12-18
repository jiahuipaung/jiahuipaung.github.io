import { getCollection, type CollectionEntry } from 'astro:content';
import type { Lang } from '@/i18n/ui';

export type ContentCollectionName = 'writing' | 'projects' | 'life';

export interface LocalizedItem<T extends ContentCollectionName> {
  slug: string;
  entry: CollectionEntry<T>;
  sourceLang: Lang;
  isFallback: boolean;
  hasTranslation: boolean;
  readingMinutes: number;
}

export function parseEntryId(id: string): { lang: Lang; slug: string } {
  const clean = id.replace(/\.(md|mdx)$/, '');
  const parts = clean.split('/');
  if (parts.length >= 2 && (parts[0] === 'zh' || parts[0] === 'en')) {
    return {
      lang: parts[0],
      slug: parts.slice(1).join('/'),
    };
  }
  return { lang: 'zh', slug: clean };
}

export function estimateReadingMinutes(content: string | undefined): number {
  if (!content) return 1;
  const stripped = content
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/[#>*_\-\[\]()]/g, ' ');
  const cjkChars = (stripped.match(/[\u4e00-\u9fff\u3040-\u30ff]/g) || []).length;
  const latinWords = stripped
    .replace(/[\u4e00-\u9fff\u3040-\u30ff]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  const minutes = Math.ceil(cjkChars / 380 + latinWords / 200);
  return Math.max(1, minutes);
}

export async function getLocalizedCollection<T extends ContentCollectionName>(
  collection: T,
  lang: Lang,
): Promise<LocalizedItem<T>[]> {
  const raw = await getCollection(collection, ({ data }) => !data.draft);

  const grouped = new Map<string, Partial<Record<Lang, CollectionEntry<T>>>>();
  for (const entry of raw) {
    const { lang: entryLang, slug } = parseEntryId(entry.id);
    const existing = grouped.get(slug) ?? {};
    existing[entryLang] = entry;
    grouped.set(slug, existing);
  }

  const fallbackLang: Lang = lang === 'zh' ? 'en' : 'zh';
  const items: LocalizedItem<T>[] = [];

  for (const [slug, variants] of grouped.entries()) {
    const preferred = variants[lang];
    const fallback = variants[fallbackLang];
    const chosen = preferred ?? fallback;
    if (!chosen) continue;

    items.push({
      slug,
      entry: chosen,
      sourceLang: preferred ? lang : fallbackLang,
      isFallback: !preferred,
      hasTranslation: Boolean(variants.zh && variants.en),
      readingMinutes: estimateReadingMinutes(chosen.body),
    });
  }

  if (collection === 'projects') {
    items.sort((a, b) => {
      const aData = a.entry.data as CollectionEntry<'projects'>['data'];
      const bData = b.entry.data as CollectionEntry<'projects'>['data'];
      if (aData.featured !== bData.featured) return aData.featured ? -1 : 1;
      return aData.order - bData.order;
    });
  } else {
    items.sort((a, b) => {
      const aDate = (a.entry.data as { date: Date }).date.getTime();
      const bDate = (b.entry.data as { date: Date }).date.getTime();
      return bDate - aDate;
    });
  }

  return items;
}

