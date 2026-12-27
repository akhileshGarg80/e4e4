import { useMemo, useState } from 'react';
import { Bookmark, Clock, Download, ExternalLink, Search, Trash2 } from 'lucide-react';
import type { BookmarkItem, HistoryItem } from '../types/browser';
import { formatShortTime, getDisplayHost } from '../lib/browserUtils';

interface HistoryBookmarksPanelProps {
  history: HistoryItem[];
  bookmarks: BookmarkItem[];
  openInNewTab: boolean;
  onRecordOpen: (title: string, url: string) => void;
  onRemoveHistoryItem: (id: string) => void;
  onClearHistory: () => void;
  onRemoveBookmark: (id: string) => void;
  onToast: (msg: string) => void;
}

export function HistoryBookmarksPanel({
  history,
  bookmarks,
  openInNewTab,
  onRecordOpen,
  onRemoveHistoryItem,
  onClearHistory,
  onRemoveBookmark,
  onToast,
}: HistoryBookmarksPanelProps) {
  const [tab, setTab] = useState<'history' | 'bookmarks'>('history');
  const [query, setQuery] = useState('');

  const filteredHistory = useMemo(() => {
    const q = query.trim().toLowerCase();
    return history.filter(
      (h) => !q || h.title.toLowerCase().includes(q) || h.url.toLowerCase().includes(q)
    );
  }, [history, query]);

  const filteredBookmarks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return bookmarks.filter(
      (b) => !q || b.title.toLowerCase().includes(q) || b.url.toLowerCase().includes(q)
    );
  }, [bookmarks, query]);

  const exportBookmarks = () => {
    const blob = new Blob([JSON.stringify(bookmarks, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'turbobrowser-bookmarks.json';
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    onToast('Bookmarks exported');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            History &amp; Bookmarks
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Stored locally on your device for instant offline access.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {tab === 'history' && history.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-red-600 hover:bg-red-50 dark:border-slate-700 dark:bg-[#131A26] dark:text-red-400 dark:hover:bg-red-950/30"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear History</span>
            </button>
          )}
          {tab === 'bookmarks' && bookmarks.length > 0 && (
            <button
              type="button"
              onClick={exportBookmarks}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#131A26] dark:text-slate-100"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export JSON</span>
            </button>
          )}
        </div>
      </div>

      {/* Tabs + Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex rounded-xl bg-slate-200/70 p-1 dark:bg-[#131A26]">
          <button
            type="button"
            onClick={() => setTab('history')}
            className={`inline-flex h-9 items-center gap-2 rounded-lg px-4 text-xs font-semibold transition-colors ${
              tab === 'history'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-[#1B2434] dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>History ({history.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('bookmarks')}
            className={`inline-flex h-9 items-center gap-2 rounded-lg px-4 text-xs font-semibold transition-colors ${
              tab === 'bookmarks'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-[#1B2434] dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Bookmarks ({bookmarks.length})</span>
          </button>
        </div>

        <div className="flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 sm:w-64 dark:border-slate-800 dark:bg-[#131A26]">
          <Search className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${tab}...`}
            className="w-full min-w-0 bg-transparent text-xs text-slate-900 outline-none dark:text-white"
          />
        </div>
      </div>

      {/* List */}
      <div className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-[#131A26]">
        {tab === 'history' ? (
          filteredHistory.length === 0 ? (
            <div className="p-12 text-center text-sm text-slate-500 dark:text-slate-400">
              No browsing history yet. Open a website from Home or Quick Sites.
            </div>
          ) : (
            filteredHistory.map((item) => (
              <div
                key={item.id}
                className="flex min-h-[60px] items-center justify-between gap-4 px-4 py-3 hover:bg-slate-50 dark:hover:bg-[#1B2434]/60"
              >
                <a
                  href={item.url}
                  target={openInNewTab ? '_blank' : '_self'}
                  rel="noopener noreferrer"
                  onClick={() => onRecordOpen(item.title, item.url)}
                  className="min-w-0 flex-1"
                >
                  <div className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                    {item.title}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                    <span className="truncate font-mono">{getDisplayHost(item.url)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="shrink-0">{formatShortTime(item.visitedAt)}</span>
                  </div>
                </a>
                <div className="flex items-center shrink-0">
                  <a
                    href={item.url}
                    target={openInNewTab ? '_blank' : '_self'}
                    rel="noopener noreferrer"
                    onClick={() => onRecordOpen(item.title, item.url)}
                    aria-label={`Open ${item.title}`}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200/70 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                  <button
                    type="button"
                    onClick={() => onRemoveHistoryItem(item.id)}
                    aria-label={`Remove ${item.title}`}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-950/40"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          )
        ) : filteredBookmarks.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500 dark:text-slate-400">
            No bookmarks saved yet. Tap the bookmark icon on any site inside Quick Sites.
          </div>
        ) : (
          filteredBookmarks.map((bm) => (
            <div
              key={bm.id}
              className="flex min-h-[60px] items-center justify-between gap-4 px-4 py-3 hover:bg-slate-50 dark:hover:bg-[#1B2434]/60"
            >
              <a
                href={bm.url}
                target={openInNewTab ? '_blank' : '_self'}
                rel="noopener noreferrer"
                onClick={() => onRecordOpen(bm.title, bm.url)}
                className="min-w-0 flex-1"
              >
                <div className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                  {bm.title}
                </div>
                <div className="truncate font-mono text-xs text-slate-500 dark:text-slate-400">
                  {getDisplayHost(bm.url)}
                </div>
              </a>
              <div className="flex items-center shrink-0">
                <a
                  href={bm.url}
                  target={openInNewTab ? '_blank' : '_self'}
                  rel="noopener noreferrer"
                  onClick={() => onRecordOpen(bm.title, bm.url)}
                  aria-label={`Open ${bm.title}`}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200/70 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  <ExternalLink className="h-4 w-4" />
                </a>
                <button
                  type="button"
                  onClick={() => onRemoveBookmark(bm.id)}
                  aria-label={`Delete ${bm.title}`}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-950/40"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
