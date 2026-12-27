import React, { useMemo, useState } from 'react';
import { Bookmark, ExternalLink, FolderPlus, Plus, RotateCcw, Search, Trash2 } from 'lucide-react';
import type { AccountGroup, QuickSite, SiteCategory } from '../types/browser';
import { ACCENT_SWATCHES, GROUP_COLOR_SWATCHES, getDisplayHost } from '../lib/browserUtils';
import { SiteIcon } from './SiteIcon';

const CATEGORIES: SiteCategory[] = ['All', 'Search', 'Video', 'Social', 'News', 'Tools'];

interface QuickSitesManagerProps {
  sites: QuickSite[];
  groups: AccountGroup[];
  accentColor: string;
  openInNewTab: boolean;
  onAddSite: (
    name: string,
    url: string,
    category: Exclude<SiteCategory, 'All'>,
    accent: string,
    groupId?: string
  ) => void;
  onRemoveSite: (id: string) => void;
  onAddGroup: (name: string, color: string, emailHint?: string) => void;
  onDeleteGroup: (id: string) => void;
  onRecordOpen: (title: string, url: string) => void;
  onToggleBookmark: (title: string, url: string) => void;
  isBookmarked: (url: string) => boolean;
  onResetDefaults: () => void;
}

export function QuickSitesManager({
  sites,
  groups,
  accentColor,
  openInNewTab,
  onAddSite,
  onRemoveSite,
  onAddGroup,
  onDeleteGroup,
  onRecordOpen,
  onToggleBookmark,
  isBookmarked,
  onResetDefaults,
}: QuickSitesManagerProps) {
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [category, setCategory] = useState<Exclude<SiteCategory, 'All'>>('Tools');
  const [groupId, setGroupId] = useState<string>(() => groups[0]?.id || 'grp-other');
  const [siteAccent, setSiteAccent] = useState(accentColor);
  const [filterCategory, setFilterCategory] = useState<SiteCategory>('All');
  const [filterGroupId, setFilterGroupId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [showAddGroup, setShowAddGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupHint, setNewGroupHint] = useState('');
  const [newGroupColor, setNewGroupColor] = useState(GROUP_COLOR_SWATCHES[0].value);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sites.filter((s) => {
      const catOk = filterCategory === 'All' || s.category === filterCategory;
      const grpOk = filterGroupId === 'all' || (s.groupId || 'grp-other') === filterGroupId;
      const qOk =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.url.toLowerCase().includes(q);
      return catOk && grpOk && qOk;
    });
  }, [sites, filterCategory, filterGroupId, searchQuery]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !url.trim()) return;
    onAddSite(name.trim(), url.trim(), category, siteAccent, groupId);
    setName('');
    setUrl('');
  };

  const handleCreateGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName.trim()) return;
    onAddGroup(newGroupName.trim(), newGroupColor, newGroupHint.trim());
    setNewGroupName('');
    setNewGroupHint('');
    setShowAddGroup(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Quick Sites &amp; Spaces
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
            Save your favorite websites and organize them by space. Everything stays saved locally and works offline.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddGroup((v) => !v)}
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-[#131A26] dark:text-slate-100 dark:hover:bg-[#1B2434]"
        >
          <FolderPlus className="h-4 w-4" aria-hidden="true" />
          <span>{showAddGroup ? 'Close Space Form' : 'New Space'}</span>
        </button>
      </div>

      {/* Add Space Form */}
      {showAddGroup && (
        <form
          onSubmit={handleCreateGroup}
          className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131A26]"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="grp-name" className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Space Name
              </label>
              <input
                id="grp-name"
                type="text"
                required
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                placeholder="e.g. Work, Study, Shopping"
                className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-[#0B0F17] dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="grp-hint" className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Short Description (optional)
              </label>
              <input
                id="grp-hint"
                type="text"
                value={newGroupHint}
                onChange={(e) => setNewGroupHint(e.target.value)}
                placeholder="e.g. Daily work tools"
                className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-[#0B0F17] dark:text-white"
              />
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2" role="group" aria-label="Space color">
              {GROUP_COLOR_SWATCHES.map((sw) => (
                <button
                  key={sw.value}
                  type="button"
                  title={sw.name}
                  onClick={() => setNewGroupColor(sw.value)}
                  className={`h-7 w-7 rounded-full transition-transform ${
                    newGroupColor === sw.value ? 'scale-110 ring-2 ring-slate-900 ring-offset-2 dark:ring-white dark:ring-offset-[#131A26]' : ''
                  }`}
                  style={{ backgroundColor: sw.value }}
                />
              ))}
            </div>
            <button
              type="submit"
              style={{ backgroundColor: accentColor }}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg px-4 text-xs font-semibold text-white hover:opacity-95"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Create Space</span>
            </button>
          </div>
        </form>
      )}

      {/* Add Site Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131A26]"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="qs-name" className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Website Name
            </label>
            <input
              id="qs-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Wikipedia"
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-[#0B0F17] dark:text-white"
            />
          </div>
          <div>
            <label htmlFor="qs-url" className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Website URL
            </label>
            <input
              id="qs-url"
              type="text"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://www.wikipedia.org"
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 font-mono text-xs text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-[#0B0F17] dark:text-white"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Space"
              value={groups.some((g) => g.id === groupId) ? groupId : groups[0]?.id || ''}
              onChange={(e) => setGroupId(e.target.value)}
              className="h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-800 outline-none dark:border-slate-700 dark:bg-[#0B0F17] dark:text-slate-200"
            >
              {groups.map((grp) => (
                <option key={grp.id} value={grp.id}>
                  {grp.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Category"
              value={category}
              onChange={(e) => setCategory(e.target.value as Exclude<SiteCategory, 'All'>)}
              className="h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-800 outline-none dark:border-slate-700 dark:bg-[#0B0F17] dark:text-slate-200"
            >
              {CATEGORIES.filter((c) => c !== 'All').map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1.5" role="group" aria-label="Tile color">
              {ACCENT_SWATCHES.map((sw) => (
                <button
                  key={sw.value}
                  type="button"
                  title={sw.name}
                  onClick={() => setSiteAccent(sw.value)}
                  className={`h-7 w-7 rounded-full transition-transform ${
                    siteAccent === sw.value ? 'scale-110 ring-2 ring-slate-900 ring-offset-2 dark:ring-white dark:ring-offset-[#131A26]' : ''
                  }`}
                  style={{ backgroundColor: sw.value }}
                />
              ))}
            </div>
          </div>

          <button
            type="submit"
            style={{ backgroundColor: accentColor }}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg px-4 text-xs font-semibold text-white transition-transform hover:opacity-95 active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Website</span>
          </button>
        </div>
      </form>

      {/* Space filter bar */}
      {groups.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFilterGroupId('all')}
            className={`h-9 rounded-lg px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              filterGroupId === 'all'
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                : 'border border-slate-200 bg-white text-slate-600 hover:text-slate-900 dark:border-slate-800 dark:bg-[#131A26] dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            All Spaces ({sites.length})
          </button>
          {groups.map((grp) => {
            const count = sites.filter((s) => (s.groupId || 'grp-other') === grp.id).length;
            const active = filterGroupId === grp.id;
            return (
              <div key={grp.id} className="inline-flex items-center">
                <button
                  type="button"
                  onClick={() => setFilterGroupId(grp.id)}
                  className={`h-9 rounded-lg px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-white'
                      : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-[#131A26] dark:text-slate-300 dark:hover:bg-[#1B2434]'
                  }`}
                  style={active ? { backgroundColor: grp.color } : undefined}
                >
                  {grp.name} ({count})
                </button>
                {active && !grp.isOther && (
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteGroup(grp.id);
                      setFilterGroupId('all');
                    }}
                    title={`Delete ${grp.name}`}
                    aria-label={`Delete ${grp.name}`}
                    className="ml-1 flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-400 hover:text-red-500 dark:border-slate-800 dark:bg-[#131A26]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-200/70 p-1 dark:bg-[#131A26]">
          {CATEGORIES.map((cat) => {
            const active = filterCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setFilterCategory(cat)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-[#1B2434] dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <div className="flex h-10 flex-1 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 sm:w-56 dark:border-slate-800 dark:bg-[#131A26]">
            <Search className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search sites..."
              className="w-full min-w-0 bg-transparent text-xs text-slate-900 outline-none dark:text-white"
            />
          </div>
          <button
            type="button"
            onClick={onResetDefaults}
            title="Restore default sites"
            aria-label="Restore default sites"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:text-slate-900 dark:border-slate-800 dark:bg-[#131A26] dark:text-slate-400 dark:hover:text-white"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Sites Grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.length === 0 ? (
          <div className="col-span-full rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-[#131A26] dark:text-slate-400">
            No websites match your filter. Add a new URL above.
          </div>
        ) : (
          filtered.map((site) => {
            const saved = isBookmarked(site.url);
            const groupName = groups.find((g) => g.id === site.groupId)?.name || 'Other';
            return (
              <div
                key={site.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-[#131A26] dark:hover:border-slate-700"
              >
                <a
                  href={site.url}
                  target={openInNewTab ? '_blank' : '_self'}
                  rel="noopener noreferrer"
                  onClick={() => onRecordOpen(site.name, site.url)}
                  className="flex min-w-0 flex-1 items-center gap-3"
                >
                  <SiteIcon
                    name={site.name}
                    url={site.url}
                    fallbackColor={site.accent}
                    className="h-11 w-11 shrink-0 rounded-xl [&>svg]:h-5 [&>svg]:w-5 [&>span]:text-base"
                  />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                      {site.name}
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                      <span className="truncate font-mono">{getDisplayHost(site.url)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="shrink-0">{groupName}</span>
                    </div>
                  </div>
                </a>

                <div className="flex items-center shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleBookmark(site.name, site.url)}
                    aria-label={saved ? `Remove ${site.name} bookmark` : `Bookmark ${site.name}`}
                    className={`flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${
                      saved
                        ? 'text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-950/30'
                        : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    <Bookmark className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} />
                  </button>
                  <a
                    href={site.url}
                    target={openInNewTab ? '_blank' : '_self'}
                    rel="noopener noreferrer"
                    onClick={() => onRecordOpen(site.name, site.url)}
                    aria-label={`Open ${site.name}`}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                  <button
                    type="button"
                    onClick={() => onRemoveSite(site.id)}
                    aria-label={`Delete ${site.name}`}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-950/40"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
