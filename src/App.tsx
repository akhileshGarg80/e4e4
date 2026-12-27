import { useEffect, useRef, useState } from 'react';
import {
  Calculator,
  Clock,
  FileCheck2,
  Home,
  LayoutGrid,
  Music2,
  Settings,
  StickyNote,
  Wrench,
} from 'lucide-react';
import type {
  AccountGroup,
  AppView,
  BookmarkItem,
  BrowserConfig,
  HistoryItem,
  HomeTemplateId,
  MediaQueueItem,
  NoteItem,
  QuickSite,
  SiteCategory,
  ToolId,
} from './types/browser';
import {
  BUILT_IN_WALLPAPERS,
  DEFAULT_ACCOUNT_GROUPS,
  DEFAULT_CONFIG,
  DEFAULT_QUICK_SITES,
  GROUP_COLOR_SWATCHES,
  makeId,
  normalizeUrlInput,
} from './lib/browserUtils';
import { Header } from './components/Header';
import { HomeWorkspace } from './components/HomeWorkspace';
import { QuickSitesManager } from './components/QuickSitesManager';
import { HistoryBookmarksPanel } from './components/HistoryBookmarksPanel';
import { SettingsPanel } from './components/SettingsPanel';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PatternLockModal, type PatternLockMode } from './components/PatternLockModal';
import { ExamStudioTool } from './components/tools/ExamStudioTool';
import { NotesTool } from './components/tools/NotesTool';
import { CalculatorTool } from './components/tools/CalculatorTool';
import { MediaHubTool } from './components/tools/MediaHubTool';

const STORAGE_KEYS = {
  config: 'turbobrowser.pwa.config.v1',
  groups: 'turbobrowser.groups.v3',
  sites: 'turbobrowser.sites.v3',
  bookmarks: 'turbobrowser.bookmarks.v1',
  history: 'turbobrowser.history.v1',
  notes: 'turbobrowser.notes.v1',
  mediaQueue: 'turbobrowser.mediaQueue.v1',
  theme: 'turbobrowser.theme.v1',
  homeTemplate: 'turbobrowser.homeTemplate.v1',
  wallpaperId: 'turbobrowser.wallpaper.v1',
  appLock: 'turbobrowser.appLock.v1',
};

interface StoredAppLock {
  enabled: boolean;
  salt: string;
  hash: string;
}

async function computePatternHash(salt: string, pattern: number[]): Promise<string> {
  const payload = `${salt}:${pattern.join('-')}`;
  const data = new TextEncoder().encode(payload);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function makeSaltHex(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const TOOL_TABS: { id: ToolId; label: string; icon: typeof FileCheck2 }[] = [
  { id: 'exam', label: 'Exam Studio', icon: FileCheck2 },
  { id: 'media', label: 'Media & Music', icon: Music2 },
  { id: 'notes', label: 'Notes', icon: StickyNote },
  { id: 'calculator', label: 'Calculator', icon: Calculator },
];

export default function App() {
  const [config, setConfig] = useState<BrowserConfig>(() => ({
    ...DEFAULT_CONFIG,
    ...readStorage<Partial<BrowserConfig>>(STORAGE_KEYS.config, {}),
  }));
  const [accountGroups, setAccountGroups] = useState<AccountGroup[]>(() =>
    readStorage<AccountGroup[]>(STORAGE_KEYS.groups, DEFAULT_ACCOUNT_GROUPS)
  );
  const [quickSites, setQuickSites] = useState<QuickSite[]>(() =>
    readStorage<QuickSite[]>(STORAGE_KEYS.sites, DEFAULT_QUICK_SITES)
  );
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>(() =>
    readStorage<BookmarkItem[]>(STORAGE_KEYS.bookmarks, [])
  );
  const [history, setHistory] = useState<HistoryItem[]>(() =>
    readStorage<HistoryItem[]>(STORAGE_KEYS.history, [])
  );
  const [notes, setNotes] = useState<NoteItem[]>(() =>
    readStorage<NoteItem[]>(STORAGE_KEYS.notes, [])
  );
  const [mediaQueue, setMediaQueue] = useState<MediaQueueItem[]>(() =>
    readStorage<MediaQueueItem[]>(STORAGE_KEYS.mediaQueue, [])
  );
  const [isDark, setIsDark] = useState<boolean>(() =>
    readStorage<boolean>(STORAGE_KEYS.theme, true)
  );
  const [homeTemplate, setHomeTemplate] = useState<HomeTemplateId>(() =>
    readStorage<HomeTemplateId>(STORAGE_KEYS.homeTemplate, 'simple')
  );
  const [wallpaperId, setWallpaperId] = useState<string>(() =>
    readStorage<string>(STORAGE_KEYS.wallpaperId, 'none')
  );
  const [appLock, setAppLock] = useState<StoredAppLock>(() =>
    readStorage<StoredAppLock>(STORAGE_KEYS.appLock, { enabled: false, salt: '', hash: '' })
  );

  // Support PWA shortcut URLs (?tool=exam|notes|calculator|media)
  const [activeView, setActiveView] = useState<AppView>(() => {
    const param = new URLSearchParams(window.location.search).get('tool');
    return param && ['exam', 'notes', 'calculator', 'media'].includes(param) ? 'tools' : 'home';
  });
  const [activeTool, setActiveTool] = useState<ToolId>(() => {
    const param = new URLSearchParams(window.location.search).get('tool');
    if (param === 'exam' || param === 'notes' || param === 'calculator' || param === 'media') {
      return param;
    }
    return 'exam';
  });

  const [lockMode, setLockMode] = useState<PatternLockMode | null>(() => {
    const stored = readStorage<StoredAppLock>(STORAGE_KEYS.appLock, {
      enabled: false,
      salt: '',
      hash: '',
    });
    return stored.enabled && stored.hash ? 'UNLOCK' : null;
  });
  const [pendingPattern, setPendingPattern] = useState<number[] | null>(null);
  const [lockError, setLockError] = useState<string | null>(null);

  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = (message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2400);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Sync dark mode + browser theme-color meta tag
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', isDark ? '#0B0F17' : '#F8FAFC');
    localStorage.setItem(STORAGE_KEYS.theme, JSON.stringify(isDark));
  }, [isDark]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.config, JSON.stringify(config));
  }, [config]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.groups, JSON.stringify(accountGroups));
  }, [accountGroups]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.sites, JSON.stringify(quickSites));
  }, [quickSites]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.bookmarks, JSON.stringify(bookmarks));
  }, [bookmarks]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.notes, JSON.stringify(notes));
  }, [notes]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.mediaQueue, JSON.stringify(mediaQueue));
  }, [mediaQueue]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.homeTemplate, JSON.stringify(homeTemplate));
  }, [homeTemplate]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.wallpaperId, JSON.stringify(wallpaperId));
  }, [wallpaperId]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.appLock, JSON.stringify(appLock));
  }, [appLock]);

  const recordOpen = (title: string, url: string) => {
    if (!url || url === '#') return;
    setHistory((prev) => {
      const cleaned = prev.filter((h) => h.url !== url);
      return [{ id: makeId('hist'), title, url, visitedAt: Date.now() }, ...cleaned].slice(0, 150);
    });
  };

  const handleToggleBookmark = (title: string, url: string) => {
    setBookmarks((prev) => {
      const exists = prev.some((b) => b.url === url);
      if (exists) {
        showToast('Bookmark removed');
        return prev.filter((b) => b.url !== url);
      }
      showToast('Bookmark saved');
      return [{ id: makeId('bm'), title, url, addedAt: Date.now() }, ...prev];
    });
  };

  const isBookmarked = (url: string) => bookmarks.some((b) => b.url === url);

  const handleAddSite = (
    name: string,
    rawUrl: string,
    category: Exclude<SiteCategory, 'All'>,
    accent: string,
    groupId?: string
  ) => {
    const normalized = normalizeUrlInput(rawUrl);
    if (!normalized) return;
    const targetGroup =
      accountGroups.find((g) => g.id === groupId) ??
      accountGroups.find((g) => g.isOther) ??
      accountGroups[0];
    setQuickSites((prev) => [
      ...prev,
      {
        id: makeId('site'),
        name,
        url: normalized,
        category,
        accent,
        createdAt: Date.now(),
        groupId: targetGroup?.id || 'grp-other',
        profileId: targetGroup?.profileId || 'default',
        profileLabel: targetGroup && !targetGroup.isOther ? targetGroup.name : '',
      },
    ]);
    showToast(`Added ${name}`);
  };

  const handleAddGroup = (name: string, color: string, emailHint = '') => {
    const cleanName = name.trim();
    if (!cleanName) return;
    const newGroup: AccountGroup = {
      id: makeId('grp'),
      name: cleanName,
      emailHint: emailHint.trim() || 'Custom space',
      color: color || GROUP_COLOR_SWATCHES[0].value,
      profileId: `acct_${Date.now()}`,
      createdAt: Date.now(),
    };
    setAccountGroups((prev) => {
      const otherIdx = prev.findIndex((g) => g.isOther || g.id === 'grp-other');
      if (otherIdx === -1) return [...prev, newGroup];
      return [...prev.slice(0, otherIdx), newGroup, ...prev.slice(otherIdx)];
    });
    showToast(`Created "${cleanName}" space`);
  };

  const handleDeleteGroup = (id: string) => {
    const target = accountGroups.find((g) => g.id === id);
    if (!target) return;
    setAccountGroups((prev) => prev.filter((g) => g.id !== id));
    setQuickSites((prev) => prev.filter((s) => s.groupId !== id));
    showToast(`Deleted "${target.name}"`);
  };

  const handlePatternComplete = async (pattern: number[]): Promise<'ok' | 'next' | 'error'> => {
    setLockError(null);
    if (lockMode === 'UNLOCK') {
      const computed = await computePatternHash(appLock.salt, pattern);
      if (computed === appLock.hash) {
        setLockMode(null);
        return 'ok';
      }
      setLockError('Incorrect pattern — try again');
      return 'error';
    }
    if (lockMode === 'SET_PATTERN') {
      if (pattern.length < 4) {
        setLockError('Connect at least 4 dots');
        return 'error';
      }
      setPendingPattern(pattern);
      setLockMode('CONFIRM_PATTERN');
      return 'next';
    }
    if (lockMode === 'CONFIRM_PATTERN') {
      const matches =
        pendingPattern &&
        pendingPattern.length === pattern.length &&
        pendingPattern.every((v, i) => v === pattern[i]);
      if (!matches) {
        setLockError('Patterns do not match — draw again');
        return 'error';
      }
      const salt = makeSaltHex();
      const hash = await computePatternHash(salt, pattern);
      setAppLock({ enabled: true, salt, hash });
      setPendingPattern(null);
      setLockMode(null);
      showToast('Pattern lock enabled');
      return 'ok';
    }
    if (lockMode === 'VERIFY_TO_DISABLE' || lockMode === 'VERIFY_TO_CHANGE') {
      const computed = await computePatternHash(appLock.salt, pattern);
      if (computed !== appLock.hash) {
        setLockError('Wrong current pattern');
        return 'error';
      }
      if (lockMode === 'VERIFY_TO_DISABLE') {
        setAppLock({ enabled: false, salt: '', hash: '' });
        setLockMode(null);
        showToast('Pattern lock turned off');
        return 'ok';
      }
      setPendingPattern(null);
      setLockMode('SET_PATTERN');
      return 'next';
    }
    return 'ok';
  };

  const handleExportBackup = () => {
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      config,
      accountGroups,
      quickSites,
      bookmarks,
      notes,
      mediaQueue,
      isDark,
      homeTemplate,
      wallpaperId,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `turbobrowser-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Backup JSON downloaded');
  };

  const handleImportBackup = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (parsed.config) setConfig((prev) => ({ ...prev, ...parsed.config }));
        if (Array.isArray(parsed.accountGroups)) setAccountGroups(parsed.accountGroups);
        if (Array.isArray(parsed.quickSites)) setQuickSites(parsed.quickSites);
        if (Array.isArray(parsed.bookmarks)) setBookmarks(parsed.bookmarks);
        if (Array.isArray(parsed.notes)) setNotes(parsed.notes);
        if (Array.isArray(parsed.mediaQueue)) setMediaQueue(parsed.mediaQueue);
        if (typeof parsed.isDark === 'boolean') setIsDark(parsed.isDark);
        if (parsed.homeTemplate) setHomeTemplate(parsed.homeTemplate);
        if (typeof parsed.wallpaperId === 'string') setWallpaperId(parsed.wallpaperId);
        showToast('Backup restored');
      } catch {
        showToast('Invalid backup file');
      }
    };
    reader.readAsText(file);
  };

  const handleResetAllData = () => {
    setConfig(DEFAULT_CONFIG);
    setAccountGroups(DEFAULT_ACCOUNT_GROUPS);
    setQuickSites(DEFAULT_QUICK_SITES);
    setBookmarks([]);
    setHistory([]);
    setNotes([]);
    setMediaQueue([]);
    setHomeTemplate('simple');
    setWallpaperId('none');
    setAppLock({ enabled: false, salt: '', hash: '' });
    showToast('All data reset to defaults');
  };

  const activeWallpaper =
    activeView === 'home'
      ? BUILT_IN_WALLPAPERS.find((w) => w.id === wallpaperId) ?? null
      : null;

  return (
    <div className="relative min-h-screen bg-[#F8FAFC] text-[#0F172A] dark:bg-[#0B0F17] dark:text-[#F1F5F9]">
      {/* Optional Home Wallpaper Layer */}
      {activeWallpaper && (
        <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
          <img
            src={activeWallpaper.url}
            alt=""
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/30 to-black/55" />
        </div>
      )}

      <div className="relative z-10 flex min-h-screen flex-col">
        <Header
          appName={config.appName}
          activeView={activeView}
          onChangeView={setActiveView}
          accentColor={config.accentColor}
          onInstalled={() => showToast('TurboBrowser installed!')}
        />

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-20 pt-5 sm:px-6 md:pb-10 lg:px-8 lg:pt-7">
          {activeView === 'home' && (
            <HomeWorkspace
              config={config}
              homeTemplate={homeTemplate}
              hasWallpaper={Boolean(activeWallpaper)}
              sites={quickSites}
              groups={accountGroups}
              bookmarks={bookmarks}
              history={history}
              onChangeSearchEngine={(engine) =>
                setConfig((prev) => ({ ...prev, searchEngine: engine }))
              }
              onOpenTool={(tool) => {
                setActiveTool(tool);
                setActiveView('tools');
              }}
              onOpenSitesManager={() => setActiveView('sites')}
              onRecordOpen={recordOpen}
            />
          )}

          {activeView === 'sites' && (
            <QuickSitesManager
              sites={quickSites}
              groups={accountGroups}
              accentColor={config.accentColor}
              openInNewTab={config.openInNewTab}
              onAddSite={handleAddSite}
              onRemoveSite={(id) => {
                setQuickSites((prev) => prev.filter((s) => s.id !== id));
                showToast('Site removed');
              }}
              onAddGroup={handleAddGroup}
              onDeleteGroup={handleDeleteGroup}
              onRecordOpen={recordOpen}
              onToggleBookmark={handleToggleBookmark}
              isBookmarked={isBookmarked}
              onResetDefaults={() => {
                setAccountGroups(DEFAULT_ACCOUNT_GROUPS);
                setQuickSites(DEFAULT_QUICK_SITES);
                showToast('Default sites restored');
              }}
            />
          )}

          {activeView === 'tools' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                    Built-in Tools
                  </h1>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                    Fast client-side utilities that work offline on both PC and mobile.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-200/70 p-1 dark:bg-[#131A26]">
                  {TOOL_TABS.map((t) => {
                    const Icon = t.icon;
                    const active = activeTool === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setActiveTool(t.id)}
                        className={`inline-flex h-9 items-center gap-2 rounded-lg px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-white text-slate-900 shadow-sm dark:bg-[#1B2434] dark:text-white'
                            : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {activeTool === 'exam' && (
                <ExamStudioTool accentColor={config.accentColor} onToast={showToast} />
              )}
              {activeTool === 'notes' && (
                <NotesTool
                  notes={notes}
                  onChangeNotes={setNotes}
                  accentColor={config.accentColor}
                  onToast={showToast}
                />
              )}
              {activeTool === 'calculator' && (
                <CalculatorTool accentColor={config.accentColor} />
              )}
              {activeTool === 'media' && (
                <MediaHubTool
                  queue={mediaQueue}
                  onChangeQueue={setMediaQueue}
                  accentColor={config.accentColor}
                  openInNewTab={config.openInNewTab}
                  onRecordOpen={recordOpen}
                  onToast={showToast}
                />
              )}
            </div>
          )}

          {activeView === 'history' && (
            <HistoryBookmarksPanel
              history={history}
              bookmarks={bookmarks}
              openInNewTab={config.openInNewTab}
              onRecordOpen={recordOpen}
              onRemoveHistoryItem={(id) =>
                setHistory((prev) => prev.filter((h) => h.id !== id))
              }
              onClearHistory={() => {
                setHistory([]);
                showToast('History cleared');
              }}
              onRemoveBookmark={(id) => {
                setBookmarks((prev) => prev.filter((b) => b.id !== id));
                showToast('Bookmark removed');
              }}
              onToast={showToast}
            />
          )}

          {activeView === 'settings' && (
            <SettingsPanel
              config={config}
              isDark={isDark}
              homeTemplate={homeTemplate}
              wallpaperId={wallpaperId}
              appLockEnabled={appLock.enabled && Boolean(appLock.hash)}
              onUpdateConfig={(patch) => setConfig((prev) => ({ ...prev, ...patch }))}
              onToggleTheme={() => setIsDark((d) => !d)}
              onChangeHomeTemplate={(tpl) => {
                setHomeTemplate(tpl);
                showToast(`Switched to ${tpl === 'clean_grid' ? 'Clean Grid' : tpl === 'accounts' ? 'Accounts' : 'Simple'} template`);
              }}
              onChangeWallpaper={(id) => {
                setWallpaperId(id);
                showToast(id === 'none' ? 'Solid background selected' : 'Wallpaper applied');
              }}
              onStartSetPattern={() => {
                setPendingPattern(null);
                setLockError(null);
                setLockMode('SET_PATTERN');
              }}
              onStartChangePattern={() => {
                setLockError(null);
                setLockMode('VERIFY_TO_CHANGE');
              }}
              onStartDisablePattern={() => {
                setLockError(null);
                setLockMode('VERIFY_TO_DISABLE');
              }}
              onLockNow={() => {
                setLockError(null);
                setLockMode('UNLOCK');
              }}
              onExportBackup={handleExportBackup}
              onImportBackup={handleImportBackup}
              onResetAllData={handleResetAllData}
            />
          )}
        </main>
      </div>

      {/* Compact Mobile Bottom Navigation Bar (total sticky <=15% viewport height) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-40 grid h-14 grid-cols-5 border-t border-slate-200 bg-white/95 backdrop-blur-md md:hidden pb-safe dark:border-slate-800 dark:bg-[#0B0F17]/95"
      >
        {[
          { id: 'home' as AppView, label: 'Home', icon: Home },
          { id: 'sites' as AppView, label: 'Sites', icon: LayoutGrid },
          { id: 'tools' as AppView, label: 'Tools', icon: Wrench },
          { id: 'history' as AppView, label: 'History', icon: Clock },
          { id: 'settings' as AppView, label: 'Settings', icon: Settings },
        ].map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveView(item.id)}
              className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
                active ? 'font-semibold' : 'text-slate-500 dark:text-slate-400'
              }`}
              style={active ? { color: config.accentColor } : undefined}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Fullscreen Pattern Lock Overlay */}
      {lockMode && (
        <PatternLockModal
          mode={lockMode}
          accentColor={config.accentColor}
          errorText={lockError}
          onComplete={handlePatternComplete}
          onCancel={
            lockMode !== 'UNLOCK'
              ? () => {
                  setLockError(null);
                  setPendingPattern(null);
                  setLockMode(null);
                }
              : undefined
          }
          onRetrySet={() => {
            setPendingPattern(null);
            setLockError(null);
            setLockMode('SET_PATTERN');
          }}
        />
      )}

      {/* Offline Connectivity Indicator */}
      <OfflineIndicator />

      {/* Lightweight Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-18 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-medium text-white shadow-xl md:bottom-6 dark:bg-[#1B2434]"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
