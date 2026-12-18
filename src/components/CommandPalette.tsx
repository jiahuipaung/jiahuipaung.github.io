import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  ArrowRight,
  Moon,
  Languages,
  Rss,
  Copy,
  Check,
  FileText,
  FolderGit2,
  BookOpen,
  User,
  Home,
  X,
} from 'lucide-react';
import type { Lang } from '@/i18n/ui';
import { UI } from '@/i18n/ui';

export interface SearchIndexItem {
  title: string;
  excerpt: string;
  url: string;
  section: 'writing' | 'projects' | 'life' | 'series';
  tags?: string[];
}

interface CommandPaletteProps {
  lang: Lang;
  brand: string;
  switchLangHref: string;
  githubUrl: string;
  email: string;
  fallbackIndex: SearchIndexItem[];
}

interface PaletteEntry {
  id: string;
  label: string;
  sublabel?: string;
  badge?: string;
  group: 'nav' | 'actions' | 'search';
  icon: React.ReactNode;
  onSelect: () => void;
}

interface PagefindResultData {
  url: string;
  meta?: { title?: string };
  excerpt?: string;
}

interface PagefindModule {
  init?: () => Promise<void>;
  search: (query: string) => Promise<{
    results: Array<{ data: () => Promise<PagefindResultData> }>;
  }>;
}

function GitHubIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
    </svg>
  );
}

function normalizeUrl(raw: string): string {
  if (!raw) return '/';
  const cleaned = raw.replace(/\/index\.html$/, '').replace(/\.html$/, '');
  return cleaned.length > 1 && cleaned.endsWith('/') ? cleaned.slice(0, -1) : cleaned || '/';
}

function stripBrandSuffix(title: string, brand: string): string {
  const suffix = ` · ${brand}`;
  return title.endsWith(suffix) ? title.slice(0, -suffix.length) : title;
}

function decodeHtmlExcerpt(html: string): string {
  const plain = html.replace(/<[^>]+>/g, '');
  if (typeof document === 'undefined') return plain;
  const textarea = document.createElement('textarea');
  textarea.innerHTML = plain;
  return textarea.value;
}

function detectSection(url: string): SearchIndexItem['section'] {
  if (url.includes('/writing/series/')) return 'series';
  if (url.includes('/projects')) return 'projects';
  if (url.includes('/life')) return 'life';
  return 'writing';
}

export default function CommandPalette({
  lang,
  brand,
  switchLangHref,
  githubUrl,
  email,
  fallbackIndex,
}: CommandPaletteProps) {
  const ui = UI[lang];
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [pagefindResults, setPagefindResults] = useState<SearchIndexItem[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [usingFallback, setUsingFallback] = useState(false);

  const dialogRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const pagefindRef = useRef<PagefindModule | null>(null);
  const pagefindUnavailableRef = useRef(false);

  const prefix = lang === 'en' ? '/en' : '';

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    const onOpenEvent = () => setOpen(true);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('open-command-palette', onOpenEvent);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('open-command-palette', onOpenEvent);
    };
  }, []);

  useEffect(() => {
    if (open) {
      previousFocusRef.current = document.activeElement as HTMLElement | null;
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 10);
      document.body.style.overflow = 'hidden';
    } else {
      setQuery('');
      setPagefindResults(null);
      document.body.style.overflow = '';
      previousFocusRef.current?.focus();
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  // Perform Pagefind search when available; gracefully fallback to static index in dev mode
  useEffect(() => {
    const trimmed = query.trim();
    if (!open || !trimmed) {
      setPagefindResults(null);
      setSearching(false);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      if (!pagefindRef.current && !pagefindUnavailableRef.current) {
        try {
          const modPath = '/pagefind/pagefind.js';
          const pf = (await import(/* @vite-ignore */ modPath)) as PagefindModule;
          if (pf.init) await pf.init();
          pagefindRef.current = pf;
        } catch {
          pagefindUnavailableRef.current = true;
          setUsingFallback(true);
        }
      }

      if (pagefindRef.current) {
        setSearching(true);
        try {
          const res = await pagefindRef.current.search(trimmed);
          const rawTop = await Promise.all(res.results.slice(0, 12).map((r) => r.data()));
          if (!cancelled) {
            const seen = new Set<string>();
            const cleaned: SearchIndexItem[] = [];
            for (const item of rawTop) {
              const url = normalizeUrl(item.url);
              if (seen.has(url)) continue;
              seen.add(url);
              cleaned.push({
                title: stripBrandSuffix(item.meta?.title || url, brand),
                excerpt: decodeHtmlExcerpt(item.excerpt || ''),
                url,
                section: detectSection(url),
              });
            }
            // Prefer current locale results first when both locales match
            const isEnUrl = (u: string) => u === '/en' || u.startsWith('/en/');
            cleaned.sort((a, b) => {
              const aMatch = lang === 'en' ? isEnUrl(a.url) : !isEnUrl(a.url);
              const bMatch = lang === 'en' ? isEnUrl(b.url) : !isEnUrl(b.url);
              if (aMatch === bMatch) return 0;
              return aMatch ? -1 : 1;
            });
            setPagefindResults(cleaned.slice(0, 8));
          }
        } catch {
          if (!cancelled) {
            setUsingFallback(true);
            setPagefindResults(null);
          }
        } finally {
          if (!cancelled) setSearching(false);
        }
      } else {
        setUsingFallback(true);
      }
    }, 120);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, open, brand, lang]);

  const navigate = (href: string) => {
    setOpen(false);
    window.location.href = href;
  };

  const toggleTheme = () => {
    const isDark = document.documentElement.classList.toggle('dark');
    try {
      localStorage.setItem('theme', isDark ? 'dark' : 'light');
    } catch {}
    window.dispatchEvent(new CustomEvent('theme-changed', { detail: { isDark } }));
    setOpen(false);
  };

  const navEntries: PaletteEntry[] = useMemo(
    () => [
      {
        id: 'nav-home',
        label: ui.nav.home,
        sublabel: prefix || '/',
        group: 'nav',
        icon: <Home className="h-4 w-4" />,
        onSelect: () => navigate(prefix || '/'),
      },
      {
        id: 'nav-writing',
        label: ui.nav.writing,
        sublabel: `${prefix}/writing`,
        group: 'nav',
        icon: <FileText className="h-4 w-4" />,
        onSelect: () => navigate(`${prefix}/writing`),
      },
      {
        id: 'nav-projects',
        label: ui.nav.projects,
        sublabel: `${prefix}/projects`,
        group: 'nav',
        icon: <FolderGit2 className="h-4 w-4" />,
        onSelect: () => navigate(`${prefix}/projects`),
      },
      {
        id: 'nav-life',
        label: ui.nav.life,
        sublabel: `${prefix}/life`,
        group: 'nav',
        icon: <BookOpen className="h-4 w-4" />,
        onSelect: () => navigate(`${prefix}/life`),
      },
      {
        id: 'nav-about',
        label: ui.nav.about,
        sublabel: `${prefix}/about`,
        group: 'nav',
        icon: <User className="h-4 w-4" />,
        onSelect: () => navigate(`${prefix}/about`),
      },
    ],
    [lang, prefix],
  );

  const actionEntries: PaletteEntry[] = useMemo(() => {
    const list: PaletteEntry[] = [
      {
        id: 'act-theme',
        label: ui.cmd.toggleTheme,
        group: 'actions',
        icon: <Moon className="h-4 w-4" />,
        onSelect: toggleTheme,
      },
      {
        id: 'act-lang',
        label: ui.cmd.switchLang,
        sublabel: switchLangHref,
        group: 'actions',
        icon: <Languages className="h-4 w-4" />,
        onSelect: () => navigate(switchLangHref),
      },
      {
        id: 'act-github',
        label: ui.cmd.openGithub,
        sublabel: githubUrl.replace('https://', ''),
        group: 'actions',
        icon: <GitHubIcon />,
        onSelect: () => {
          setOpen(false);
          window.open(githubUrl, '_blank', 'noopener,noreferrer');
        },
      },
      {
        id: 'act-rss',
        label: ui.cmd.openRss,
        sublabel: '/rss.xml',
        group: 'actions',
        icon: <Rss className="h-4 w-4" />,
        onSelect: () => navigate('/rss.xml'),
      },
    ];

    if (email) {
      list.splice(2, 0, {
        id: 'act-email',
        label: copiedEmail ? ui.cmd.copiedEmail : ui.cmd.copyEmail,
        sublabel: email,
        group: 'actions',
        icon: copiedEmail ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />,
        onSelect: async () => {
          try {
            await navigator.clipboard.writeText(email);
            setCopiedEmail(true);
            setTimeout(() => {
              setCopiedEmail(false);
              setOpen(false);
            }, 900);
          } catch {}
        },
      });
    }
    return list;
  }, [lang, switchLangHref, githubUrl, email, copiedEmail]);

  const entries: PaletteEntry[] = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return [...navEntries, ...actionEntries];
    }

    const searchMatches: SearchIndexItem[] =
      pagefindResults !== null
        ? pagefindResults
        : fallbackIndex.filter((item) => {
            const hay = `${item.title} ${item.excerpt} ${(item.tags || []).join(' ')}`.toLowerCase();
            return hay.includes(q);
          });

    const searchEntries: PaletteEntry[] = searchMatches.map((item, idx) => ({
      id: `search-${idx}-${item.url}`,
      label: item.title,
      sublabel: item.excerpt,
      badge: item.section.toUpperCase(),
      group: 'search',
      icon: <FileText className="h-4 w-4" />,
      onSelect: () => navigate(item.url),
    }));

    const matchedCommands = [...navEntries, ...actionEntries].filter((e) =>
      `${e.label} ${e.sublabel || ''}`.toLowerCase().includes(q),
    );

    return [...searchEntries, ...matchedCommands];
  }, [query, pagefindResults, fallbackIndex, navEntries, actionEntries]);

  useEffect(() => {
    setActiveIndex(0);
  }, [entries.length, query]);

  // Keep active item visible inside scrollable results container
  useEffect(() => {
    const activeEl = itemRefs.current[activeIndex];
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  const handleDialogKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Tab' || !dialogRef.current) return;
    const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
      'input, button, [href], [tabindex]:not([tabindex="-1"])',
    );
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const handleInputKeyDown = (e: React.KeyboardEvent) => {
    // Guard Chinese/Japanese/Korean IME composition commits
    if (e.nativeEvent.isComposing || e.key === 'Process') return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => (entries.length ? (i + 1) % entries.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => (entries.length ? (i - 1 + entries.length) % entries.length : 0));
    } else if (e.key === 'Enter' && !searching && entries[activeIndex]) {
      e.preventDefault();
      entries[activeIndex].onSelect();
    }
  };

  if (!open) return null;

  const groupedOrder: Array<{ key: PaletteEntry['group']; title: string }> = [
    { key: 'search', title: ui.cmd.sectionSearch },
    { key: 'nav', title: ui.cmd.sectionNav },
    { key: 'actions', title: ui.cmd.sectionActions },
  ];

  itemRefs.current = [];
  let flatIdx = -1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-4 pt-[12vh] backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette"
      onClick={() => setOpen(false)}
      onKeyDown={handleDialogKeyDown}
    >
      <div
        ref={dialogRef}
        className="w-full max-w-xl overflow-hidden border border-[var(--border-strong)] bg-[var(--surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input */}
        <div className="flex items-center gap-3 border-b border-[var(--border)] px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder={ui.cmd.placeholder}
            className="w-full bg-transparent text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label={ui.cmd.hintClose}
            className="p-1 text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-[52vh] overflow-y-auto py-2">
          {searching && (
            <div className="px-4 py-6 text-center font-mono text-xs text-[var(--ink-muted)]">
              {ui.cmd.searching}
            </div>
          )}

          {!searching && entries.length === 0 && (
            <div className="px-4 py-8 text-center font-mono text-xs text-[var(--ink-muted)]">
              {ui.cmd.noResults}
            </div>
          )}

          {!searching &&
            groupedOrder.map(({ key, title }) => {
              const groupItems = entries.filter((item) => item.group === key);
              if (groupItems.length === 0) return null;
              return (
                <div key={key} className="mb-2 last:mb-0">
                  <div className="px-4 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                    {title}
                  </div>
                  <ul>
                    {groupItems.map((item) => {
                      flatIdx += 1;
                      const currentIdx = flatIdx;
                      const active = currentIdx === activeIndex;
                      return (
                        <li key={item.id}>
                          <button
                            ref={(el) => {
                              itemRefs.current[currentIdx] = el;
                            }}
                            type="button"
                            onMouseEnter={() => setActiveIndex(currentIdx)}
                            onClick={item.onSelect}
                            className={`flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors cursor-pointer ${
                              active
                                ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                                : 'text-[var(--ink)] hover:bg-[var(--surface-muted)]'
                            }`}
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <span
                                className={
                                  active ? 'text-[var(--accent)]' : 'text-[var(--ink-muted)]'
                                }
                              >
                                {item.icon}
                              </span>
                              <div className="min-w-0">
                                <div className="truncate text-sm font-medium">{item.label}</div>
                                {item.sublabel && (
                                  <div className="truncate font-mono text-[11px] text-[var(--ink-muted)]">
                                    {item.sublabel}
                                  </div>
                                )}
                              </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                              {item.badge && (
                                <span className="border border-[var(--border)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--ink-muted)]">
                                  {item.badge}
                                </span>
                              )}
                              <ArrowRight
                                className={`h-3.5 w-3.5 transition-opacity ${
                                  active ? 'opacity-100' : 'opacity-0'
                                }`}
                              />
                            </div>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
        </div>

        {/* Footer Hints */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] bg-[var(--surface-muted)]/60 px-4 py-2 font-mono text-[10px] text-[var(--ink-muted)]">
          <div className="flex items-center gap-3">
            <span>↑↓ {ui.cmd.hintNav}</span>
            <span>↵ {ui.cmd.hintOpen}</span>
            <span>ESC {ui.cmd.hintClose}</span>
          </div>
          {usingFallback && query.trim() && (
            <span className="truncate opacity-80">{ui.cmd.devSearchHint}</span>
          )}
        </div>
      </div>
    </div>
  );
}
