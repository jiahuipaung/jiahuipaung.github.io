import { UI, type Lang } from './ui';

export function getUI(lang: Lang) {
  return UI[lang];
}

export function normalizePathname(pathname: string): string {
  if (!pathname) return '/';
  const clean = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
  return clean || '/';
}

export function localePath(lang: Lang, path: string): string {
  const clean = normalizePathname(path.startsWith('/') ? path : `/${path}`);
  if (lang === 'zh') {
    return clean;
  }
  if (clean === '/') {
    return '/en';
  }
  return `/en${clean}`;
}

export function switchLocalePath(pathname: string, targetLang: Lang): string {
  const normalized = normalizePathname(pathname);
  const isEn = normalized === '/en' || normalized.startsWith('/en/');
  const basePath = isEn ? normalized.slice(3) || '/' : normalized || '/';
  return localePath(targetLang, basePath);
}

export function formatDate(date: Date, lang: Lang): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  if (lang === 'zh') {
    return `${year}-${month}-${day}`;
  }
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    timeZone: 'UTC',
  });
}
