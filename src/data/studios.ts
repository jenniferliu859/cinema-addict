import { BoxOfficeTier, ComputedWindow, MovieEntry, StickerId, StudioKey } from '../types/movie';

export interface StudioWindowProfile {
  key: StudioKey;
  name: string;
  shortName: string;
  standardMinDays: number;
  standardMaxDays: number;
  blockbusterMinDays: number;
  blockbusterMaxDays: number;
  svodDays: number;
  svodHome: string;
  patternNote: string;
}

export const STUDIO_PROFILES: Record<StudioKey, StudioWindowProfile> = {
  universal: {
    key: 'universal',
    name: 'Universal / Focus Features',
    shortName: 'Universal',
    standardMinDays: 18,
    standardMaxDays: 24,
    blockbusterMinDays: 31,
    blockbusterMaxDays: 45,
    svodDays: 120,
    svodHome: 'Peacock',
    patternNote:
      'Universal drops films on PVOD in 18–24 days if opening below $50M, or holds 31–45 days for big hits.',
  },
  warner: {
    key: 'warner',
    name: 'Warner Bros. / New Line',
    shortName: 'Warner Bros.',
    standardMinDays: 32,
    standardMaxDays: 42,
    blockbusterMinDays: 42,
    blockbusterMaxDays: 55,
    svodDays: 78,
    svodHome: 'Max',
    patternNote:
      'Warner Bros. typically opens PVOD around 35–45 days after theaters, followed by Max ~75–90 days out.',
  },
  disney: {
    key: 'disney',
    name: 'Walt Disney / Pixar / Marvel / 20th Century',
    shortName: 'Disney',
    standardMinDays: 55,
    standardMaxDays: 65,
    blockbusterMinDays: 60,
    blockbusterMaxDays: 75,
    svodDays: 95,
    svodHome: 'Disney+ / Hulu',
    patternNote:
      'Disney holds the longest mainstream theatrical window: usually 60–65 days to Digital purchase before Disney+.',
  },
  sony: {
    key: 'sony',
    name: 'Sony Pictures / Columbia / TriStar',
    shortName: 'Sony Pictures',
    standardMinDays: 38,
    standardMaxDays: 52,
    blockbusterMinDays: 48,
    blockbusterMaxDays: 62,
    svodDays: 120,
    svodHome: 'Netflix',
    patternNote:
      'Sony moves to Digital/PVOD between 45–60 days, then heads to Netflix roughly 4 months post-theatrical.',
  },
  paramount: {
    key: 'paramount',
    name: 'Paramount Pictures',
    shortName: 'Paramount',
    standardMinDays: 28,
    standardMaxDays: 38,
    blockbusterMinDays: 35,
    blockbusterMaxDays: 49,
    svodDays: 52,
    svodHome: 'Paramount+',
    patternNote:
      'Paramount favors a brisk 30–45 day Digital window and brings titles onto Paramount+ quickly afterward.',
  },
  lionsgate: {
    key: 'lionsgate',
    name: 'Lionsgate',
    shortName: 'Lionsgate',
    standardMinDays: 17,
    standardMaxDays: 25,
    blockbusterMinDays: 24,
    blockbusterMaxDays: 35,
    svodDays: 150,
    svodHome: 'Starz',
    patternNote:
      'Lionsgate is among the fastest studios to PVOD, often arriving in 17–28 days (Tuesdays or Fridays).',
  },
  a24_neon: {
    key: 'a24_neon',
    name: 'A24 / Neon / Indie Specialty',
    shortName: 'A24 / Indie',
    standardMinDays: 28,
    standardMaxDays: 42,
    blockbusterMinDays: 35,
    blockbusterMaxDays: 52,
    svodDays: 105,
    svodHome: 'Max / Hulu / MUBI',
    patternNote:
      'Specialty releases usually land on Digital 4–6 weeks after wide expansion, longer for awards contenders.',
  },
  apple_amazon: {
    key: 'apple_amazon',
    name: 'Apple Original / Amazon MGM',
    shortName: 'Apple / MGM',
    standardMinDays: 30,
    standardMaxDays: 42,
    blockbusterMinDays: 38,
    blockbusterMaxDays: 52,
    svodDays: 56,
    svodHome: 'Apple TV+ / Prime Video',
    patternNote:
      'Streamer-backed theatrical releases generally hit Digital rental after 32–45 days before streaming natively.',
  },
  other: {
    key: 'other',
    name: 'Other / Custom Distributor',
    shortName: 'Custom',
    standardMinDays: 30,
    standardMaxDays: 45,
    blockbusterMinDays: 38,
    blockbusterMaxDays: 55,
    svodDays: 95,
    svodHome: 'PVOD Stores',
    patternNote:
      'Standard modern theatrical-to-digital release window of 30–45 days unless custom dates are set.',
  },
};

export interface StickerMeta {
  id: StickerId;
  label: string;
  src: string;
  accentBg: string;
}

export const STICKERS: Record<StickerId, StickerMeta> = {
  popcorn_bow: {
    id: 'popcorn_bow',
    label: 'Ribbon Popcorn',
    src: '/src/assets/images/sticker_popcorn_bow_1795645046449.jpg',
    accentBg: '#FFF1F6',
  },
  ticket_cherry: {
    id: 'ticket_cherry',
    label: 'Cherry Admit One',
    src: '/src/assets/images/sticker_ticket_cherry_1795645047906.jpg',
    accentBg: '#FFEFF5',
  },
  clapper_floral: {
    id: 'clapper_floral',
    label: 'Daisy Clapper',
    src: '/src/assets/images/sticker_clapper_floral_1795645047289.jpg',
    accentBg: '#FFF6F1',
  },
  tv_strawberry: {
    id: 'tv_strawberry',
    label: 'Berry Mini TV',
    src: '/src/assets/images/sticker_tv_strawberry_1795645047925.jpg',
    accentBg: '#FFF0F7',
  },
  ribbon_camera: {
    id: 'ribbon_camera',
    label: 'Ballet Camera',
    src: '/src/assets/images/sticker_ribbon_camera_1795706233866.jpg',
    accentBg: '#FFEAF3',
  },
  soda_cup: {
    id: 'soda_cup',
    label: 'Cherry Soda',
    src: '/src/assets/images/sticker_soda_cup_1795706234175.jpg',
    accentBg: '#FFF0F5',
  },
  heart_reel: {
    id: 'heart_reel',
    label: 'Heart Film Reel',
    src: '/src/assets/images/sticker_heart_reel_1795706234551.jpg',
    accentBg: '#FCEBF3',
  },
  coquette_sunglasses: {
    id: 'coquette_sunglasses',
    label: 'Heart Shades',
    src: '/src/assets/images/sticker_coquette_sunglasses_1795706234804.jpg',
    accentBg: '#FFF2F8',
  },
};

export const STICKER_ORDER: StickerId[] = [
  'popcorn_bow',
  'ribbon_camera',
  'ticket_cherry',
  'soda_cup',
  'clapper_floral',
  'heart_reel',
  'tv_strawberry',
  'coquette_sunglasses',
];

export const HERO_BANNER_SRC = '/src/assets/images/banner_cinema_scrapbook_1795645046671.jpg';

export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 0, 0, 0, 0);
}

export function formatIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function snapToNearestTuesday(date: Date): Date {
  const day = date.getDay();
  const diffToTue = (2 - day + 7) % 7;
  const prevTueDiff = diffToTue === 0 ? 0 : diffToTue - 7;
  const offset = Math.abs(prevTueDiff) <= diffToTue ? prevTueDiff : diffToTue;
  return addDays(date, offset);
}

export function diffCalendarDays(target: Date, base: Date): number {
  const msPerDay = 1000 * 60 * 60 * 24;
  return Math.round((startOfDay(target).getTime() - startOfDay(base).getTime()) / msPerDay);
}

export function formatShortDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function formatMediumDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatMonthYear(date: Date): string {
  return date.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}

export const PERFORMANCE_TIER_META: Record<
  BoxOfficeTier,
  { label: string; shortLabel: string; hint: string }
> = {
  indie: {
    label: 'Soft / Early VOD',
    shortLabel: 'Soft / Early VOD',
    hint: 'Underperforming or niche theatrical run — studios shorten PVOD window by ~15–20%.',
  },
  moderate: {
    label: 'Steady Run',
    shortLabel: 'Steady Run',
    hint: 'Standard box office trajectory — follows the distributor’s normal theatrical window.',
  },
  blockbuster: {
    label: 'Hit Hold',
    shortLabel: 'Hit Hold',
    hint: 'Strong gross & theatrical legs — distributor holds PVOD back to protect ticket sales.',
  },
};

export function getWindowDayBounds(
  studioKey: StudioKey,
  boxOfficeTier: BoxOfficeTier,
  customMin?: number | null,
  customMax?: number | null
): { minDays: number; maxDays: number } {
  if (
    typeof customMin === 'number' &&
    typeof customMax === 'number' &&
    customMin > 0 &&
    customMax >= customMin
  ) {
    return { minDays: customMin, maxDays: customMax };
  }

  const profile = STUDIO_PROFILES[studioKey] ?? STUDIO_PROFILES.other;
  if (boxOfficeTier === 'blockbuster') {
    return {
      minDays: profile.blockbusterMinDays,
      maxDays: profile.blockbusterMaxDays,
    };
  }
  if (boxOfficeTier === 'indie') {
    const minDays = Math.max(
      14,
      profile.standardMinDays - Math.max(3, Math.round(profile.standardMinDays * 0.18))
    );
    const maxDays = Math.max(
      minDays + 6,
      profile.standardMaxDays - Math.max(4, Math.round(profile.standardMaxDays * 0.18))
    );
    return { minDays, maxDays };
  }
  return {
    minDays: profile.standardMinDays,
    maxDays: profile.standardMaxDays,
  };
}

export function calculateDigitalWindow(
  movie: MovieEntry,
  nowInput: Date = new Date()
): ComputedWindow {
  const today = startOfDay(nowInput);
  const theatrical = parseLocalDate(movie.theatricalDate);
  const profile = STUDIO_PROFILES[movie.studioKey] ?? STUDIO_PROFILES.other;
  const { minDays, maxDays } = getWindowDayBounds(
    movie.studioKey,
    movie.boxOfficeTier,
    movie.customWindowMinDays,
    movie.customWindowMaxDays
  );

  const studioBaselineBounds = getWindowDayBounds(movie.studioKey, movie.boxOfficeTier);
  const studioBaselineEstimate = snapToNearestTuesday(
    addDays(
      theatrical,
      Math.round((studioBaselineBounds.minDays + studioBaselineBounds.maxDays) / 2)
    )
  );

  const windowStart = addDays(theatrical, minDays);
  const windowEnd = addDays(theatrical, maxDays);
  const svodEstimate = addDays(theatrical, profile.svodDays);
  let studioBestEstimate = snapToNearestTuesday(
    addDays(theatrical, Math.round((minDays + maxDays) / 2))
  );

  // If the midpoint Tuesday passed while the studio window is still open and unconfirmed,
  // advance the predicted drop to the next upcoming Tuesday inside the active window.
  if (
    !movie.confirmedDigitalDate &&
    !movie.personalTargetDate &&
    studioBestEstimate.getTime() < today.getTime() &&
    today.getTime() <= windowEnd.getTime()
  ) {
    const daysToNextTue = (2 - today.getDay() + 7) % 7;
    const nextTue = addDays(today, daysToNextTue);
    if (nextTue.getTime() <= addDays(windowEnd, 2).getTime()) {
      studioBestEstimate = nextTue;
    }
  }

  const isConfirmed = Boolean(movie.confirmedDigitalDate);
  const isPersonalEstimate = !isConfirmed && Boolean(movie.personalTargetDate);
  const hasWebEstimate =
    !isConfirmed &&
    !isPersonalEstimate &&
    Boolean(movie.webEstimatedDate && /^\d{4}-\d{2}-\d{2}$/.test(movie.webEstimatedDate));

  const bestEstimate = movie.confirmedDigitalDate
    ? parseLocalDate(movie.confirmedDigitalDate)
    : movie.personalTargetDate
      ? parseLocalDate(movie.personalTargetDate)
      : hasWebEstimate && movie.webEstimatedDate
        ? parseLocalDate(movie.webEstimatedDate)
        : studioBestEstimate;

  const hasOriginalPredicted = Boolean(
    movie.originalPredictedDate && /^\d{4}-\d{2}-\d{2}$/.test(movie.originalPredictedDate)
  );
  const originalPredictedEstimate =
    hasOriginalPredicted && movie.originalPredictedDate
      ? parseLocalDate(movie.originalPredictedDate)
      : !isConfirmed &&
          movie.webEstimatedDate &&
          /^\d{4}-\d{2}-\d{2}$/.test(movie.webEstimatedDate)
        ? parseLocalDate(movie.webEstimatedDate)
        : studioBaselineEstimate;

  const predictionDeltaDays = diffCalendarDays(bestEstimate, originalPredictedEstimate);

  const daysSinceTheatrical = diffCalendarDays(today, theatrical);
  const daysUntilBest = diffCalendarDays(bestEstimate, today);
  const daysUntilWindowStart = diffCalendarDays(windowStart, today);

  const targetSpanEnd =
    bestEstimate.getTime() > windowEnd.getTime() ? bestEstimate : windowEnd;
  const totalSpan = Math.max(1, diffCalendarDays(targetSpanEnd, theatrical));
  const rawProgress = Math.round((daysSinceTheatrical / totalSpan) * 100);
  const progressPct = Math.max(0, Math.min(100, rawProgress));

  let status: ComputedWindow['status'];
  let statusLabel: string;
  let countdownLabel: string;

  if (movie.watched) {
    status = 'watched';
    statusLabel = 'Watched';
    countdownLabel = isConfirmed
      ? `Released ${formatShortDate(bestEstimate)}`
      : `Est. ${formatShortDate(bestEstimate)}`;
  } else if (isConfirmed && daysUntilBest <= 0) {
    status = 'out_now';
    statusLabel = 'Out on Digital';
    countdownLabel =
      daysUntilBest === 0
        ? 'Drops today'
        : `Out ${Math.abs(daysUntilBest)}d ago`;
  } else if (isPersonalEstimate && daysUntilBest <= 0) {
    status = 'out_now';
    statusLabel = 'Target Reached';
    countdownLabel =
      daysUntilBest === 0
        ? 'Target today'
        : `${Math.abs(daysUntilBest)}d past target`;
  } else if (!isConfirmed && !isPersonalEstimate && diffCalendarDays(today, windowEnd) > 0) {
    status = 'out_now';
    statusLabel = 'Likely Out Now';
    countdownLabel = `Past ${maxDays}d window`;
  } else if (isConfirmed) {
    status = 'confirmed_upcoming';
    statusLabel = 'Confirmed Date';
    countdownLabel =
      daysUntilBest === 1 ? 'In 1 day' : `In ${daysUntilBest} days`;
  } else if (isPersonalEstimate) {
    status = 'personal_estimate';
    statusLabel = 'My Target Date';
    countdownLabel =
      daysUntilBest === 1 ? 'In 1 day' : `In ${daysUntilBest} days`;
  } else if (daysUntilWindowStart <= 0) {
    status = 'window_open';
    statusLabel = 'Drop Window Open';
    countdownLabel =
      daysUntilBest <= 0
        ? 'Expected any day'
        : `Best est. in ${daysUntilBest}d`;
  } else if (daysSinceTheatrical < 0) {
    status = 'in_theaters';
    statusLabel = 'Upcoming in Theaters';
    countdownLabel = `Best est. in ${daysUntilBest}d`;
  } else {
    status = 'in_theaters';
    statusLabel = 'In Theaters';
    countdownLabel =
      daysUntilBest === 1 ? 'Est. in 1 day' : `Est. in ${daysUntilBest}d`;
  }

  const timeframeLabel = isConfirmed
    ? `Confirmed ${formatMediumDate(bestEstimate)}`
    : `${formatShortDate(windowStart)} – ${formatMediumDate(windowEnd)}`;

  return {
    status,
    statusLabel,
    minDays,
    maxDays,
    windowStart,
    windowEnd,
    studioBestEstimate,
    studioBaselineEstimate,
    originalPredictedEstimate,
    predictionDeltaDays,
    bestEstimate,
    svodEstimate,
    daysSinceTheatrical,
    daysUntilBest,
    daysUntilWindowStart,
    progressPct,
    timeframeLabel,
    countdownLabel,
    isConfirmed,
    isPersonalEstimate,
  };
}

export function formatPredictionDelta(deltaDays: number, isConfirmed: boolean): string {
  if (deltaDays === 0) {
    return isConfirmed ? 'Exact match' : 'Unchanged';
  }
  const abs = Math.abs(deltaDays);
  if (deltaDays < 0) {
    return isConfirmed ? `Actual ${abs}d earlier` : `Moved ${abs}d closer`;
  }
  return isConfirmed ? `Actual ${abs}d later` : `Shifted +${abs}d`;
}
