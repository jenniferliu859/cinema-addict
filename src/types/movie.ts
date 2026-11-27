export type StudioKey =
  | 'universal'
  | 'warner'
  | 'disney'
  | 'sony'
  | 'paramount'
  | 'lionsgate'
  | 'a24_neon'
  | 'apple_amazon'
  | 'other';

export type BoxOfficeTier = 'blockbuster' | 'moderate' | 'indie';

export type StickerId =
  | 'popcorn_bow'
  | 'ticket_cherry'
  | 'clapper_floral'
  | 'tv_strawberry'
  | 'ribbon_camera'
  | 'soda_cup'
  | 'heart_reel'
  | 'coquette_sunglasses';

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface MovieEntry {
  id: string;
  title: string;
  studioKey: StudioKey;
  studioLabel: string;
  genre: string;
  theatricalDate: string; // YYYY-MM-DD
  boxOfficeTier: BoxOfficeTier;
  performanceSummary?: string | null; // e.g. "$120.0M gross · Hit hold"
  confirmedDigitalDate: string | null; // YYYY-MM-DD
  webEstimatedDate?: string | null; // YYYY-MM-DD — authoritative tracker estimate
  originalPredictedDate?: string | null; // YYYY-MM-DD — initial or pre-confirmation predicted date
  personalTargetDate: string | null; // YYYY-MM-DD — user's own closer-to estimate
  customWindowMinDays: number | null;
  customWindowMaxDays: number | null;
  expectedStreamingService: string;
  stickerId: StickerId;
  stickerRotation: number; // subtle tilt in degrees e.g. -6 to +6
  pinned?: boolean;
  note: string;
  watched: boolean;
  rating: number | null; // 1-5 hearts
  sources?: GroundingSource[];
  lastCheckedAt?: string | null;
  createdAt: string;
}

export type ReleaseStatus =
  | 'watched'
  | 'out_now'
  | 'confirmed_upcoming'
  | 'personal_estimate'
  | 'window_open'
  | 'in_theaters';

export interface ComputedWindow {
  status: ReleaseStatus;
  statusLabel: string;
  minDays: number;
  maxDays: number;
  windowStart: Date;
  windowEnd: Date;
  studioBestEstimate: Date;
  studioBaselineEstimate: Date;
  originalPredictedEstimate: Date;
  predictionDeltaDays: number;
  bestEstimate: Date;
  svodEstimate: Date;
  daysSinceTheatrical: number;
  daysUntilBest: number;
  daysUntilWindowStart: number;
  progressPct: number;
  timeframeLabel: string;
  countdownLabel: string;
  isConfirmed: boolean;
  isPersonalEstimate: boolean;
}
