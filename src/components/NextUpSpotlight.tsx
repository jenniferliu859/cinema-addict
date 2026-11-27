import { useState } from 'react';
import {
  CalendarCheck,
  CalendarClock,
  Check,
  Film,
  Pencil,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import {
  addDays,
  calculateDigitalWindow,
  formatIsoDate,
  formatMediumDate,
  formatPredictionDelta,
  formatShortDate,
  HERO_BANNER_SRC,
  parseLocalDate,
  PERFORMANCE_TIER_META,
} from '../data/studios';
import { BoxOfficeTier, MovieEntry } from '../types/movie';
import { StickerBadge } from './StickerBadge';

interface NextUpSpotlightProps {
  spotlightMovie: MovieEntry | null;
  referenceDate: Date;
  stats: {
    activeCount: number;
    windowOpenCount: number;
    outNowCount: number;
    watchedCount: number;
  };
  isRefreshing?: boolean;
  refreshNotice?: string | null;
  onEditMovie: (movie: MovieEntry) => void;
  onUpdateTargetDate: (id: string, nextDate: string | null) => void;
  onUpdatePerformance: (id: string, tier: BoxOfficeTier) => void;
  onRefreshFromWeb: (movie: MovieEntry) => void;
  onToggleWatched: (id: string) => void;
  onCycleSticker: (id: string) => void;
  onOpenAddModal: () => void;
}

export function NextUpSpotlight({
  spotlightMovie,
  referenceDate,
  stats,
  isRefreshing = false,
  refreshNotice = null,
  onEditMovie,
  onUpdateTargetDate,
  onUpdatePerformance,
  onRefreshFromWeb,
  onToggleWatched,
  onCycleSticker,
  onOpenAddModal,
}: NextUpSpotlightProps) {
  const [bannerError, setBannerError] = useState(false);
  const [adjustingDate, setAdjustingDate] = useState(false);

  const computed = spotlightMovie
    ? calculateDigitalWindow(spotlightMovie, referenceDate)
    : null;

  return (
    <section aria-label="Featured release spotlight" className="mb-10">
      <div className="relative bg-gradient-to-br from-[#FFF8FB] via-white to-[#FFF4F8] border border-[#F3CFE0] rounded-3xl journal-card overflow-visible">
        <span
          aria-hidden="true"
          className="washi-tape-gingham hidden sm:block absolute -top-2.5 left-8 w-20 h-5 -rotate-3 rounded-[2px] z-10 pointer-events-none"
        />
        <span
          aria-hidden="true"
          className="washi-tape-polka hidden sm:block absolute -top-2.5 right-10 w-18 h-5 rotate-3 rounded-[2px] z-10 pointer-events-none"
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
            {spotlightMovie && computed ? (
              <>
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#8B5E6E] mb-3">
                    <span className="text-[#BE185D] font-semibold">
                      {spotlightMovie.pinned ? 'Pinned Spotlight' : 'Next Up on Digital'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{spotlightMovie.studioLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{spotlightMovie.genre}</span>
                  </div>

                  <h1
                    className="font-display text-3xl sm:text-4xl font-semibold text-[#2C1A22] tracking-tight leading-[1.12] mb-3"
                    style={{ textWrap: 'balance' }}
                  >
                    {spotlightMovie.title}
                  </h1>

                  <p className="text-sm sm:text-base text-[#664A56] leading-relaxed max-w-xl mb-6">
                    {spotlightMovie.note ||
                      `Tracking the ${computed.minDays}–${computed.maxDays} day theatrical-to-digital window ahead of ${spotlightMovie.expectedStreamingService}.`}
                  </p>
                </div>

                <div className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-4 border-y border-[#F3E4E9]">
                    <div>
                      <div className="text-xs text-[#8B5E6E] mb-1">
                        {computed.isConfirmed
                          ? 'Confirmed Global Date'
                          : computed.isPersonalEstimate
                            ? 'My Closer Target'
                            : 'Best Predicted Date'}
                      </div>
                      <div className="font-mono-nums text-lg font-semibold text-[#2C1A22]">
                        {formatMediumDate(computed.bestEstimate)}
                      </div>
                      <div className="text-[11px] text-[#7D5564] font-mono-nums mt-0.5">
                        {computed.isConfirmed || computed.status === 'out_now'
                          ? `Would have predicted ${formatShortDate(computed.originalPredictedEstimate)} · ${formatPredictionDelta(
                              computed.predictionDeltaDays,
                              true
                            )}`
                          : `Orig. pred: ${formatShortDate(computed.originalPredictedEstimate)}${
                              computed.predictionDeltaDays !== 0
                                ? ` · ${formatPredictionDelta(computed.predictionDeltaDays, false)}`
                                : ''
                            }`}
                      </div>
                      {!computed.isConfirmed && (
                        <button
                          type="button"
                          onClick={() => setAdjustingDate((prev) => !prev)}
                          className="text-xs font-medium text-[#BE185D] hover:underline mt-0.5"
                        >
                          {adjustingDate ? 'Close adjuster' : 'Adjust closer date'}
                        </button>
                      )}
                    </div>

                    <div>
                      <div className="text-xs text-[#8B5E6E] mb-1">Expected Time Frame</div>
                      <div className="font-mono-nums text-sm font-medium text-[#4D343E]">
                        {formatShortDate(computed.windowStart)} – {formatShortDate(computed.windowEnd)}
                      </div>
                      <div className="text-xs text-[#8B5E6E] mt-0.5 font-mono-nums">
                        {computed.minDays}–{computed.maxDays}d window
                      </div>
                    </div>

                    <div>
                      <div className="text-xs text-[#8B5E6E] mb-1">Countdown &amp; Streaming</div>
                      <div className="font-mono-nums text-lg font-semibold text-[#BE185D]">
                        {computed.countdownLabel}
                      </div>
                      <div className="text-xs text-[#6B4E5A] mt-0.5">
                        Then {spotlightMovie.expectedStreamingService}
                      </div>
                    </div>
                  </div>

                  {adjustingDate && !computed.isConfirmed && (
                    <div className="py-3 px-4 rounded-xl bg-[#FFF6F8] border border-[#F2D8E0] space-y-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-medium text-[#6B4E5A] mr-1">
                          Closer date:
                        </span>
                        <input
                          type="date"
                          value={formatIsoDate(computed.bestEstimate)}
                          aria-label={`Closer target date for ${spotlightMovie.title}`}
                          onChange={(e) => {
                            if (e.target.value) {
                              onUpdateTargetDate(spotlightMovie.id, e.target.value);
                            }
                          }}
                          className="px-2.5 py-1.5 min-h-[36px] rounded-lg border border-[#E5C9D3] bg-white text-xs font-mono-nums text-[#2C1A22] focus:outline-none focus:ring-2 focus:ring-[#BE185D]"
                        />
                        {[-7, -3, 3, 7].map((delta) => (
                          <button
                            key={delta}
                            type="button"
                            onClick={() =>
                              onUpdateTargetDate(
                                spotlightMovie.id,
                                formatIsoDate(addDays(computed.bestEstimate, delta))
                              )
                            }
                            className="px-2.5 py-1.5 min-h-[36px] rounded-lg border border-[#EED8DF] bg-white text-xs font-mono-nums font-medium text-[#4D343E] hover:border-[#BE185D] hover:text-[#BE185D] transition-colors"
                          >
                            {delta > 0 ? `+${delta}d` : `${delta}d`}
                          </button>
                        ))}
                        {computed.isPersonalEstimate && (
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateTargetDate(spotlightMovie.id, null);
                              setAdjustingDate(false);
                            }}
                            className="px-2.5 py-1.5 min-h-[36px] rounded-lg text-xs font-medium text-[#7A5967] hover:text-[#BE185D]"
                          >
                            Reset
                          </button>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-dashed border-[#EED8DF]">
                        <span className="text-xs font-medium text-[#6B4E5A] mr-1">
                          Performance pace:
                        </span>
                        <div className="flex flex-wrap items-center gap-1 p-0.5 bg-[#FAF1F4] rounded-lg">
                          {(['indie', 'moderate', 'blockbuster'] as BoxOfficeTier[]).map(
                            (tier) => (
                              <button
                                key={tier}
                                type="button"
                                onClick={() => onUpdatePerformance(spotlightMovie.id, tier)}
                                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                                  spotlightMovie.boxOfficeTier === tier
                                    ? 'bg-white text-[#BE185D] shadow-xs'
                                    : 'text-[#6B4E5A] hover:text-[#2C1A22]'
                                }`}
                              >
                                {PERFORMANCE_TIER_META[tier].shortLabel}
                              </button>
                            )
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  <div>
                    <div className="flex items-center justify-between text-xs text-[#7B5A67] font-mono-nums mb-1.5">
                      <span>
                        Theatrical {formatShortDate(parseLocalDate(spotlightMovie.theatricalDate))}
                      </span>
                      <span>{computed.progressPct}% through window</span>
                    </div>
                    <div className="h-2.5 w-full bg-[#FCE7F1] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-[#F9A8D4] via-[#EC4899] to-[#BE185D] rounded-full transition-all duration-300"
                        style={{ width: `${computed.progressPct}%` }}
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#7B5A67] font-mono-nums mt-1.5">
                      <span>
                        Performance:{' '}
                        <strong className="font-semibold text-[#4D343E]">
                          {PERFORMANCE_TIER_META[spotlightMovie.boxOfficeTier].shortLabel}
                        </strong>
                        {spotlightMovie.performanceSummary
                          ? ` · ${spotlightMovie.performanceSummary}`
                          : ''}
                      </span>
                      {!computed.isConfirmed && (
                        <button
                          type="button"
                          onClick={() => setAdjustingDate((prev) => !prev)}
                          className="font-sans text-xs font-medium text-[#BE185D] hover:underline"
                        >
                          {adjustingDate ? 'Done' : 'Update pace'}
                        </button>
                      )}
                    </div>
                  </div>

                  {refreshNotice && (
                    <p className="text-xs font-medium text-[#BE185D]">{refreshNotice}</p>
                  )}

                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => onEditMovie(spotlightMovie)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl bg-gradient-to-r from-[#DB2777] to-[#BE185D] text-white text-sm font-medium shadow-[0_4px_12px_rgba(219,39,119,0.2)] hover:from-[#BE185D] hover:to-[#9D174D] transition-all whitespace-nowrap shrink-0"
                    >
                      <CalendarCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{computed.isConfirmed ? 'Edit Details' : 'Confirm Exact Date'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onRefreshFromWeb(spotlightMovie)}
                      disabled={isRefreshing}
                      className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-lg border border-[#E6CCD4] bg-white text-[#4D343E] text-sm font-medium hover:bg-[#FFF5F8] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
                    >
                      <RefreshCw
                        className={`w-4 h-4 shrink-0 ${isRefreshing ? 'animate-spin text-[#BE185D]' : ''}`}
                        aria-hidden="true"
                      />
                      <span>{isRefreshing ? 'Checking...' : 'Check Web'}</span>
                    </button>

                    {!computed.isConfirmed && (
                      <button
                        type="button"
                        onClick={() => setAdjustingDate((prev) => !prev)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-lg border border-[#E6CCD4] bg-white text-[#4D343E] text-sm font-medium hover:bg-[#FFF5F8] transition-colors whitespace-nowrap shrink-0"
                      >
                        <CalendarClock className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Move Date</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onToggleWatched(spotlightMovie.id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-lg border border-[#E6CCD4] bg-white text-[#4D343E] text-sm font-medium hover:bg-[#FFF5F8] transition-colors whitespace-nowrap shrink-0"
                    >
                      <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Mark Watched</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onCycleSticker(spotlightMovie.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg text-[#7D5564] text-sm font-medium hover:bg-[#FFF5F8] hover:text-[#BE185D] transition-colors whitespace-nowrap shrink-0"
                    >
                      <Pencil className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Swap Sticker</span>
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="py-8 flex flex-col items-start justify-center h-full">
                <span className="text-xs font-medium text-[#BE185D] mb-2">
                  Your Movie Scrapbook
                </span>
                <h1
                  className="font-display text-3xl font-semibold text-[#2C1A22] mb-3"
                  style={{ textWrap: 'balance' }}
                >
                  Track every theatrical-to-digital release window.
                </h1>
                <p className="text-sm text-[#6B4E5A] max-w-md mb-6 leading-relaxed">
                  Add upcoming movies to estimate their PVOD &amp; digital drop weeks using real studio window patterns, and decorate each entry with a collectible sticker.
                </p>
                <button
                  type="button"
                  onClick={onOpenAddModal}
                  className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[42px] rounded-lg bg-[#BE185D] text-white text-sm font-medium hover:bg-[#9D174D] transition-colors"
                >
                  <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Add Your First Movie</span>
                </button>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 relative min-h-[240px] lg:min-h-full bg-[#FCECF3] rounded-b-3xl lg:rounded-bl-none lg:rounded-r-3xl overflow-hidden border-t lg:border-t-0 lg:border-l border-[#F5D6E3]">
            {!bannerError ? (
              <img
                src={HERO_BANNER_SRC}
                alt="Cinema planner notebook with pink washi tape, ticket stubs, and pearl barrette"
                referrerPolicy="no-referrer"
                onError={() => setBannerError(true)}
                className="w-full h-full lg:h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-gradient-to-br from-[#FFF1F6] to-[#FCE7F3] text-[#8B5E6E]">
                <Film className="w-10 h-10 mb-2 text-[#BE185D]" aria-hidden="true" />
                <span className="font-display italic text-lg text-[#2C1A22]">
                  Matinée Ribbon Journal
                </span>
              </div>
            )}

            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#501B34]/20 via-transparent to-transparent pointer-events-none"
            />

            <div aria-hidden="true" className="hidden sm:block absolute top-4 left-4 z-10 pointer-events-none">
              <StickerBadge
                stickerId="heart_reel"
                rotation={-10}
                size="xs"
              />
            </div>

            {spotlightMovie && (
              <div className="absolute bottom-4 right-4 z-10">
                <StickerBadge
                  stickerId={spotlightMovie.stickerId}
                  rotation={spotlightMovie.stickerRotation}
                  size="lg"
                  interactive
                  onClick={() => onCycleSticker(spotlightMovie.id)}
                  title="Click to swap sticker"
                />
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 border-t border-[#F5D6E3] bg-[#FFF9FB] rounded-b-3xl divide-y sm:divide-y-0 sm:divide-x divide-[#F5D6E3]">
          <div className="px-6 py-3.5 flex items-baseline justify-between">
            <span className="text-xs font-medium text-[#7D5A68]">Active Watchlist</span>
            <span className="font-mono-nums text-lg font-semibold text-[#2C1A22]">
              {stats.activeCount}
            </span>
          </div>
          <div className="px-6 py-3.5 flex items-baseline justify-between">
            <span className="text-xs font-medium text-[#7D5A68]">Window Open</span>
            <span className="font-mono-nums text-lg font-semibold text-[#B45309]">
              {stats.windowOpenCount}
            </span>
          </div>
          <div className="px-6 py-3.5 flex items-baseline justify-between">
            <span className="text-xs font-medium text-[#7D5A68]">Out on Digital</span>
            <span className="font-mono-nums text-lg font-semibold text-[#BE185D]">
              {stats.outNowCount}
            </span>
          </div>
          <div className="px-6 py-3.5 flex items-baseline justify-between">
            <span className="text-xs font-medium text-[#7D5A68]">Watched Diary</span>
            <span className="font-mono-nums text-lg font-semibold text-[#15803D]">
              {stats.watchedCount}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
