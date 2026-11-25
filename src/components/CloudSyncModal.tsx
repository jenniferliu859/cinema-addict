import { ChangeEvent, useEffect, useRef, useState } from 'react';
import { Check, Cloud, Download, RefreshCw, Upload, X } from 'lucide-react';
import { MovieEntry } from '../types/movie';

interface CloudSyncModalProps {
  isOpen: boolean;
  workspaceKey: string;
  cloudConfigured: boolean;
  isSyncing: boolean;
  syncError: string | null;
  movies: MovieEntry[];
  onClose: () => void;
  onChangeWorkspaceKey: (nextKey: string) => void;
  onSyncNow: () => Promise<void>;
  onImportMovies: (imported: MovieEntry[]) => void;
}

export function CloudSyncModal({
  isOpen,
  workspaceKey,
  cloudConfigured,
  isSyncing,
  syncError,
  movies,
  onClose,
  onChangeWorkspaceKey,
  onSyncNow,
  onImportMovies,
}: CloudSyncModalProps) {
  const [draftKey, setDraftKey] = useState(workspaceKey);
  const [copiedMsg, setCopiedMsg] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setDraftKey(workspaceKey);
      setImportError(null);
      setCopiedMsg(null);
    }
  }, [isOpen, workspaceKey]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleApplyWorkspace = () => {
    const cleaned = draftKey.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48) || 'default';
    setDraftKey(cleaned);
    onChangeWorkspaceKey(cleaned);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(movies, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `matinee-ribbon-${workspaceKey}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setCopiedMsg('Watchlist JSON exported');
  };

  const handleImportFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed)) {
          setImportError('Expected a JSON array of movies.');
          return;
        }
        onImportMovies(parsed as MovieEntry[]);
        setCopiedMsg(`Imported ${parsed.length} entries`);
      } catch {
        setImportError('Could not read JSON file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2C1A22]/45 backdrop-blur-xs overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cloud-sync-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl bg-[#FFFCFD] border border-[#ECD6DE] rounded-2xl shadow-2xl overflow-hidden my-auto">
        <div className="px-6 py-4 border-b border-[#F2E0E6] flex items-center justify-between bg-white">
          <div className="flex items-center gap-2">
            <Cloud className="w-4 h-4 text-[#BE185D]" aria-hidden="true" />
            <h2 id="cloud-sync-title" className="font-display text-xl font-semibold text-[#2C1A22]">
              NeonDB Cloud Sync &amp; Netlify Publish
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cloud sync modal"
            className="p-2 rounded-lg text-[#7A5967] hover:text-[#2C1A22] hover:bg-[#FFF2F6] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[82vh] overflow-y-auto">
          <div className="p-4 rounded-xl bg-white border border-[#ECD6DE] space-y-2">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-[#2C1A22]">
                NeonDB Connection
              </span>
              <span
                className={`text-xs font-medium ${
                  cloudConfigured ? 'text-[#15803D]' : 'text-[#B45309]'
                }`}
              >
                {cloudConfigured
                  ? 'Connected to Neon Postgres'
                  : 'Local browser mode (awaiting DATABASE_URL)'}
              </span>
            </div>
            <p className="text-xs text-[#6B4E5A] leading-relaxed">
              {cloudConfigured
                ? 'Your watchlist, closer target dates, sticker choices, and ratings automatically sync with your Neon PostgreSQL database.'
                : 'Add your Neon connection string as DATABASE_URL in Secrets or Netlify Environment Variables to enable automatic cloud storage across devices.'}
            </p>
            {syncError && (
              <p className="text-xs text-[#DC2626]" role="alert">
                {syncError}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <label
              htmlFor="journal-sync-key"
              className="block text-xs font-medium text-[#6B4E5A]"
            >
              Journal Sync Code (use the same code on phone &amp; desktop)
            </label>
            <div className="flex gap-2">
              <input
                id="journal-sync-key"
                type="text"
                value={draftKey}
                onChange={(e) => setDraftKey(e.target.value)}
                placeholder="default"
                className="flex-1 px-3.5 py-2 min-h-[40px] rounded-lg border border-[#E5C9D3] bg-white text-sm font-mono-nums text-[#2C1A22] focus:outline-none focus:ring-2 focus:ring-[#BE185D]"
              />
              <button
                type="button"
                onClick={handleApplyWorkspace}
                className="px-4 py-2 min-h-[40px] rounded-lg border border-[#E5C9D3] bg-white text-sm font-medium text-[#2C1A22] hover:bg-[#FFF5F8] transition-colors whitespace-nowrap"
              >
                Switch Code
              </button>
              <button
                type="button"
                onClick={() => void onSyncNow()}
                disabled={isSyncing || !cloudConfigured}
                className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-lg bg-[#BE185D] text-white text-sm font-medium hover:bg-[#9D174D] disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>Sync Now</span>
              </button>
            </div>
          </div>

          <div className="border-t border-[#F2E0E6] pt-5 space-y-2.5">
            <h3 className="text-sm font-semibold text-[#2C1A22]">
              Publishing on Netlify
            </h3>
            <ol className="list-decimal list-inside space-y-1.5 text-xs text-[#654955] leading-relaxed">
              <li>
                Import this repository in Netlify (or run{' '}
                <span className="font-mono-nums text-[#2C1A22]">netlify deploy --prod</span>); build settings and API redirects are preconfigured in{' '}
                <span className="font-mono-nums text-[#2C1A22]">netlify.toml</span>.
              </li>
              <li>
                In Netlify Site configuration → Environment variables, add{' '}
                <span className="font-mono-nums text-[#2C1A22]">DATABASE_URL</span>{' '}
                (your NeonDB connection string) and{' '}
                <span className="font-mono-nums text-[#2C1A22]">GEMINI_API_KEY</span>{' '}
                (for web-search movie date lookups).
              </li>
              <li>
                Deploy — the Netlify Functions under{' '}
                <span className="font-mono-nums text-[#2C1A22]">netlify/functions/</span>{' '}
                handle <span className="font-mono-nums text-[#2C1A22]">/api/movies</span> and{' '}
                <span className="font-mono-nums text-[#2C1A22]">/api/lookup-movie</span>{' '}
                and automatically create your NeonDB table on first visit.
              </li>
            </ol>
          </div>

          <div className="border-t border-[#F2E0E6] pt-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-lg border border-[#E5C9D3] bg-white text-xs font-medium text-[#4D343E] hover:bg-[#FFF5F8] transition-colors"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Export JSON</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-lg border border-[#E5C9D3] bg-white text-xs font-medium text-[#4D343E] hover:bg-[#FFF5F8] transition-colors"
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Import JSON</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImportFile}
                className="hidden"
              />
            </div>

            {copiedMsg && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#15803D]">
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                {copiedMsg}
              </span>
            )}
            {importError && (
              <span className="text-xs text-[#DC2626]" role="alert">
                {importError}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
