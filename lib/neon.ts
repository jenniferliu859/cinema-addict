import { neon, NeonQueryFunction } from '@neondatabase/serverless';

export interface StoredSource {
  title: string;
  uri: string;
}

export interface StoredMovie {
  id: string;
  title: string;
  studioKey: string;
  studioLabel: string;
  genre: string;
  theatricalDate: string;
  boxOfficeTier: 'blockbuster' | 'moderate' | 'indie';
  performanceSummary: string | null;
  confirmedDigitalDate: string | null;
  webEstimatedDate: string | null;
  originalPredictedDate: string | null;
  personalTargetDate: string | null;
  customWindowMinDays: number | null;
  customWindowMaxDays: number | null;
  expectedStreamingService: string;
  stickerId: string;
  stickerRotation: number;
  pinned: boolean;
  note: string;
  watched: boolean;
  rating: number | null;
  sources: StoredSource[];
  lastCheckedAt: string | null;
  createdAt: string;
}

const VALID_STUDIOS = new Set([
  'universal',
  'warner',
  'disney',
  'sony',
  'paramount',
  'lionsgate',
  'a24_neon',
  'apple_amazon',
  'other',
]);

const VALID_TIERS = new Set(['blockbuster', 'moderate', 'indie']);
const VALID_STICKERS = new Set([
  'popcorn_bow',
  'ticket_cherry',
  'clapper_floral',
  'tv_strawberry',
  'ribbon_camera',
  'soda_cup',
  'heart_reel',
  'coquette_sunglasses',
]);

let schemaInitPromise: Promise<void> | null = null;

export function isNeonConfigured(): boolean {
  const url = process.env.DATABASE_URL?.trim();
  return Boolean(url && url.startsWith('postgres'));
}

function getSqlClient(): NeonQueryFunction<false, false> {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new Error('DATABASE_URL is not configured');
  }
  return neon(url);
}

export function sanitizeWorkspaceKey(raw?: unknown): string {
  if (typeof raw !== 'string') return 'default';
  const trimmed = raw.trim();
  if (/^[a-zA-Z0-9_-]{1,48}$/.test(trimmed)) {
    return trimmed;
  }
  return 'default';
}

function isValidIsoDate(val: unknown): val is string {
  return typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val);
}

function isSafeHttpUrl(rawUri: string): boolean {
  try {
    const parsed = new URL(rawUri);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizeMoviePayload(input: unknown): StoredMovie | null {
  if (!input || typeof input !== 'object') return null;
  const raw = input as Record<string, unknown>;

  const id = typeof raw.id === 'string' ? raw.id.trim().slice(0, 100) : '';
  const title = typeof raw.title === 'string' ? raw.title.trim().slice(0, 200) : '';
  if (!id || !title) return null;

  const studioKey =
    typeof raw.studioKey === 'string' && VALID_STUDIOS.has(raw.studioKey)
      ? raw.studioKey
      : 'other';

  const studioLabel =
    typeof raw.studioLabel === 'string' && raw.studioLabel.trim()
      ? raw.studioLabel.trim().slice(0, 100)
      : 'Studio';

  const genre =
    typeof raw.genre === 'string' && raw.genre.trim()
      ? raw.genre.trim().slice(0, 60)
      : 'Feature Film';

  const theatricalDate = isValidIsoDate(raw.theatricalDate)
    ? raw.theatricalDate
    : new Date().toISOString().slice(0, 10);

  const boxOfficeTier =
    typeof raw.boxOfficeTier === 'string' && VALID_TIERS.has(raw.boxOfficeTier)
      ? (raw.boxOfficeTier as StoredMovie['boxOfficeTier'])
      : 'moderate';

  const performanceSummary =
    typeof raw.performanceSummary === 'string' && raw.performanceSummary.trim()
      ? raw.performanceSummary.trim().slice(0, 180)
      : null;

  const confirmedDigitalDate = isValidIsoDate(raw.confirmedDigitalDate)
    ? raw.confirmedDigitalDate
    : null;

  const webEstimatedDate = isValidIsoDate(raw.webEstimatedDate)
    ? raw.webEstimatedDate
    : null;

  const originalPredictedDate = isValidIsoDate(raw.originalPredictedDate)
    ? raw.originalPredictedDate
    : null;

  const personalTargetDate = isValidIsoDate(raw.personalTargetDate)
    ? raw.personalTargetDate
    : null;

  const customWindowMinDays =
    typeof raw.customWindowMinDays === 'number' &&
    Number.isFinite(raw.customWindowMinDays) &&
    raw.customWindowMinDays >= 1 &&
    raw.customWindowMinDays <= 365
      ? Math.round(raw.customWindowMinDays)
      : null;

  const customWindowMaxDays =
    typeof raw.customWindowMaxDays === 'number' &&
    Number.isFinite(raw.customWindowMaxDays) &&
    raw.customWindowMaxDays >= 1 &&
    raw.customWindowMaxDays <= 365
      ? Math.round(raw.customWindowMaxDays)
      : null;

  const expectedStreamingService =
    typeof raw.expectedStreamingService === 'string' && raw.expectedStreamingService.trim()
      ? raw.expectedStreamingService.trim().slice(0, 80)
      : 'PVOD Stores';

  const stickerId =
    typeof raw.stickerId === 'string' && VALID_STICKERS.has(raw.stickerId)
      ? raw.stickerId
      : 'popcorn_bow';

  const stickerRotation =
    typeof raw.stickerRotation === 'number' && Number.isFinite(raw.stickerRotation)
      ? Math.max(-15, Math.min(15, Math.round(raw.stickerRotation)))
      : 0;

  const pinned = Boolean(raw.pinned);
  const note = typeof raw.note === 'string' ? raw.note.trim().slice(0, 1000) : '';
  const watched = Boolean(raw.watched);

  const rating =
    typeof raw.rating === 'number' && Number.isFinite(raw.rating)
      ? Math.max(1, Math.min(5, Math.round(raw.rating)))
      : null;

  const sources: StoredSource[] = Array.isArray(raw.sources)
    ? raw.sources
        .filter(
          (s): s is Record<string, unknown> =>
            Boolean(s) && typeof s === 'object' && typeof (s as Record<string, unknown>).uri === 'string'
        )
        .filter((s) => isSafeHttpUrl(String(s.uri)))
        .slice(0, 6)
        .map((s) => ({
          title:
            typeof s.title === 'string' && s.title.trim()
              ? s.title.trim().slice(0, 140)
              : String(s.uri).slice(0, 140),
          uri: String(s.uri).slice(0, 1000),
        }))
    : [];

  const lastCheckedAt =
    typeof raw.lastCheckedAt === 'string' && !Number.isNaN(Date.parse(raw.lastCheckedAt))
      ? raw.lastCheckedAt
      : null;

  const createdAt =
    typeof raw.createdAt === 'string' && !Number.isNaN(Date.parse(raw.createdAt))
      ? raw.createdAt
      : new Date().toISOString();

  return {
    id,
    title,
    studioKey,
    studioLabel,
    genre,
    theatricalDate,
    boxOfficeTier,
    performanceSummary,
    confirmedDigitalDate,
    webEstimatedDate,
    originalPredictedDate,
    personalTargetDate,
    customWindowMinDays,
    customWindowMaxDays,
    expectedStreamingService,
    stickerId,
    stickerRotation,
    pinned,
    note,
    watched,
    rating,
    sources,
    lastCheckedAt,
    createdAt,
  };
}

async function ensureSchema(sql: NeonQueryFunction<false, false>): Promise<void> {
  if (!schemaInitPromise) {
    schemaInitPromise = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS movies (
          id TEXT PRIMARY KEY,
          workspace_key TEXT NOT NULL DEFAULT 'default',
          title TEXT NOT NULL,
          studio_key TEXT NOT NULL,
          studio_label TEXT NOT NULL,
          genre TEXT NOT NULL,
          theatrical_date TEXT NOT NULL,
          box_office_tier TEXT NOT NULL,
          performance_summary TEXT,
          confirmed_digital_date TEXT,
          web_estimated_date TEXT,
          original_predicted_date TEXT,
          personal_target_date TEXT,
          custom_window_min_days INTEGER,
          custom_window_max_days INTEGER,
          expected_streaming_service TEXT NOT NULL,
          sticker_id TEXT NOT NULL,
          sticker_rotation INTEGER NOT NULL DEFAULT 0,
          pinned BOOLEAN NOT NULL DEFAULT FALSE,
          note TEXT NOT NULL DEFAULT '',
          watched BOOLEAN NOT NULL DEFAULT FALSE,
          rating INTEGER,
          sources JSONB NOT NULL DEFAULT '[]'::jsonb,
          last_checked_at TIMESTAMPTZ,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        ALTER TABLE movies ADD COLUMN IF NOT EXISTS performance_summary TEXT
      `;
      await sql`
        ALTER TABLE movies ADD COLUMN IF NOT EXISTS web_estimated_date TEXT
      `;
      await sql`
        ALTER TABLE movies ADD COLUMN IF NOT EXISTS original_predicted_date TEXT
      `;
      await sql`
        ALTER TABLE movies ADD COLUMN IF NOT EXISTS personal_target_date TEXT
      `;
      await sql`
        ALTER TABLE movies ADD COLUMN IF NOT EXISTS last_checked_at TIMESTAMPTZ
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS idx_movies_workspace ON movies (workspace_key, created_at DESC)
      `;
    })().catch((err) => {
      schemaInitPromise = null;
      throw err;
    });
  }
  return schemaInitPromise;
}

function mapRowToMovie(row: Record<string, unknown>): StoredMovie {
  let parsedSources: StoredSource[] = [];
  if (Array.isArray(row.sources)) {
    parsedSources = row.sources as StoredSource[];
  } else if (typeof row.sources === 'string') {
    try {
      const p = JSON.parse(row.sources);
      if (Array.isArray(p)) parsedSources = p;
    } catch {
      parsedSources = [];
    }
  }

  return {
    id: String(row.id),
    title: String(row.title),
    studioKey: String(row.studio_key),
    studioLabel: String(row.studio_label),
    genre: String(row.genre),
    theatricalDate: String(row.theatrical_date),
    boxOfficeTier: (row.box_office_tier as StoredMovie['boxOfficeTier']) ?? 'moderate',
    performanceSummary: row.performance_summary ? String(row.performance_summary) : null,
    confirmedDigitalDate: row.confirmed_digital_date ? String(row.confirmed_digital_date) : null,
    webEstimatedDate: row.web_estimated_date ? String(row.web_estimated_date) : null,
    originalPredictedDate: row.original_predicted_date
      ? String(row.original_predicted_date)
      : null,
    personalTargetDate: row.personal_target_date ? String(row.personal_target_date) : null,
    customWindowMinDays:
      typeof row.custom_window_min_days === 'number' ? row.custom_window_min_days : null,
    customWindowMaxDays:
      typeof row.custom_window_max_days === 'number' ? row.custom_window_max_days : null,
    expectedStreamingService: String(row.expected_streaming_service),
    stickerId: String(row.sticker_id),
    stickerRotation: typeof row.sticker_rotation === 'number' ? row.sticker_rotation : 0,
    pinned: Boolean(row.pinned),
    note: row.note ? String(row.note) : '',
    watched: Boolean(row.watched),
    rating: typeof row.rating === 'number' ? row.rating : null,
    sources: parsedSources,
    lastCheckedAt: row.last_checked_at
      ? new Date(String(row.last_checked_at)).toISOString()
      : null,
    createdAt: row.created_at
      ? new Date(String(row.created_at)).toISOString()
      : new Date().toISOString(),
  };
}

export async function listMoviesFromNeon(workspaceKey: string): Promise<StoredMovie[]> {
  const sql = getSqlClient();
  await ensureSchema(sql);
  const rows = await sql`
    SELECT
      id,
      title,
      studio_key,
      studio_label,
      genre,
      theatrical_date,
      box_office_tier,
      performance_summary,
      confirmed_digital_date,
      web_estimated_date,
      original_predicted_date,
      personal_target_date,
      custom_window_min_days,
      custom_window_max_days,
      expected_streaming_service,
      sticker_id,
      sticker_rotation,
      pinned,
      note,
      watched,
      rating,
      sources,
      last_checked_at,
      created_at
    FROM movies
    WHERE workspace_key = ${workspaceKey}
    ORDER BY created_at DESC
  `;
  return rows.map((r) => mapRowToMovie(r as Record<string, unknown>));
}

export async function upsertMovieInNeon(
  workspaceKey: string,
  movie: StoredMovie
): Promise<StoredMovie> {
  const sql = getSqlClient();
  await ensureSchema(sql);

  if (movie.pinned) {
    await sql`
      UPDATE movies
      SET pinned = FALSE
      WHERE workspace_key = ${workspaceKey} AND id <> ${movie.id} AND pinned = TRUE
    `;
  }

  const sourcesJson = JSON.stringify(movie.sources ?? []);

  const rows = await sql`
    INSERT INTO movies (
      id,
      workspace_key,
      title,
      studio_key,
      studio_label,
      genre,
      theatrical_date,
      box_office_tier,
      performance_summary,
      confirmed_digital_date,
      web_estimated_date,
      original_predicted_date,
      personal_target_date,
      custom_window_min_days,
      custom_window_max_days,
      expected_streaming_service,
      sticker_id,
      sticker_rotation,
      pinned,
      note,
      watched,
      rating,
      sources,
      last_checked_at,
      created_at,
      updated_at
    )
    VALUES (
      ${movie.id},
      ${workspaceKey},
      ${movie.title},
      ${movie.studioKey},
      ${movie.studioLabel},
      ${movie.genre},
      ${movie.theatricalDate},
      ${movie.boxOfficeTier},
      ${movie.performanceSummary},
      ${movie.confirmedDigitalDate},
      ${movie.webEstimatedDate},
      ${movie.originalPredictedDate},
      ${movie.personalTargetDate},
      ${movie.customWindowMinDays},
      ${movie.customWindowMaxDays},
      ${movie.expectedStreamingService},
      ${movie.stickerId},
      ${movie.stickerRotation},
      ${movie.pinned},
      ${movie.note},
      ${movie.watched},
      ${movie.rating},
      ${sourcesJson}::jsonb,
      ${movie.lastCheckedAt}::timestamptz,
      ${movie.createdAt}::timestamptz,
      NOW()
    )
    ON CONFLICT (id) DO UPDATE SET
      workspace_key = EXCLUDED.workspace_key,
      title = EXCLUDED.title,
      studio_key = EXCLUDED.studio_key,
      studio_label = EXCLUDED.studio_label,
      genre = EXCLUDED.genre,
      theatrical_date = EXCLUDED.theatrical_date,
      box_office_tier = EXCLUDED.box_office_tier,
      performance_summary = EXCLUDED.performance_summary,
      confirmed_digital_date = EXCLUDED.confirmed_digital_date,
      web_estimated_date = EXCLUDED.web_estimated_date,
      original_predicted_date = EXCLUDED.original_predicted_date,
      personal_target_date = EXCLUDED.personal_target_date,
      custom_window_min_days = EXCLUDED.custom_window_min_days,
      custom_window_max_days = EXCLUDED.custom_window_max_days,
      expected_streaming_service = EXCLUDED.expected_streaming_service,
      sticker_id = EXCLUDED.sticker_id,
      sticker_rotation = EXCLUDED.sticker_rotation,
      pinned = EXCLUDED.pinned,
      note = EXCLUDED.note,
      watched = EXCLUDED.watched,
      rating = EXCLUDED.rating,
      sources = EXCLUDED.sources,
      last_checked_at = EXCLUDED.last_checked_at,
      updated_at = NOW()
    RETURNING *
  `;

  return mapRowToMovie(rows[0] as Record<string, unknown>);
}

export async function bulkSyncMoviesInNeon(
  workspaceKey: string,
  movies: StoredMovie[]
): Promise<StoredMovie[]> {
  const sql = getSqlClient();
  await ensureSchema(sql);

  const keepIds = new Set(movies.map((m) => m.id));
  const existingRows = await sql`
    SELECT id FROM movies WHERE workspace_key = ${workspaceKey}
  `;

  for (const row of existingRows) {
    const existingId = String((row as Record<string, unknown>).id ?? '');
    if (existingId && !keepIds.has(existingId)) {
      await sql`
        DELETE FROM movies
        WHERE id = ${existingId} AND workspace_key = ${workspaceKey}
      `;
    }
  }

  for (const movie of movies) {
    await upsertMovieInNeon(workspaceKey, movie);
  }
  return listMoviesFromNeon(workspaceKey);
}

export async function deleteMovieFromNeon(
  workspaceKey: string,
  movieId: string
): Promise<void> {
  const sql = getSqlClient();
  await ensureSchema(sql);
  await sql`
    DELETE FROM movies
    WHERE id = ${movieId} AND workspace_key = ${workspaceKey}
  `;
}
