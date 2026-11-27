import { useState } from 'react';
import {
  CalendarCheck,
  CalendarClock,
  CheckCircle2,
  Clock,
  ExternalLink,
  Heart,
  Pencil,
  Pin,
  RefreshCw,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  addDays,
  calculateDigitalWindow,
  diffCalendarDays,
  formatIsoDate,
  formatMediumDate,
  formatPredictionDelta,
  formatShortDate,
  parseLocalDate,
  PERFORMANCE_TIER_META,
} from '../data/studios';
import { BoxOfficeTier, MovieEntry, ReleaseStatus } from '../types/movie';
import { StickerBadge } from './StickerBadge';

interface MovieCardProps {
  movie: MovieEntry;
  referenceDate: Date;
  isRefreshing?: boolean;
  refreshNotice?: string | null;
  onEdit: (movie: MovieEntry) => void;
  onUpdateTargetDate: (id: string, nextDate: string | null) => void;
  onUpdatePerformance: (id: string, tier: BoxOfficeTier) => void;
  onRefreshFromWeb: (movie: MovieEntry) => void;
  onToggleWatched: (id: string) => void;
  onTogglePinned: (id: string) => void;
  onDelete: (id: string) => void;
  onCycleSticker: (id: string) => void;
  onRateMovie?: (id: string, rating: number) => void;
}

const STATUS_STYLE: Record<
  ReleaseStatus,
  { textClass: string; barClass: string; Icon: typeof Clock }
> = {
  out_now: {
    textClass: 'text-[#BE185D]',
    barClass: 'bg-[#BE185D]',
    Icon: CheckCircle2,
  },
  confirmed_upcoming: {
    textClass: 'text-[#15803D]',
    barClass: 'bg-[#16A34A]',
    Icon: CalendarCheck,
  },
  personal_estimate: {
    textClass: 'text-[#BE185D]',
    barClass: 'bg-[#EC4899]',
    Icon: CalendarClock,
  },
  window_open: {
    textClass: 'text-[#B45309]',
    barClass: 'bg-[#D97706]',
    Icon: Clock,
  },
  in_theaters: {
    textClass: 'text-[#6D28D9]',
    barClass: 'bg-[#8B5CF6]',
    Icon: Clock,
  },
  watched: {
    textClass: 'text-[#15803D]',
    barClass: 'bg-[#16A34A]',
    Icon: CheckCircle2,
  },
};

const WASHI_TAPES = [
  'washi-tape-polka',
  'washi-tape-gingham',
  'washi-tape-lavender',
  'washi-tape-butter',
];

function pickWashiTapeClass(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  }
  return WASHI_TAPES[hash % WASHI_TAPES.length];
}

export function MovieCard({
  movie,
  referenceDate,
  isRefreshing = false,
  refreshNotice = null,
  onEdit,
  onUpdateTargetDate,
  onUpdatePerformance,
  onRefreshFromWeb,
  onToggleWatched,
  onTogglePinned,
  onDelete,
  onCycleSticker,
  onRateMovie,
}: MovieCardProps) {
  const [adjustingDate, setAdjustingDate] = useState(false);
  const computed = calculateDigitalWindow(movie, referenceDate);
  const { textClass, barClass, Icon } = STATUS_STYLE[computed.status];
  const theatricalDateObj = parseLocalDate(movie.theatricalDate);
  const currentTargetIso = formatIsoDate(computed.bestEstimate);
  const performanceMeta = PERFORMANCE_TIER_META[movie.boxOfficeTier];
  const washiClass = movie.pinned && !movie.watched ? 'washi-tape-pink' : pickWashiTapeClass(movie.id);

  const handleNudge = (deltaDays: number) => {
    const shifted = addDays(computed.bestEstimate, deltaDays);
    onUpdateTargetDate(movie.id, formatIsoDate(shifted));
  };

  const checkedDateLabel = movie.lastCheckedAt
    ? formatShortDate(new Date(movie.lastCheckedAt))
    : null;

  return (
    <article className="group relative bg-gradient-to-b from-[#FFF9FB] via-white to-white border border-[#F3CFE0] journal-card rounded-3xl p-5 pt-6 flex flex-col justify-between transition-all duration-200 hover:border-[#EC4899]/50">
      <span
        aria-hidden="true"
        className={`${washiClass} absolute -top-2 left-6 ${
          movie.pinned && !movie.watched ? 'w-16 -rotate-2' : 'w-14 rotate-1'
        } h-4 rounded-[2px] pointer-events-none`}
      />

      <div>
        <div className="flex items-start justify-between gap-3 mb-2">
          <div className="pt-1 min-w-0">
            <div className={`inline-flex items-center gap-1.5 text-xs font-semibold ${textClass}`}>
              <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{computed.statusLabel}</span>
              <span aria-hidden="true" className="text-[#C9A8B4]">
                ·
              </span>
              <span className="font-mono-nums">{computed.countdownLabel}</span>
            </div>

            <h2
              className="font-display text-xl font-semibold text-[#2C1A22] leading-snug mt-1.5 pr-1"
              style={{ textWrap: 'balance' }}
            >
              {movie.title}
            </h2>

            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-[#7A5967] mt-1">
              <span>{movie.studioLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{movie.genre}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-nums">
                Theaters {formatShortDate(theatricalDateObj)}
              </span>
              {checkedDateLabel && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-nums">Checked {checkedDateLabel}</span>
                </>
              )}
            </div>
          </div>

          <div className="shrink-0 -mt-1 -mr-1">
            <StickerBadge
              stickerId={movie.stickerId}
              rotation={movie.stickerRotation}
              size="md"
              interactive
              onClick={() => onCycleSticker(movie.id)}
              title="Click to swap sticker"
            />
          </div>
        </div>

        <div className="border-t border-[#F4E6EB] pt-3.5 mt-3 space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <div className="text-[11px] font-medium text-[#8D6876]">
                {computed.isConfirmed
                  ? 'Confirmed Global Date'
                  : computed.isPersonalEstimate
                    ? 'My Closer Target Date'
                    : 'Best Predicted Date'}
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono-nums text-base font-semibold text-[#2C1A22]">
                  {formatMediumDate(computed.bestEstimate)}
                </span>
                {!movie.watched && !computed.isConfirmed && (
                  <button
                    type="button"
                    onClick={() => setAdjustingDate((prev) => !prev)}
                    className="text-[11px] font-medium text-[#BE185D] hover:underline whitespace-nowrap"
                  >
                    {adjustingDate ? 'Done' : 'Move closer'}
                  </button>
                )}
              </div>
            </div>
            <div className="text-right">
              <div className="text-[11px] font-medium text-[#8D6876]">Studio Window</div>
              <div className="font-mono-nums text-xs font-medium text-[#523842]">
                {formatShortDate(computed.windowStart)} – {formatShortDate(computed.windowEnd)}
              </div>
            </div>
          </div>

          <div className="px-3 py-2 rounded-xl bg-[#FFF4F8] border border-[#F5D6E3]/80 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[11px]">
            <span className="font-medium text-[#8D5B70]">
              {computed.isConfirmed || computed.status === 'out_now'
                ? 'Would have predicted'
                : 'Original predicted'}
            </span>
            <span className="font-mono-nums font-medium text-[#3D222E]">
              {formatMediumDate(computed.originalPredictedEstimate)}
              {(computed.predictionDeltaDays !== 0 ||
                computed.isConfirmed ||
                computed.status === 'out_now') && (
                <span
                  className={
                    computed.predictionDeltaDays === 0
                      ? ' text-[#15803D]'
                      : ' text-[#BE185D]'
                  }
                >
                  {' · '}
                  {formatPredictionDelta(
                    computed.predictionDeltaDays,
                    computed.isConfirmed || computed.status === 'out_now'
                  )}
                </span>
              )}
              {!computed.isConfirmed &&
                Math.abs(
                  diffCalendarDays(
                    computed.originalPredictedEstimate,
                    computed.studioBaselineEstimate
                  )
                ) >= 3 && (
                  <span className="text-[#8D6876]">
                    {` (Studio: ${formatShortDate(computed.studioBaselineEstimate)})`}
                  </span>
                )}
            </span>
          </div>

          {adjustingDate && !movie.watched && !computed.isConfirmed && (
            <div className="pt-2 pb-1 border-t border-dashed border-[#EED8DF] space-y-2">
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={currentTargetIso}
                  aria-label={`Closer target date for ${movie.title}`}
                  onChange={(e) => {
                    if (e.target.value) {
                      onUpdateTargetDate(movie.id, e.target.value);
                    }
                  }}
                  className="flex-1 px-2.5 py-1.5 min-h-[36px] rounded-lg border border-[#E5C9D3] bg-[#FFFCFD] text-xs font-mono-nums text-[#2C1A22] focus:outline-none focus:ring-2 focus:ring-[#BE185D]"
                />
                {computed.isPersonalEstimate && (
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateTargetDate(movie.id, null);
                      setAdjustingDate(false);
                    }}
                    className="px-2.5 py-1.5 min-h-[36px] rounded-lg text-[11px] font-medium text-[#6B4E5A] hover:bg-[#FFF2F6] whitespace-nowrap"
                  >
                    Reset Est.
                  </button>
                )}
              </div>
              <div className="flex items-center justify-between gap-1">
                {[-7, -3, 3, 7].map((delta) => (
                  <button
                    key={delta}
                    type="button"
                    onClick={() => handleNudge(delta)}
                    className="flex-1 py-1 min-h-[30px] rounded-md border border-[#EED8DF] bg-[#FFFAFB] text-[11px] font-mono-nums font-medium text-[#523842] hover:border-[#BE185D] hover:text-[#BE185D] transition-colors"
                  >
                    {delta > 0 ? `+${delta}d` : `${delta}d`}
                  </button>
                ))}
              </div>
              <div className="pt-1">
                <div className="text-[11px] font-medium text-[#7A5967] mb-1">
                  Performance Pace (recalculates window)
                </div>
                <div className="grid grid-cols-3 gap-1 p-0.5 bg-[#FAF1F4] rounded-lg">
                  {(['indie', 'moderate', 'blockbuster'] as BoxOfficeTier[]).map((tier) => (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => onUpdatePerformance(movie.id, tier)}
                      className={`py-1 px-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap truncate ${
                        movie.boxOfficeTier === tier
                          ? 'bg-white text-[#BE185D] shadow-xs'
                          : 'text-[#6B4E5A] hover:text-[#2C1A22]'
                      }`}
                    >
                      {PERFORMANCE_TIER_META[tier].shortLabel}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div>
            <div className="h-2 w-full bg-[#FCE7F1] rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${barClass}`}
                style={{ width: `${computed.progressPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-[#8D6876] font-mono-nums mt-1">
              <span>
                {computed.minDays}–{computed.maxDays}d window
              </span>
              <span>Streaming: {movie.expectedStreamingService}</span>
            </div>
            <div className="flex items-center justify-between gap-2 text-[11px] text-[#7A5967] mt-1">
              <span className="truncate font-mono-nums">
                Pace: <strong className="font-semibold text-[#4D343E]">{performanceMeta.shortLabel}</strong>
                {movie.performanceSummary ? ` · ${movie.performanceSummary}` : ''}
              </span>
              {!movie.watched && !computed.isConfirmed && (
                <button
                  type="button"
                  onClick={() => setAdjustingDate((prev) => !prev)}
                  className="text-[11px] font-medium text-[#BE185D] hover:underline whitespace-nowrap shrink-0"
                >
                  {adjustingDate ? 'Hide pace' : 'Update pace'}
                </button>
              )}
            </div>
          </div>

          {movie.note && (
            <p className="text-xs text-[#654955] leading-relaxed line-clamp-2">
              {movie.note}
            </p>
          )}

          {refreshNotice && (
            <p className="text-[11px] font-medium text-[#BE185D]">{refreshNotice}</p>
          )}

          {movie.sources && movie.sources.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#8D6876]">
              <span>Sources:</span>
              {movie.sources.slice(0, 3).map((src) => (
                <a
                  key={src.uri}
                  href={src.uri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 text-[#BE185D] hover:underline truncate max-w-[160px]"
                >
                  <span className="truncate">{src.title}</span>
                  <ExternalLink className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                </a>
              ))}
            </div>
          )}

          {movie.watched && onRateMovie && (
            <div className="flex items-center justify-between pt-1">
              <span className="text-xs font-medium text-[#7A5967]">Your rating</span>
              <div className="flex items-center gap-1" role="group" aria-label="Movie rating">
                {[1, 2, 3, 4, 5].map((star) => {
                  const filled = (movie.rating ?? 0) >= star;
                  return (
                    <button
                      key={star}
                      type="button"
                      onClick={() => onRateMovie(movie.id, star)}
                      aria-label={`Rate ${star} out of 5 hearts`}
                      className="p-1 rounded hover:scale-110 transition-transform"
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          filled
                            ? 'fill-[#BE185D] text-[#BE185D]'
                            : 'text-[#DFC2CD]'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="border-t border-[#F4E6EB] mt-4 pt-3 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onToggleWatched(movie.id)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[36px] rounded-lg text-xs font-medium text-[#4D343E] hover:bg-[#FFF2F6] hover:text-[#BE185D] transition-colors whitespace-nowrap shrink-0"
        >
          {movie.watched ? (
            <>
              <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Move to Watchlist</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Mark Watched</span>
            </>
          )}
        </button>

        <div className="flex items-center gap-1">
          {!movie.watched && (
            <button
              type="button"
              onClick={() => onRefreshFromWeb(movie)}
              disabled={isRefreshing}
              title="Check web for confirmed VOD date or updated estimate"
              aria-label={`Check web for ${movie.title}`}
              className="p-2 min-h-[36px] min-w-[36px] rounded-lg text-[#8D6876] hover:bg-[#FFF2F6] hover:text-[#BE185D] disabled:opacity-50 transition-colors flex items-center justify-center"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-[#BE185D]' : ''}`}
                aria-hidden="true"
              />
            </button>
          )}

          {!movie.watched && (
            <button
              type="button"
              onClick={() => onTogglePinned(movie.id)}
              title={movie.pinned ? 'Unpin from spotlight' : 'Pin to spotlight'}
              aria-label={movie.pinned ? 'Unpin from spotlight' : 'Pin to spotlight'}
              className={`p-2 min-h-[36px] min-w-[36px] rounded-lg transition-colors flex items-center justify-center ${
                movie.pinned
                  ? 'text-[#BE185D] bg-[#FFF0F5]'
                  : 'text-[#8D6876] hover:bg-[#FFF2F6] hover:text-[#2C1A22]'
              }`}
            >
              <Pin className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={() => onEdit(movie)}
            title="Edit movie & dates"
            aria-label={`Edit ${movie.title}`}
            className="p-2 min-h-[36px] min-w-[36px] rounded-lg text-[#8D6876] hover:bg-[#FFF2F6] hover:text-[#2C1A22] transition-colors flex items-center justify-center"
          >
            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => onDelete(movie.id)}
            title="Remove movie"
            aria-label={`Remove ${movie.title}`}
            className="p-2 min-h-[36px] min-w-[36px] rounded-lg text-[#8D6876] hover:bg-[#FEF2F2] hover:text-[#DC2626] transition-colors flex items-center justify-center"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  );
}
