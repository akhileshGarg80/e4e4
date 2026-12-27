import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Calculator,
  Clock,
  FileCheck2,
  Music2,
  Plus,
  Search,
  StickyNote,
  X,
} from 'lucide-react';
import type {
  AccountGroup,
  BookmarkItem,
  BrowserConfig,
  HistoryItem,
  HomeTemplateId,
  QuickSite,
  SearchEngineId,
  ToolId,
} from '../types/browser';
import {
  deriveTitleFromUrl,
  getDisplayHost,
  resolveInputToUrl,
  SEARCH_ENGINES,
} from '../lib/browserUtils';
import { SiteIcon } from './SiteIcon';

interface HomeWorkspaceProps {
  config: BrowserConfig;
  homeTemplate: HomeTemplateId;
  hasWallpaper: boolean;
  sites: QuickSite[];
  groups: AccountGroup[];
  bookmarks: BookmarkItem[];
  history: HistoryItem[];
  onChangeSearchEngine: (engine: SearchEngineId) => void;
  onOpenTool: (tool: ToolId) => void;
  onOpenSitesManager: () => void;
  onRecordOpen: (title: string, url: string) => void;
}

const TOOL_CARDS: {
  id: ToolId;
  label: string;
  desc: string;
  color: string;
  icon: typeof FileCheck2;
}[] = [
  {
    id: 'exam',
    label: 'Exam Studio',
    desc: 'Photo KB & Signature',
    color: '#10B981',
    icon: FileCheck2,
  },
  {
    id: 'media',
    label: 'Media & Music',
    desc: 'Player & Queue',
    color: '#EF4444',
    icon: Music2,
  },
  {
    id: 'notes',
    label: 'Quick Notes',
    desc: 'Offline text notes',
    color: '#F59E0B',
    icon: StickyNote,
  },
  {
    id: 'calculator',
    label: 'Calculator',
    desc: 'Keyboard ready',
    color: '#8B5CF6',
    icon: Calculator,
  },
];

const SIMPLE_PINNED_SITES = [
  { name: 'YouTube', url: 'https://www.youtube.com', accent: '#FF0000' },
  { name: 'Google', url: 'https://www.google.com', accent: '#4285F4' },
  { name: 'Gmail', url: 'https://mail.google.com', accent: '#EA4335' },
  { name: 'ChatGPT', url: 'https://chatgpt.com', accent: '#10A37F' },
  { name: 'WhatsApp', url: 'https://web.whatsapp.com', accent: '#25D366' },
  { name: 'Translate', url: 'https://translate.google.com', accent: '#4285F4' },
];

export function HomeWorkspace({
  config,
  homeTemplate,
  hasWallpaper,
  sites,
  groups,
  bookmarks,
  history,
  onChangeSearchEngine,
  onOpenTool,
  onOpenSitesManager,
  onRecordOpen,
}: HomeWorkspaceProps) {
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const inputRef = useRef<HTMLInputElement | null>(null);
  const searchLinkRef = useRef<HTMLAnchorElement | null>(null);

  // Update clock every 30s (lightweight, zero battery drain)
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  // PC shortcut: "/" or Ctrl/Cmd+K focuses search bar
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      } else if (e.key === '/') {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
          e.preventDefault();
          inputRef.current?.focus();
        }
      } else if (e.key === 'Escape' && document.activeElement === inputRef.current) {
        setQuery('');
        setFocused(false);
        inputRef.current?.blur();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const resolvedUrl = useMemo(
    () => resolveInputToUrl(query, config.searchEngine),
    [query, config.searchEngine]
  );

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const matchedTools = TOOL_CARDS.filter(
      (t) => t.label.toLowerCase().includes(q) || t.desc.toLowerCase().includes(q)
    ).map((t) => ({ kind: 'tool' as const, key: `tool-${t.id}`, label: t.label, meta: t.desc, toolId: t.id }));

    const matchedSites = sites
      .filter((s) => s.name.toLowerCase().includes(q) || s.url.toLowerCase().includes(q))
      .slice(0, 4)
      .map((s) => ({ kind: 'url' as const, key: s.id, label: s.name, meta: getDisplayHost(s.url), url: s.url }));

    const matchedBookmarks = bookmarks
      .filter((b) => b.title.toLowerCase().includes(q) || b.url.toLowerCase().includes(q))
      .slice(0, 3)
      .map((b) => ({ kind: 'url' as const, key: b.id, label: b.title, meta: getDisplayHost(b.url), url: b.url }));

    return [...matchedTools, ...matchedSites, ...matchedBookmarks].slice(0, 7);
  }, [query, sites, bookmarks]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolvedUrl) return;
    onRecordOpen(deriveTitleFromUrl(resolvedUrl), resolvedUrl);
    // Programmatically click the real anchor tag (avoids window.open)
    searchLinkRef.current?.click();
    setFocused(false);
  };

  const timeLabel = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const dateLabel = now.toLocaleDateString([], {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  const panelClass =
    homeTemplate === 'clean_grid'
      ? 'bg-transparent'
      : hasWallpaper
        ? 'rounded-2xl border border-white/25 bg-white/80 p-5 shadow-lg backdrop-blur-md dark:border-white/15 dark:bg-[#0E1523]/78'
        : 'rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131A26]';

  const textPrimaryOnBg = hasWallpaper
    ? 'text-white drop-shadow-sm'
    : 'text-slate-900 dark:text-white';
  const textSecondaryOnBg = hasWallpaper
    ? 'text-white/80 drop-shadow-sm'
    : 'text-slate-500 dark:text-slate-400';

  const iconLabelClass =
    homeTemplate === 'clean_grid' && hasWallpaper
      ? 'text-white drop-shadow-sm'
      : 'text-slate-800 dark:text-slate-100';

  return (
    <div className="mx-auto max-w-5xl space-y-8 py-4 sm:py-8">
      {/* Clock & Greeting */}
      <div className="text-center">
        <div
          className={`font-display text-5xl font-bold tracking-tight tabular-nums sm:text-6xl ${textPrimaryOnBg}`}
        >
          {timeLabel}
        </div>
        <p className={`mt-1.5 text-sm font-medium ${textSecondaryOnBg}`}>
          {dateLabel}
        </p>
      </div>

      {/* Universal Search & Command Bar */}
      <div className="relative mx-auto max-w-2xl">
        <form
          onSubmit={handleSearchSubmit}
          className={`flex items-center gap-2 rounded-2xl border px-3 py-2 shadow-sm transition-shadow focus-within:shadow-md ${
            hasWallpaper
              ? 'border-white/30 bg-white/92 backdrop-blur-md dark:border-white/15 dark:bg-[#0E1523]/92'
              : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-[#131A26]'
          }`}
        >
          <Search className="ml-1 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onFocus={() => setFocused(true)}
            onBlur={() => window.setTimeout(() => setFocused(false), 160)}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${SEARCH_ENGINES[config.searchEngine].name} or type a URL...`}
            aria-label="Search the web or enter URL"
            className="h-10 min-w-0 flex-1 bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400 dark:text-white"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <select
            aria-label="Search engine"
            value={config.searchEngine}
            onChange={(e) => onChangeSearchEngine(e.target.value as SearchEngineId)}
            className="hidden h-9 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 outline-none sm:block dark:border-slate-700 dark:bg-[#0B0F17] dark:text-slate-200"
          >
            <option value="google">Google</option>
            <option value="duckduckgo">DuckDuckGo</option>
            <option value="bing">Bing</option>
          </select>
          <button
            type="submit"
            style={{ backgroundColor: config.accentColor }}
            aria-label="Go"
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl px-4 text-xs font-semibold text-white transition-transform hover:opacity-95 active:scale-[0.98]"
          >
            <span className="hidden sm:inline">Go</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </form>

        {/* Hidden real anchor for form submit navigation (avoids window.open) */}
        <a
          ref={searchLinkRef}
          href={resolvedUrl || '#'}
          target={config.openInNewTab ? '_blank' : '_self'}
          rel="noopener noreferrer"
          className="hidden"
          aria-hidden="true"
          tabIndex={-1}
        >
          Open
        </a>

        {/* Autocomplete Dropdown */}
        {focused && suggestions.length > 0 && (
          <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-30 divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:divide-slate-800 dark:border-slate-700 dark:bg-[#131A26]">
            {suggestions.map((s) =>
              s.kind === 'tool' ? (
                <button
                  key={s.key}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onOpenTool(s.toolId);
                    setQuery('');
                    setFocused(false);
                  }}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-[#1B2434]"
                >
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">
                    {s.label}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Tool · {s.meta}
                  </span>
                </button>
              ) : (
                <a
                  key={s.key}
                  href={s.url}
                  target={config.openInNewTab ? '_blank' : '_self'}
                  rel="noopener noreferrer"
                  onMouseDown={() => onRecordOpen(s.label, s.url)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-[#1B2434]"
                >
                  <span className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                    {s.label}
                  </span>
                  <span className="shrink-0 font-mono text-xs text-slate-500 dark:text-slate-400">
                    {s.meta}
                  </span>
                </a>
              )
            )}
          </div>
        )}

        <p className={`mt-2 hidden text-center text-xs sm:block ${textSecondaryOnBg}`}>
          Press <kbd className="rounded border border-current/25 px-1.5 py-0.5 font-mono text-[10px]">/</kbd> or{' '}
          <kbd className="rounded border border-current/25 px-1.5 py-0.5 font-mono text-[10px]">Ctrl+K</kbd> to search
        </p>
      </div>

      {/* Built-in Offline Tools */}
      <section className={panelClass} aria-label="Built-in tools">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {TOOL_CARDS.map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => onOpenTool(tool.id)}
                className="group flex items-center gap-3 rounded-xl border border-slate-200/80 bg-white/90 p-3 text-left transition-all hover:-translate-y-0.5 hover:border-slate-300 dark:border-slate-700/80 dark:bg-[#0B0F17]/80 dark:hover:border-slate-600"
              >
                <div
                  style={{ backgroundColor: tool.color }}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white shadow-sm"
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                    {tool.label}
                  </div>
                  <div className="truncate text-xs text-slate-500 dark:text-slate-400">
                    {tool.desc}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Home Template Content */}
      {homeTemplate !== 'accounts' ? (
        <section className={panelClass} aria-label="Quick shortcuts">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className={`font-display text-sm font-bold ${iconLabelClass}`}>
              Quick Shortcuts
            </h2>
            <button
              type="button"
              onClick={onOpenSitesManager}
              className={`inline-flex items-center gap-1 text-xs font-medium hover:underline ${iconLabelClass} opacity-80`}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Manage All</span>
            </button>
          </div>

          <div className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-6">
            {(sites.length > 0 ? sites.slice(0, 12) : SIMPLE_PINNED_SITES).map((site) => (
              <a
                key={site.url}
                href={site.url}
                target={config.openInNewTab ? '_blank' : '_self'}
                rel="noopener noreferrer"
                onClick={() => onRecordOpen(site.name, site.url)}
                className="group flex flex-col items-center gap-2 rounded-xl p-1.5 transition-transform active:scale-95"
              >
                <SiteIcon
                  name={site.name}
                  url={site.url}
                  fallbackColor={site.accent}
                  className="h-14 w-14 rounded-2xl border border-slate-900/10 shadow-sm transition-transform group-hover:-translate-y-0.5 dark:border-white/15"
                />
                <span className={`w-full truncate text-center text-xs font-medium ${iconLabelClass}`}>
                  {site.name}
                </span>
              </a>
            ))}
          </div>
        </section>
      ) : (
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2" aria-label="Account spaces">
          {groups.map((grp) => {
            const groupSites = sites.filter((s) => (s.groupId || 'grp-other') === grp.id);
            return (
              <div
                key={grp.id}
                className={
                  hasWallpaper
                    ? 'rounded-2xl border border-white/25 bg-white/84 p-5 shadow-lg backdrop-blur-md dark:border-white/15 dark:bg-[#0E1523]/82'
                    : 'rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131A26]'
                }
              >
                <div className="mb-4 flex items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                      {grp.name}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {grp.emailHint || 'Saved space'} · {groupSites.length} sites
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenSitesManager}
                    className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                  >
                    Edit
                  </button>
                </div>

                {groupSites.length === 0 ? (
                  <p className="py-4 text-xs text-slate-500 dark:text-slate-400">
                    No shortcuts in this space yet.
                  </p>
                ) : (
                  <div className="grid grid-cols-4 gap-3 sm:grid-cols-5">
                    {groupSites.map((site) => (
                      <a
                        key={site.id}
                        href={site.url}
                        target={config.openInNewTab ? '_blank' : '_self'}
                        rel="noopener noreferrer"
                        onClick={() => onRecordOpen(site.name, site.url)}
                        className="group flex flex-col items-center gap-1.5 rounded-xl p-1 transition-transform active:scale-95"
                      >
                        <SiteIcon
                          name={site.name}
                          url={site.url}
                          fallbackColor={site.accent}
                          className="h-12 w-12 rounded-xl border border-slate-900/10 shadow-sm transition-transform group-hover:-translate-y-0.5 dark:border-white/15"
                        />
                        <span className="w-full truncate text-center text-[11px] font-medium text-slate-800 dark:text-slate-200">
                          {site.name}
                        </span>
                      </a>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </section>
      )}

      {/* Recent History Strip */}
      {history.length > 0 && (
        <section className={panelClass} aria-label="Recently visited">
          <div className="mb-3 flex items-center gap-2">
            <Clock className={`h-4 w-4 ${iconLabelClass} opacity-70`} aria-hidden="true" />
            <h2 className={`font-display text-sm font-bold ${iconLabelClass}`}>
              Continue Where You Left Off
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {history.slice(0, 4).map((item) => (
              <a
                key={item.id}
                href={item.url}
                target={config.openInNewTab ? '_blank' : '_self'}
                rel="noopener noreferrer"
                onClick={() => onRecordOpen(item.title, item.url)}
                className="flex min-w-0 items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-white/85 px-3 py-2.5 text-left transition-colors hover:border-slate-300 dark:border-slate-700/80 dark:bg-[#0B0F17]/75 dark:hover:border-slate-600"
              >
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                    {item.title}
                  </div>
                  <div className="truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    {getDisplayHost(item.url)}
                  </div>
                </div>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
              </a>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
