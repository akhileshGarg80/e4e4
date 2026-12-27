import type { AppView } from '../types/browser';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  appName: string;
  activeView: AppView;
  onChangeView: (view: AppView) => void;
  accentColor: string;
  onInstalled?: () => void;
}

const NAV_ITEMS: { id: AppView; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'sites', label: 'Sites' },
  { id: 'tools', label: 'Tools' },
  { id: 'history', label: 'History' },
  { id: 'settings', label: 'Settings' },
];

export function Header({
  appName,
  activeView,
  onChangeView,
  accentColor,
  onInstalled,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 h-14 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0B0F17]/85">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onChangeView('home')}
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-md"
        >
          {appName.trim() || 'TurboBrowser'}
        </button>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeView(item.id)}
                className={`relative py-2 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-sm ${
                  active
                    ? 'text-slate-900 dark:text-white'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full"
                    style={{ backgroundColor: accentColor }}
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action (PWA Install button, hides when installed) */}
        <div className="flex items-center shrink-0 min-w-[40px] justify-end">
          <PWAInstallButton
            accentColor={accentColor}
            compact
            onInstalled={onInstalled}
          />
        </div>
      </div>
    </header>
  );
}
