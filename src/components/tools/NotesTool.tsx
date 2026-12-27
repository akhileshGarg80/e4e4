import { useMemo, useState } from 'react';
import { Copy, Download, Pin, Plus, Search, Trash2 } from 'lucide-react';
import type { NoteItem } from '../../types/browser';
import { makeId } from '../../lib/browserUtils';

interface NotesToolProps {
  notes: NoteItem[];
  onChangeNotes: (notes: NoteItem[]) => void;
  accentColor: string;
  onToast: (msg: string) => void;
}

export function NotesTool({ notes, onChangeNotes, accentColor, onToast }: NotesToolProps) {
  const [selectedId, setSelectedId] = useState<string>(() => notes[0]?.id || '');
  const [query, setQuery] = useState('');

  const sortedNotes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...notes]
      .filter(
        (n) =>
          !q ||
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q)
      )
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt - a.updatedAt);
  }, [notes, query]);

  const activeNote =
    notes.find((n) => n.id === selectedId) ?? sortedNotes[0] ?? null;

  const createNote = () => {
    const fresh: NoteItem = {
      id: makeId('note'),
      title: '',
      content: '',
      pinned: false,
      updatedAt: Date.now(),
    };
    onChangeNotes([fresh, ...notes]);
    setSelectedId(fresh.id);
  };

  const updateActive = (patch: Partial<Pick<NoteItem, 'title' | 'content' | 'pinned'>>) => {
    if (!activeNote) return;
    onChangeNotes(
      notes.map((n) =>
        n.id === activeNote.id ? { ...n, ...patch, updatedAt: Date.now() } : n
      )
    );
  };

  const deleteNote = (id: string) => {
    const remaining = notes.filter((n) => n.id !== id);
    onChangeNotes(remaining);
    if (selectedId === id) {
      setSelectedId(remaining[0]?.id || '');
    }
    onToast('Note deleted');
  };

  const copyActive = async () => {
    if (!activeNote) return;
    try {
      await navigator.clipboard.writeText(activeNote.content);
      onToast('Note copied to clipboard');
    } catch {
      onToast('Copy failed — select text manually');
    }
  };

  const downloadActive = () => {
    if (!activeNote) return;
    const blob = new Blob([activeNote.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const safeTitle = (activeNote.title || 'note').toLowerCase().replace(/[^a-z0-9-]+/g, '-');
    a.download = `${safeTitle}.txt`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    onToast('Saved as .txt');
  };

  const words = activeNote?.content.trim()
    ? activeNote.content.trim().split(/\s+/).length
    : 0;
  const chars = activeNote?.content.length ?? 0;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[290px_minmax(0,1fr)]">
      {/* Notes List */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#131A26]">
        <div className="flex items-center gap-2">
          <div className="flex h-10 flex-1 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 dark:border-slate-700 dark:bg-[#0B0F17]">
            <Search className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search notes..."
              className="w-full min-w-0 bg-transparent text-xs text-slate-900 outline-none dark:text-white"
            />
          </div>
          <button
            type="button"
            onClick={createNote}
            aria-label="New note"
            style={{ backgroundColor: accentColor }}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-white hover:opacity-95"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[340px] space-y-1.5 overflow-y-auto pr-1">
          {sortedNotes.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
              No notes yet. Click + to create one.
            </p>
          ) : (
            sortedNotes.map((note) => {
              const active = activeNote?.id === note.id;
              return (
                <button
                  key={note.id}
                  type="button"
                  onClick={() => setSelectedId(note.id)}
                  className={`w-full rounded-xl p-3 text-left transition-colors ${
                    active
                      ? 'bg-slate-900 text-white dark:bg-[#1E293B]'
                      : 'hover:bg-slate-100 dark:hover:bg-[#0B0F17]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-semibold">
                      {note.title.trim() || 'Untitled Note'}
                    </span>
                    {note.pinned && <Pin className="h-3 w-3 shrink-0 text-amber-400" />}
                  </div>
                  <p
                    className={`mt-1 truncate text-[11px] ${
                      active ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {note.content.trim() || 'Empty note'}
                  </p>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Editor */}
      <div className="flex min-h-[400px] flex-col rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131A26]">
        {activeNote ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3 dark:border-slate-800">
              <input
                type="text"
                value={activeNote.title}
                onChange={(e) => updateActive({ title: e.target.value })}
                placeholder="Note title..."
                className="min-w-0 flex-1 bg-transparent font-display text-lg font-bold text-slate-900 outline-none placeholder:text-slate-400 dark:text-white"
              />
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => updateActive({ pinned: !activeNote.pinned })}
                  title={activeNote.pinned ? 'Unpin note' : 'Pin note'}
                  aria-label={activeNote.pinned ? 'Unpin note' : 'Pin note'}
                  className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                    activeNote.pinned
                      ? 'bg-amber-500/15 text-amber-500'
                      : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
                  }`}
                >
                  <Pin className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={copyActive}
                  title="Copy text"
                  aria-label="Copy text"
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                >
                  <Copy className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={downloadActive}
                  title="Download as .txt"
                  aria-label="Download as text file"
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                >
                  <Download className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => deleteNote(activeNote.id)}
                  title="Delete note"
                  aria-label="Delete note"
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-950/40"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            <textarea
              value={activeNote.content}
              onChange={(e) => updateActive({ content: e.target.value })}
              placeholder="Write notes, links, study lists, or reminders — saved automatically offline..."
              className="mt-4 flex-1 resize-none bg-transparent text-sm leading-relaxed text-slate-800 outline-none placeholder:text-slate-400 dark:text-slate-200"
            />

            <div className="mt-3 flex items-center justify-between border-t border-slate-200 pt-3 text-xs text-slate-500 tabular-nums dark:border-slate-800 dark:text-slate-400">
              <span>
                {words} words · {chars} chars
              </span>
              <span>Saved locally</span>
            </div>
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Create your first note to store text offline on PC and mobile.
            </p>
            <button
              type="button"
              onClick={createNote}
              style={{ backgroundColor: accentColor }}
              className="inline-flex h-10 items-center gap-2 rounded-lg px-4 text-xs font-semibold text-white hover:opacity-95"
            >
              <Plus className="h-4 w-4" />
              <span>Create Note</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
