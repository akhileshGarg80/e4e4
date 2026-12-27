import React, { useState } from 'react';
import { Download, Lock, Moon, RotateCcw, Sun, Upload } from 'lucide-react';
import type { BrowserConfig, HomeTemplateId, SearchEngineId } from '../types/browser';
import { ACCENT_SWATCHES, BUILT_IN_WALLPAPERS, HOME_TEMPLATES } from '../lib/browserUtils';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsPanelProps {
  config: BrowserConfig;
  isDark: boolean;
  homeTemplate: HomeTemplateId;
  wallpaperId: string;
  appLockEnabled: boolean;
  onUpdateConfig: (patch: Partial<BrowserConfig>) => void;
  onToggleTheme: () => void;
  onChangeHomeTemplate: (tpl: HomeTemplateId) => void;
  onChangeWallpaper: (id: string) => void;
  onStartSetPattern: () => void;
  onStartChangePattern: () => void;
  onStartDisablePattern: () => void;
  onLockNow: () => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
  onResetAllData: () => void;
}

export function SettingsPanel({
  config,
  isDark,
  homeTemplate,
  wallpaperId,
  appLockEnabled,
  onUpdateConfig,
  onToggleTheme,
  onChangeHomeTemplate,
  onChangeWallpaper,
  onStartSetPattern,
  onStartChangePattern,
  onStartDisablePattern,
  onLockNow,
  onExportBackup,
  onImportBackup,
  onResetAllData,
}: SettingsPanelProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onImportBackup(file);
    e.target.value = '';
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Settings &amp; Personalization
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Customize TurboBrowser for Windows, Mac, Linux, Android, and iPhone.
        </p>
      </div>

      {/* Install PWA Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131A26]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Install as App (PWA)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Pin TurboBrowser to your Windows taskbar, desktop, or mobile home screen for instant offline launch.
            </p>
          </div>
          <PWAInstallButton accentColor={config.accentColor} />
        </div>
      </section>

      {/* Appearance */}
      <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131A26]">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
          Appearance
        </h2>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-sm font-semibold text-slate-900 dark:text-white">Theme Mode</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Switch between Light and Dark mode.
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0B0F17] dark:text-slate-100"
          >
            {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-slate-600" />}
            <span>{isDark ? 'Switch to Light' : 'Switch to Dark'}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4 dark:border-slate-800">
          <div>
            <div className="text-sm font-semibold text-slate-900 dark:text-white">Accent Color</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Highlights active tabs, buttons, and controls.
            </div>
          </div>
          <div className="flex items-center gap-2" role="group" aria-label="Accent color">
            {ACCENT_SWATCHES.map((sw) => (
              <button
                key={sw.value}
                type="button"
                title={sw.name}
                onClick={() => onUpdateConfig({ accentColor: sw.value })}
                className={`h-8 w-8 rounded-full transition-transform ${
                  config.accentColor === sw.value
                    ? 'scale-110 ring-2 ring-slate-900 ring-offset-2 dark:ring-white dark:ring-offset-[#131A26]'
                    : ''
                }`}
                style={{ backgroundColor: sw.value }}
              />
            ))}
          </div>
        </div>

        <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
          <div className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">
            Home Template
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {HOME_TEMPLATES.map((tpl) => {
              const active = homeTemplate === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => onChangeHomeTemplate(tpl.id)}
                  style={active ? { borderColor: config.accentColor } : undefined}
                  className={`rounded-xl border p-3.5 text-left transition-colors ${
                    active
                      ? 'bg-slate-50 dark:bg-[#0B0F17]'
                      : 'border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    {tpl.shortLabel}
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                    {tpl.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="text-sm font-semibold text-slate-900 dark:text-white">
              Home Wallpaper ({BUILT_IN_WALLPAPERS.length} HD)
            </div>
            {wallpaperId !== 'none' && (
              <button
                type="button"
                onClick={() => onChangeWallpaper('none')}
                className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              >
                Use Solid Color
              </button>
            )}
          </div>
          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
            <button
              type="button"
              onClick={() => onChangeWallpaper('none')}
              style={wallpaperId === 'none' ? { borderColor: config.accentColor } : undefined}
              className="flex h-16 items-center justify-center rounded-xl border-2 border-slate-200 bg-slate-100 text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-[#0B0F17] dark:text-slate-300"
            >
              Solid
            </button>
            {BUILT_IN_WALLPAPERS.map((wp) => {
              const active = wallpaperId === wp.id;
              return (
                <button
                  key={wp.id}
                  type="button"
                  onClick={() => onChangeWallpaper(wp.id)}
                  title={wp.label}
                  style={active ? { borderColor: config.accentColor } : undefined}
                  className={`relative h-16 overflow-hidden rounded-xl border-2 transition-transform hover:scale-[1.03] ${
                    active ? 'ring-2 ring-blue-500/40' : 'border-transparent'
                  }`}
                >
                  <img
                    src={wp.url}
                    alt={wp.label}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                  <span className="sr-only">{wp.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Search & Browsing Preferences */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131A26]">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
          Search &amp; Links
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="cfg-name" className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Hub Name
            </label>
            <input
              id="cfg-name"
              type="text"
              value={config.appName}
              onChange={(e) => onUpdateConfig({ appName: e.target.value })}
              className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-[#0B0F17] dark:text-white"
            />
          </div>
          <div>
            <label htmlFor="cfg-engine" className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Default Search Engine
            </label>
            <select
              id="cfg-engine"
              value={config.searchEngine}
              onChange={(e) => onUpdateConfig({ searchEngine: e.target.value as SearchEngineId })}
              className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-900 outline-none dark:border-slate-700 dark:bg-[#0B0F17] dark:text-white"
            >
              <option value="google">Google</option>
              <option value="duckduckgo">DuckDuckGo</option>
              <option value="bing">Bing</option>
            </select>
          </div>
        </div>

        <label className="flex cursor-pointer items-center justify-between gap-4 border-t border-slate-100 pt-4 dark:border-slate-800">
          <div>
            <div className="text-sm font-semibold text-slate-900 dark:text-white">
              Open links in a new browser tab
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Keeps TurboBrowser open while you browse websites.
            </div>
          </div>
          <input
            type="checkbox"
            checked={config.openInNewTab}
            onChange={(e) => onUpdateConfig({ openInNewTab: e.target.checked })}
            className="h-4 w-4 accent-blue-500"
          />
        </label>
      </section>

      {/* Pattern Lock */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131A26]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-500">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                3×3 Pattern Lock
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {appLockEnabled
                  ? 'Enabled — protects your shortcuts, history, and notes on open.'
                  : 'Off — set a pattern to lock TurboBrowser on shared PCs or phones.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {appLockEnabled ? (
              <>
                <button
                  type="button"
                  onClick={onLockNow}
                  style={{ backgroundColor: config.accentColor }}
                  className="h-9 rounded-lg px-3.5 text-xs font-semibold text-white hover:opacity-95"
                >
                  Lock Now
                </button>
                <button
                  type="button"
                  onClick={onStartChangePattern}
                  className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0B0F17] dark:text-slate-100"
                >
                  Change
                </button>
                <button
                  type="button"
                  onClick={onStartDisablePattern}
                  className="h-9 rounded-lg border border-red-200 bg-red-50 px-3.5 text-xs font-semibold text-red-600 hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400"
                >
                  Turn Off
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onStartSetPattern}
                style={{ backgroundColor: config.accentColor }}
                className="h-9 rounded-lg px-4 text-xs font-semibold text-white hover:opacity-95"
              >
                Set Pattern
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Backup / Restore / Reset */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131A26]">
        <div>
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Backup &amp; Transfer (PC ↔ Mobile)
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Export your sites, spaces, bookmarks, notes, and settings as a JSON file to restore on any device.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onExportBackup}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0B0F17] dark:text-slate-100"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export Backup JSON</span>
          </button>

          <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0B0F17] dark:text-slate-100">
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Restore Backup</span>
            <input type="file" accept="application/json" onChange={handleFileChange} className="hidden" />
          </label>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 text-xs font-semibold text-red-600 hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset All Data</span>
            </button>
          ) : (
            <div className="inline-flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetAllData();
                  setConfirmReset(false);
                }}
                className="h-10 rounded-lg bg-red-600 px-4 text-xs font-semibold text-white hover:bg-red-700"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="h-10 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
