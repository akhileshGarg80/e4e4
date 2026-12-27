import React, { useEffect, useState } from 'react';
import {
  Copy,
  ExternalLink,
  Music2,
  Play,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import type { MediaQueueItem } from '../../types/browser';
import { getDisplayHost, makeId, normalizeUrlInput } from '../../lib/browserUtils';

interface MediaHubToolProps {
  queue: MediaQueueItem[];
  onChangeQueue: (items: MediaQueueItem[]) => void;
  accentColor: string;
  openInNewTab: boolean;
  onRecordOpen: (title: string, url: string) => void;
  onToast: (msg: string) => void;
}

const STREAM_LINKS = [
  { name: 'YouTube Music', url: 'https://music.youtube.com', desc: 'Ad-ready web player' },
  { name: 'YouTube', url: 'https://www.youtube.com', desc: 'Videos & Shorts' },
  { name: 'Spotify Web', url: 'https://open.spotify.com', desc: 'Music & Podcasts' },
  { name: 'SoundCloud', url: 'https://soundcloud.com', desc: 'Audio tracks & mixes' },
];

export function MediaHubTool({
  queue,
  onChangeQueue,
  accentColor,
  openInNewTab,
  onRecordOpen,
  onToast,
}: MediaHubToolProps) {
  const [urlInput, setUrlInput] = useState('');
  const [titleInput, setTitleInput] = useState('');
  const [kind, setKind] = useState<MediaQueueItem['kind']>('video');

  const [localMediaUrl, setLocalMediaUrl] = useState<string | null>(null);
  const [localMediaName, setLocalMediaName] = useState('');
  const [localMediaType, setLocalMediaType] = useState<'audio' | 'video'>('audio');

  useEffect(() => {
    return () => {
      if (localMediaUrl) URL.revokeObjectURL(localMediaUrl);
    };
  }, [localMediaUrl]);

  const handleLocalFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (localMediaUrl) URL.revokeObjectURL(localMediaUrl);
    const nextUrl = URL.createObjectURL(file);
    const isVideo = file.type.startsWith('video/');
    setLocalMediaUrl(nextUrl);
    setLocalMediaName(file.name);
    setLocalMediaType(isVideo ? 'video' : 'audio');

    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: file.name.replace(/\.[^.]+$/, ''),
        artist: 'TurboBrowser Local Player',
      });
    }
    onToast(`Playing ${file.name}`);
  };

  const handleAddQueue = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = normalizeUrlInput(urlInput);
    if (!normalized) return;
    const item: MediaQueueItem = {
      id: makeId('media'),
      title: titleInput.trim() || getDisplayHost(normalized),
      url: normalized,
      kind,
      addedAt: Date.now(),
    };
    onChangeQueue([item, ...queue]);
    setUrlInput('');
    setTitleInput('');
    onToast('Saved to Media Queue');
  };

  const handleCopy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      onToast('Link copied');
    } catch {
      onToast('Could not copy link');
    }
  };

  return (
    <div className="space-y-6">
      {/* Quick Streaming Launchers */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {STREAM_LINKS.map((item) => (
          <a
            key={item.url}
            href={item.url}
            target={openInNewTab ? '_blank' : '_self'}
            rel="noopener noreferrer"
            onClick={() => onRecordOpen(item.name, item.url)}
            className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-[#131A26] dark:hover:border-slate-700"
          >
            <div className="flex min-w-0 items-center gap-3">
              <div
                style={{ backgroundColor: accentColor }}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white"
              >
                <Music2 className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                  {item.name}
                </div>
                <div className="truncate text-xs text-slate-500 dark:text-slate-400">
                  {item.desc}
                </div>
              </div>
            </div>
            <ExternalLink className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
          </a>
        ))}
      </div>

      {/* Offline Local Audio / Video Player */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131A26]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Local Media Player
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Play MP3, WAV, MP4, or WebM files from your PC or phone offline with lock-screen media controls.
            </p>
          </div>
          <label
            style={{ backgroundColor: accentColor }}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg px-4 text-xs font-semibold text-white hover:opacity-95"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Open Audio / Video</span>
            <input
              type="file"
              accept="audio/*,video/*"
              onChange={handleLocalFile}
              className="hidden"
            />
          </label>
        </div>

        {localMediaUrl ? (
          <div className="mt-4 rounded-xl bg-slate-100 p-4 dark:bg-[#0B0F17]">
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
              <Play className="h-3.5 w-3.5 text-blue-500" aria-hidden="true" />
              <span className="truncate">{localMediaName}</span>
            </div>
            {localMediaType === 'video' ? (
              <video
                src={localMediaUrl}
                controls
                className="max-h-[360px] w-full rounded-lg bg-black"
              />
            ) : (
              <audio src={localMediaUrl} controls className="w-full" />
            )}
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-xs text-slate-500 dark:border-slate-700 dark:bg-[#0B0F17] dark:text-slate-400">
            No file loaded yet. Choose any local audio or video file to play instantly.
          </div>
        )}
      </div>

      {/* Watch / Read Later Link Saver */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131A26]">
        <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
          Save Links for Later
        </h3>
        <form onSubmit={handleAddQueue} className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_1fr_130px_auto]">
          <input
            type="text"
            value={titleInput}
            onChange={(e) => setTitleInput(e.target.value)}
            placeholder="Title (optional)"
            className="h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-[#0B0F17] dark:text-white"
          />
          <input
            type="text"
            required
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="Paste video, song, or article URL"
            className="h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 font-mono text-xs text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-[#0B0F17] dark:text-white"
          />
          <select
            aria-label="Link type"
            value={kind}
            onChange={(e) => setKind(e.target.value as MediaQueueItem['kind'])}
            className="h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-800 outline-none dark:border-slate-700 dark:bg-[#0B0F17] dark:text-slate-200"
          >
            <option value="video">Video</option>
            <option value="music">Music</option>
            <option value="article">Article</option>
            <option value="image">Image</option>
          </select>
          <button
            type="submit"
            style={{ backgroundColor: accentColor }}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg px-4 text-xs font-semibold text-white hover:opacity-95"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Save</span>
          </button>
        </form>

        <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
          {queue.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
              Your saved queue is empty. Paste any link above to keep it handy offline.
            </p>
          ) : (
            queue.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-3 py-3">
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
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="capitalize">{item.kind}</span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate font-mono">{getDisplayHost(item.url)}</span>
                  </div>
                </a>
                <div className="flex items-center shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCopy(item.url)}
                    aria-label="Copy link"
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-white"
                  >
                    <Copy className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onChangeQueue(queue.filter((q) => q.id !== item.id));
                      onToast('Removed from queue');
                    }}
                    aria-label="Remove item"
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
    </div>
  );
}
