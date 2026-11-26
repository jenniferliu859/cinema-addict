import { Calendar, CalendarClock, CheckCircle2, Clock, Pencil } from 'lucide-react';
import {
  calculateDigitalWindow,
  formatMediumDate,
  formatMonthYear,
  formatShortDate,
  PERFORMANCE_TIER_META,
} from '../data/studios';
import { MovieEntry } from '../types/movie';
import { StickerBadge } from './StickerBadge';

interface TimelineViewProps {
  movies: MovieEntry[];
  referenceDate: Date;
  onEditMovie: (movie: MovieEntry) => void;
  onCycleSticker: (id: string) => void;
  onOpenAddModal: () => void;
}

export function TimelineView({
  movies,
  referenceDate,
  onEditMovie,
  onCycleSticker,
  onOpenAddModal,
}: TimelineViewProps) {
  const activeMovies = movies
    .filter((m) => !m.watched)
    .map((movie) => ({
      movie,
      computed: calculateDigitalWindow(movie, referenceDate),
    }))
    .sort((a, b) => a.computed.bestEstimate.getTime() - b.computed.bestEstimate.getTime());

  // Group chronologically by month of best estimated / confirmed digital date
  const groups = new Map<string, typeof activeMovies>();
  for (const item of activeMovies) {
    const key = formatMonthYear(item.computed.bestEstimate);
    const list = groups.get(key) ?? [];
    list.push(item);
    groups.set(key, list);
  }

  return (
    <section aria-label="Digital release timeline" className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#EFE0E5] pb-5">
        <div>
          <span className="text-xs font-medium text-[#BE185D]">Chronological Planner</span>
          <h1
            className="font-display text-3xl font-semibold text-[#2C1A22] mt-1"
            style={{ textWrap: 'balance' }}
          >
            Digital &amp; VOD Release Timeline
          </h1>
          <p className="text-sm text-[#6B4E5A] mt-1">
            Movies ordered by their confirmed drop date, your closer target date, or best Tuesday PVOD estimate.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenAddModal}
          className="px-4 py-2 min-h-[40px] rounded-lg bg-[#2C1A22] text-white text-sm font-medium hover:bg-[#432935] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          Add Release to Calendar
        </button>
      </div>

      {activeMovies.length === 0 ? (
        <div className="bg-white border border-[#ECD6DE] rounded-2xl p-10 text-center">
          <Calendar className="w-8 h-8 text-[#BE185D] mx-auto mb-3" aria-hidden="true" />
          <h2 className="font-display text-xl font-semibold text-[#2C1A22]">
            No upcoming releases on your timeline
          </h2>
          <p className="text-sm text-[#6B4E5A] mt-1 mb-5">
            Add a movie from theaters or look up an upcoming release to map its expected VOD month.
          </p>
          <button
            type="button"
            onClick={onOpenAddModal}
            className="px-4 py-2 min-h-[40px] rounded-lg bg-[#BE185D] text-white text-sm font-medium hover:bg-[#9D174D] transition-colors"
          >
            Add First Movie
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {Array.from(groups.entries()).map(([monthLabel, items], idx) => (
            <div
              key={monthLabel}
              className="relative bg-white border border-[#F3CFE0] journal-card rounded-3xl overflow-visible"
            >
              <span
                aria-hidden="true"
                className={`${
                  idx % 2 === 0 ? 'washi-tape-polka' : 'washi-tape-lavender'
                } hidden sm:block absolute -top-2 left-6 w-18 h-4 -rotate-2 rounded-[2px] pointer-events-none`}
              />

              <div className="px-6 py-4 border-b border-[#F6DCE8] bg-[#FFF9FB] rounded-t-3xl flex items-center justify-between">
                <h2 className="font-display text-xl font-semibold text-[#2C1A22]">
                  {monthLabel}
                </h2>
                <span className="font-mono-nums text-xs text-[#7D5A68]">
                  {items.length} {items.length === 1 ? 'release' : 'releases'}
                </span>
              </div>

              <div className="divide-y divide-[#F5E8EC]">
                {items.map(({ movie, computed }) => (
                  <div
                    key={movie.id}
                    className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#FFFAFB] transition-colors"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="shrink-0">
                        <StickerBadge
                          stickerId={movie.stickerId}
                          rotation={movie.stickerRotation}
                          size="sm"
                          interactive
                          onClick={() => onCycleSticker(movie.id)}
                        />
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs font-medium">
                          {computed.isConfirmed ? (
                            <span className="inline-flex items-center gap-1 text-[#15803D]">
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              Confirmed
                            </span>
                          ) : computed.isPersonalEstimate ? (
                            <span className="inline-flex items-center gap-1 text-[#BE185D]">
                              <CalendarClock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              My Target Date
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[#B45309]">
                              <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              Estimated Window
                            </span>
                          )}
                          <span aria-hidden="true" className="text-[#C9A8B4]">
                            ·
                          </span>
                          <span className="text-[#7A5967] truncate">{movie.studioLabel}</span>
                        </div>

                        <h3 className="font-display text-lg font-semibold text-[#2C1A22] truncate mt-0.5">
                          {movie.title}
                        </h3>

                        <div className="text-xs text-[#7A5967] font-mono-nums mt-0.5">
                          Window: {formatShortDate(computed.windowStart)} –{' '}
                          {formatShortDate(computed.windowEnd)} ({computed.minDays}–{computed.maxDays}d) ·{' '}
                          {movie.performanceSummary ||
                            PERFORMANCE_TIER_META[movie.boxOfficeTier].shortLabel}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-6 shrink-0 pl-18 sm:pl-0">
                      <div className="sm:text-right">
                        <div className="font-mono-nums text-sm font-semibold text-[#2C1A22]">
                          {formatMediumDate(computed.bestEstimate)}
                        </div>
                        <div className="font-mono-nums text-xs text-[#BE185D] font-medium">
                          {computed.countdownLabel} · {movie.expectedStreamingService}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onEditMovie(movie)}
                        aria-label={`Edit ${movie.title}`}
                        className="p-2 min-h-[40px] min-w-[40px] rounded-lg border border-[#EED8DF] text-[#6B4E5A] hover:text-[#BE185D] hover:bg-[#FFF5F8] transition-colors flex items-center justify-center"
                      >
                        <Pencil className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
