import { FormEvent, useEffect, useState } from 'react';
import { Loader2, Search, X } from 'lucide-react';
import {
  calculateDigitalWindow,
  formatIsoDate,
  formatMediumDate,
  formatPredictionDelta,
  formatShortDate,
  PERFORMANCE_TIER_META,
  STICKER_ORDER,
  STICKERS,
  STUDIO_PROFILES,
} from '../data/studios';
import {
  BoxOfficeTier,
  GroundingSource,
  MovieEntry,
  StickerId,
  StudioKey,
} from '../types/movie';
import { StickerBadge } from './StickerBadge';

interface AddEditMovieModalProps {
  isOpen: boolean;
  editingMovie: MovieEntry | null;
  presetValues?: Partial<MovieEntry> | null;
  referenceDate: Date;
  onClose: () => void;
  onSave: (movie: MovieEntry) => void;
}

const ROTATION_OPTIONS = [-5, -3, 3, 5];

export function AddEditMovieModal({
  isOpen,
  editingMovie,
  presetValues,
  referenceDate,
  onClose,
  onSave,
}: AddEditMovieModalProps) {
  const [lookupQuery, setLookupQuery] = useState('');
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [sources, setSources] = useState<GroundingSource[]>([]);

  const [title, setTitle] = useState('');
  const [studioKey, setStudioKey] = useState<StudioKey>('universal');
  const [studioLabel, setStudioLabel] = useState('Universal');
  const [genre, setGenre] = useState('Drama');
  const [theatricalDate, setTheatricalDate] = useState('2026-11-25');
  const [boxOfficeTier, setBoxOfficeTier] = useState<BoxOfficeTier>('moderate');
  const [performanceSummary, setPerformanceSummary] = useState('');
  const [confirmedDigitalDate, setConfirmedDigitalDate] = useState('');
  const [webEstimatedDate, setWebEstimatedDate] = useState<string | null>(null);
  const [originalPredictedDate, setOriginalPredictedDate] = useState<string | null>(null);
  const [personalTargetDate, setPersonalTargetDate] = useState('');
  const [customMin, setCustomMin] = useState('');
  const [customMax, setCustomMax] = useState('');
  const [expectedStreamingService, setExpectedStreamingService] = useState('Peacock');
  const [stickerId, setStickerId] = useState<StickerId>('popcorn_bow');
  const [note, setNote] = useState('');
  const [lastCheckedAt, setLastCheckedAt] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    setLookupError(null);
    setLookupQuery('');

    if (editingMovie) {
      setTitle(editingMovie.title);
      setStudioKey(editingMovie.studioKey);
      setStudioLabel(editingMovie.studioLabel);
      setGenre(editingMovie.genre);
      setTheatricalDate(editingMovie.theatricalDate);
      setBoxOfficeTier(editingMovie.boxOfficeTier);
      setPerformanceSummary(editingMovie.performanceSummary ?? '');
      setConfirmedDigitalDate(editingMovie.confirmedDigitalDate ?? '');
      setWebEstimatedDate(editingMovie.webEstimatedDate ?? null);
      setOriginalPredictedDate(editingMovie.originalPredictedDate ?? null);
      setPersonalTargetDate(editingMovie.personalTargetDate ?? '');
      setCustomMin(
        editingMovie.customWindowMinDays ? String(editingMovie.customWindowMinDays) : ''
      );
      setCustomMax(
        editingMovie.customWindowMaxDays ? String(editingMovie.customWindowMaxDays) : ''
      );
      setExpectedStreamingService(editingMovie.expectedStreamingService);
      setStickerId(editingMovie.stickerId);
      setNote(editingMovie.note);
      setSources(editingMovie.sources ?? []);
      setLastCheckedAt(editingMovie.lastCheckedAt ?? null);
    } else {
      const initialStudio = presetValues?.studioKey ?? 'universal';
      const profile = STUDIO_PROFILES[initialStudio] ?? STUDIO_PROFILES.universal;
      setTitle(presetValues?.title ?? '');
      setStudioKey(initialStudio);
      setStudioLabel(presetValues?.studioLabel ?? profile.shortName);
      setGenre(presetValues?.genre ?? 'Feature Film');
      setTheatricalDate(presetValues?.theatricalDate ?? '2026-11-25');
      setBoxOfficeTier(presetValues?.boxOfficeTier ?? 'moderate');
      setPerformanceSummary(presetValues?.performanceSummary ?? '');
      setConfirmedDigitalDate(presetValues?.confirmedDigitalDate ?? '');
      setWebEstimatedDate(presetValues?.webEstimatedDate ?? null);
      setOriginalPredictedDate(presetValues?.originalPredictedDate ?? null);
      setPersonalTargetDate(presetValues?.personalTargetDate ?? '');
      setCustomMin('');
      setCustomMax('');
      setExpectedStreamingService(
        presetValues?.expectedStreamingService ?? profile.svodHome
      );
      setStickerId(
        STICKER_ORDER[Math.floor(Math.random() * STICKER_ORDER.length)]
      );
      setNote('');
      setSources([]);
      setLastCheckedAt(null);
    }
  }, [isOpen, editingMovie, presetValues]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleStudioChange = (nextKey: StudioKey) => {
    setStudioKey(nextKey);
    const profile = STUDIO_PROFILES[nextKey];
    if (profile) {
      setStudioLabel(profile.shortName);
      setExpectedStreamingService(profile.svodHome);
    }
  };

  const handleLookup = async () => {
    const q = lookupQuery.trim() || title.trim();
    if (!q) {
      setLookupError('Enter a movie title above to look up its release dates.');
      return;
    }

    setIsLookingUp(true);
    setLookupError(null);

    try {
      const todayIso = referenceDate.toISOString().slice(0, 10);
      const res = await fetch('/api/lookup-movie', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q, currentDate: todayIso }),
      });

      const data = await res.json();
      if (!res.ok) {
        setLookupError(data.error || 'Could not look up release details.');
        return;
      }

      if (data.title) setTitle(data.title);
      if (data.studioKey && STUDIO_PROFILES[data.studioKey as StudioKey]) {
        setStudioKey(data.studioKey as StudioKey);
      }
      if (data.studioLabel) setStudioLabel(data.studioLabel);
      if (data.genre) setGenre(data.genre);
      if (data.theatricalDate) setTheatricalDate(data.theatricalDate);
      setConfirmedDigitalDate(data.confirmedDigitalDate ?? '');
      setWebEstimatedDate(data.webEstimatedDate ?? null);
      setOriginalPredictedDate((prev) => prev || data.originalPredictedDate || null);
      setCustomMin(
        typeof data.customWindowMinDays === 'number'
          ? String(data.customWindowMinDays)
          : ''
      );
      setCustomMax(
        typeof data.customWindowMaxDays === 'number'
          ? String(data.customWindowMaxDays)
          : ''
      );
      if (data.boxOfficeTier) setBoxOfficeTier(data.boxOfficeTier);
      setPerformanceSummary(
        typeof data.performanceSummary === 'string' ? data.performanceSummary : ''
      );
      if (data.expectedStreamingService) {
        setExpectedStreamingService(data.expectedStreamingService);
      }
      if (data.note) setNote(data.note);
      if (Array.isArray(data.sources)) {
        setSources(data.sources);
      }
      setLastCheckedAt(new Date().toISOString());
    } catch {
      setLookupError('Network error while looking up movie dates. You can still enter them manually.');
    } finally {
      setIsLookingUp(false);
    }
  };

  const parsedMin = customMin ? Number(customMin) : null;
  const parsedMax = customMax ? Number(customMax) : null;

  const previewEntry: MovieEntry = {
    id: editingMovie?.id ?? 'preview',
    title: title.trim() || 'Untitled Movie',
    studioKey,
    studioLabel: studioLabel.trim() || STUDIO_PROFILES[studioKey].shortName,
    genre: genre.trim() || 'Feature Film',
    theatricalDate: theatricalDate || '2026-11-25',
    boxOfficeTier,
    performanceSummary: performanceSummary.trim() || null,
    confirmedDigitalDate: confirmedDigitalDate || null,
    webEstimatedDate: webEstimatedDate || null,
    originalPredictedDate: originalPredictedDate || null,
    personalTargetDate: personalTargetDate || null,
    customWindowMinDays:
      parsedMin && Number.isFinite(parsedMin) && parsedMin > 0 ? parsedMin : null,
    customWindowMaxDays:
      parsedMax && Number.isFinite(parsedMax) && parsedMax > 0 ? parsedMax : null,
    expectedStreamingService: expectedStreamingService.trim() || 'PVOD Stores',
    stickerId,
    stickerRotation: editingMovie?.stickerRotation ?? -3,
    pinned: editingMovie?.pinned ?? false,
    note: note.trim(),
    watched: editingMovie?.watched ?? false,
    rating: editingMovie?.rating ?? null,
    sources,
    lastCheckedAt,
    createdAt: editingMovie?.createdAt ?? new Date().toISOString(),
  };

  const previewComputed = calculateDigitalWindow(previewEntry, referenceDate);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const rotation =
      editingMovie?.stickerRotation ??
      ROTATION_OPTIONS[Math.floor(Math.random() * ROTATION_OPTIONS.length)];

    const resolvedOriginalPredicted =
      originalPredictedDate ||
      formatIsoDate(previewComputed.originalPredictedEstimate);

    onSave({
      ...previewEntry,
      originalPredictedDate: resolvedOriginalPredicted,
      id: editingMovie?.id ?? `movie-${Date.now()}`,
      stickerRotation: rotation,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2C1A22]/45 backdrop-blur-xs overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="movie-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-2xl bg-[#FFF9FB] border border-[#F3CFE0] rounded-3xl shadow-2xl my-auto overflow-hidden">
        <div className="px-6 py-4 border-b border-[#F5D6E3] flex items-center justify-between bg-gradient-to-r from-[#FFF1F6] via-[#FFF8FB] to-white">
          <h2 id="movie-modal-title" className="font-display text-xl font-semibold text-[#831843]">
            {editingMovie ? 'Edit Movie Release' : 'Add Movie to Watchlist'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-lg text-[#7A5967] hover:text-[#2C1A22] hover:bg-[#FFF2F6] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {!editingMovie && (
            <div className="pb-5 border-b border-[#F2E0E6]">
              <label
                htmlFor="smart-movie-lookup"
                className="block text-xs font-semibold text-[#BE185D] mb-1.5"
              >
                Check Release Sites (DVDReleaseDates, WhenToStream &amp; Global)
              </label>
              <div className="flex gap-2">
                <input
                  id="smart-movie-lookup"
                  type="text"
                  value={lookupQuery}
                  onChange={(e) => setLookupQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleLookup();
                    }
                  }}
                  placeholder="Type any movie title (e.g. Wicked: For Good, Sinners, Moana)..."
                  className="flex-1 px-3.5 py-2 min-h-[40px] rounded-lg border border-[#E5C9D3] bg-white text-sm text-[#2C1A22] placeholder:text-[#A98895] focus:outline-none focus:ring-2 focus:ring-[#BE185D]"
                />
                <button
                  type="button"
                  onClick={handleLookup}
                  disabled={isLookingUp}
                  className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-lg bg-[#2C1A22] text-white text-sm font-medium hover:bg-[#432935] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
                >
                  {isLookingUp ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      <span>Searching...</span>
                    </>
                  ) : (
                    <>
                      <Search className="w-4 h-4" aria-hidden="true" />
                      <span>Look Up</span>
                    </>
                  )}
                </button>
              </div>
              {lookupError && (
                <p className="text-xs text-[#DC2626] mt-2" role="alert">
                  {lookupError}
                </p>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label
                htmlFor="movie-title"
                className="block text-xs font-medium text-[#6B4E5A] mb-1"
              >
                Movie Title
              </label>
              <input
                id="movie-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Practical Magic 2"
                className="w-full px-3.5 py-2 min-h-[40px] rounded-lg border border-[#E5C9D3] bg-white text-sm text-[#2C1A22] focus:outline-none focus:ring-2 focus:ring-[#BE185D]"
              />
            </div>

            <div>
              <label
                htmlFor="movie-studio"
                className="block text-xs font-medium text-[#6B4E5A] mb-1"
              >
                Studio / Distributor
              </label>
              <select
                id="movie-studio"
                value={studioKey}
                onChange={(e) => handleStudioChange(e.target.value as StudioKey)}
                className="w-full px-3.5 py-2 min-h-[40px] rounded-lg border border-[#E5C9D3] bg-white text-sm text-[#2C1A22] focus:outline-none focus:ring-2 focus:ring-[#BE185D]"
              >
                {Object.values(STUDIO_PROFILES).map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="movie-genre"
                className="block text-xs font-medium text-[#6B4E5A] mb-1"
              >
                Genre
              </label>
              <input
                id="movie-genre"
                type="text"
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                placeholder="e.g. Romantic Comedy"
                className="w-full px-3.5 py-2 min-h-[40px] rounded-lg border border-[#E5C9D3] bg-white text-sm text-[#2C1A22] focus:outline-none focus:ring-2 focus:ring-[#BE185D]"
              />
            </div>

            <div>
              <label
                htmlFor="movie-theatrical"
                className="block text-xs font-medium text-[#6B4E5A] mb-1"
              >
                Theatrical Release Date
              </label>
              <input
                id="movie-theatrical"
                type="date"
                required
                value={theatricalDate}
                onChange={(e) => setTheatricalDate(e.target.value)}
                className="w-full px-3.5 py-2 min-h-[40px] rounded-lg border border-[#E5C9D3] bg-white text-sm font-mono-nums text-[#2C1A22] focus:outline-none focus:ring-2 focus:ring-[#BE185D]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor="movie-personal-target"
                  className="block text-xs font-medium text-[#BE185D]"
                >
                  My Closer Target Date (Optional)
                </label>
                {personalTargetDate && (
                  <button
                    type="button"
                    onClick={() => setPersonalTargetDate('')}
                    className="text-[11px] text-[#7A5967] hover:text-[#BE185D]"
                  >
                    Clear
                  </button>
                )}
              </div>
              <input
                id="movie-personal-target"
                type="date"
                value={personalTargetDate}
                onChange={(e) => setPersonalTargetDate(e.target.value)}
                className="w-full px-3.5 py-2 min-h-[40px] rounded-lg border border-[#E5C9D3] bg-white text-sm font-mono-nums text-[#2C1A22] focus:outline-none focus:ring-2 focus:ring-[#BE185D]"
              />
            </div>

            <div>
              <label
                htmlFor="movie-confirmed-digital"
                className="block text-xs font-medium text-[#6B4E5A] mb-1"
              >
                Confirmed Official Date (Optional)
              </label>
              <input
                id="movie-confirmed-digital"
                type="date"
                value={confirmedDigitalDate}
                onChange={(e) => setConfirmedDigitalDate(e.target.value)}
                className="w-full px-3.5 py-2 min-h-[40px] rounded-lg border border-[#E5C9D3] bg-white text-sm font-mono-nums text-[#2C1A22] focus:outline-none focus:ring-2 focus:ring-[#BE185D]"
              />
            </div>

            <div className="sm:col-span-2">
              <span className="block text-xs font-medium text-[#6B4E5A] mb-1">
                How It&apos;s Performing (Adjusts Expected Release Window)
              </span>
              <div className="grid grid-cols-3 gap-1 p-1 bg-[#FAF1F4] rounded-lg">
                {(['indie', 'moderate', 'blockbuster'] as BoxOfficeTier[]).map((tierId) => (
                  <button
                    key={tierId}
                    type="button"
                    onClick={() => {
                      setBoxOfficeTier(tierId);
                      setWebEstimatedDate(null);
                      setCustomMin('');
                      setCustomMax('');
                    }}
                    className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors ${
                      boxOfficeTier === tierId
                        ? 'bg-white text-[#BE185D] shadow-xs'
                        : 'text-[#6B4E5A] hover:text-[#2C1A22]'
                    }`}
                  >
                    {PERFORMANCE_TIER_META[tierId].shortLabel}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-[#7A5967] mt-1">
                {PERFORMANCE_TIER_META[boxOfficeTier].hint}
              </p>
            </div>

            <div>
              <label
                htmlFor="movie-performance-summary"
                className="block text-xs font-medium text-[#6B4E5A] mb-1"
              >
                Box Office / Performance Summary
              </label>
              <input
                id="movie-performance-summary"
                type="text"
                value={performanceSummary}
                onChange={(e) => setPerformanceSummary(e.target.value)}
                placeholder="e.g. $76.1M gross · Quick drop"
                className="w-full px-3.5 py-2 min-h-[40px] rounded-lg border border-[#E5C9D3] bg-white text-sm text-[#2C1A22] focus:outline-none focus:ring-2 focus:ring-[#BE185D]"
              />
            </div>

            <div>
              <label
                htmlFor="movie-streaming"
                className="block text-xs font-medium text-[#6B4E5A] mb-1"
              >
                Expected Streaming Home
              </label>
              <input
                id="movie-streaming"
                type="text"
                value={expectedStreamingService}
                onChange={(e) => setExpectedStreamingService(e.target.value)}
                placeholder="e.g. Peacock, Max, Disney+"
                className="w-full px-3.5 py-2 min-h-[40px] rounded-lg border border-[#E5C9D3] bg-white text-sm text-[#2C1A22] focus:outline-none focus:ring-2 focus:ring-[#BE185D]"
              />
            </div>

            <div className="sm:col-span-2 grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="movie-custom-min"
                  className="block text-xs font-medium text-[#6B4E5A] mb-1"
                >
                  Min Days (Opt.)
                </label>
                <input
                  id="movie-custom-min"
                  type="number"
                  min={7}
                  max={180}
                  value={customMin}
                  onChange={(e) => setCustomMin(e.target.value)}
                  placeholder="Auto"
                  className="w-full px-3 py-2 min-h-[40px] rounded-lg border border-[#E5C9D3] bg-white text-sm font-mono-nums text-[#2C1A22] focus:outline-none focus:ring-2 focus:ring-[#BE185D]"
                />
              </div>

              <div>
                <label
                  htmlFor="movie-custom-max"
                  className="block text-xs font-medium text-[#6B4E5A] mb-1"
                >
                  Max Days (Opt.)
                </label>
                <input
                  id="movie-custom-max"
                  type="number"
                  min={7}
                  max={200}
                  value={customMax}
                  onChange={(e) => setCustomMax(e.target.value)}
                  placeholder="Auto"
                  className="w-full px-3 py-2 min-h-[40px] rounded-lg border border-[#E5C9D3] bg-white text-sm font-mono-nums text-[#2C1A22] focus:outline-none focus:ring-2 focus:ring-[#BE185D]"
                />
              </div>
            </div>
          </div>

          <div className="py-3 px-4 rounded-xl bg-[#FFF4F7] border border-[#F2D5DF] space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-xs font-medium text-[#8B5E6E]">
                  {previewComputed.isConfirmed
                    ? 'Confirmed Global Date'
                    : previewComputed.isPersonalEstimate
                      ? 'Your Closer Target Date'
                      : 'Best Predicted Calculated Date'}
                </span>
                <div className="font-mono-nums text-base font-semibold text-[#BE185D]">
                  {formatMediumDate(previewComputed.bestEstimate)}
                </div>
              </div>
              <div className="text-right">
                <span className="text-xs font-medium text-[#8B5E6E]">Studio Time Frame</span>
                <div className="font-mono-nums text-xs font-medium text-[#4D343E]">
                  {formatShortDate(previewComputed.windowStart)} –{' '}
                  {formatShortDate(previewComputed.windowEnd)} ({previewComputed.minDays}–
                  {previewComputed.maxDays}d)
                </div>
              </div>
            </div>
            <div className="pt-1.5 border-t border-dashed border-[#F0CCD9] flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-[#7D5564]">
                {previewComputed.isConfirmed
                  ? 'Would Have Predicted (Pre-Confirm):'
                  : 'Original Predicted Date:'}
              </span>
              <span className="font-mono-nums font-medium text-[#4D343E]">
                {formatMediumDate(previewComputed.originalPredictedEstimate)}
                {previewComputed.predictionDeltaDays !== 0 || previewComputed.isConfirmed
                  ? ` · ${formatPredictionDelta(
                      previewComputed.predictionDeltaDays,
                      previewComputed.isConfirmed
                    )}`
                  : ''}
              </span>
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-[#6B4E5A] mb-2">
              Pick a Die-Cut Sticker (8 Collectible Stickers)
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {STICKER_ORDER.map((id) => {
                const selected = stickerId === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setStickerId(id)}
                    className={`p-2.5 rounded-2xl border flex flex-col items-center gap-1.5 transition-all ${
                      selected
                        ? 'border-[#DB2777] bg-[#FFEBF3] shadow-[0_4px_12px_rgba(219,39,119,0.14)] scale-[1.02]'
                        : 'border-[#F3CFE0] bg-white hover:border-[#EC4899]/50 hover:bg-[#FFF6FA]'
                    }`}
                  >
                    <StickerBadge stickerId={id} size="sm" />
                    <span className="text-[11px] font-medium text-[#4D343E]">
                      {STICKERS[id].label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="movie-note"
              className="block text-xs font-medium text-[#6B4E5A] mb-1"
            >
              Watchlist Note
            </label>
            <textarea
              id="movie-note"
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Any cozy watch-night plans, box office notes, or PVOD updates..."
              className="w-full px-3.5 py-2 rounded-lg border border-[#E5C9D3] bg-white text-sm text-[#2C1A22] focus:outline-none focus:ring-2 focus:ring-[#BE185D]"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#F2E0E6]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 min-h-[40px] rounded-lg border border-[#E5C9D3] text-sm font-medium text-[#4D343E] hover:bg-[#FFF5F8] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 min-h-[40px] rounded-lg bg-[#BE185D] text-white text-sm font-medium hover:bg-[#9D174D] transition-colors"
            >
              {editingMovie ? 'Save Changes' : 'Add to Watchlist'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
