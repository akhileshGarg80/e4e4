import { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  accentColor: string;
  compact?: boolean;
  onInstalled?: () => void;
}

export function PWAInstallButton({
  accentColor,
  compact = false,
  onInstalled,
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleInstallClick = async () => {
    if (isInstallable) {
      const ok = await install();
      if (ok) onInstalled?.();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleInstallClick}
        style={{ backgroundColor: accentColor }}
        className={`inline-flex items-center justify-center gap-2 rounded-lg font-semibold text-white transition-transform hover:opacity-95 active:scale-[0.98] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-500 ${
          compact ? 'h-9 px-3 text-xs' : 'h-10 px-4 text-xs'
        }`}
      >
        <Download className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{compact ? 'Install' : 'Install App'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          onClick={() => setShowGuide(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Install TurboBrowser"
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl dark:border-slate-800 dark:bg-[#131A26] dark:text-slate-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-bold">
                  Install TurboBrowser App
                </h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Works offline on Windows, macOS, Linux, Android, and iPhone.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install guide"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {isIOS ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0E1523]">
                  <p className="font-semibold text-slate-900 dark:text-white">
                    iPhone / iPad (Safari)
                  </p>
                  <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-xs text-slate-600 dark:text-slate-400">
                    <li>
                      Tap the <Share className="inline h-3.5 w-3.5 align-text-bottom" />{' '}
                      <strong>Share</strong> button in Safari.
                    </li>
                    <li>
                      Scroll down and tap <strong>Add to Home Screen</strong>.
                    </li>
                    <li>
                      Tap <strong>Add</strong> to launch TurboBrowser like a native app.
                    </li>
                  </ol>
                </div>
              ) : (
                <>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0E1523]">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      Windows / Mac / Linux (Chrome or Edge)
                    </p>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                      Click the <strong>Install</strong> icon inside the browser address bar, or open browser menu → <strong>Install TurboBrowser</strong> (or Save and share → Install page as app).
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0E1523]">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      Android (Chrome / Edge / Brave)
                    </p>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                      Tap the browser menu (<strong>⋮</strong>) → <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                    </p>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              style={{ backgroundColor: accentColor }}
              className="mt-5 h-10 w-full rounded-xl text-sm font-semibold text-white transition-opacity hover:opacity-95"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
