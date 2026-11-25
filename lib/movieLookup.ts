import { GoogleGenAI } from '@google/genai';

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface LookupMoviePayload {
  title: string;
  studioKey: string;
  studioLabel: string;
  genre: string;
  theatricalDate: string | null;
  confirmedDigitalDate: string | null;
  customWindowMinDays: number | null;
  customWindowMaxDays: number | null;
  boxOfficeTier: 'blockbuster' | 'moderate' | 'indie';
  expectedStreamingService: string;
  note: string;
  sources: GroundingSource[];
}

function extractJsonObject(raw: string): Record<string, unknown> | null {
  const cleaned = raw
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/g, '')
    .trim();

  const startIdx = cleaned.indexOf('{');
  const endIdx = cleaned.lastIndexOf('}');
  if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) {
    return null;
  }

  const candidate = cleaned.slice(startIdx, endIdx + 1);
  try {
    return JSON.parse(candidate) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function isSafeHttpUrl(rawUri: string): boolean {
  try {
    const parsed = new URL(rawUri);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export async function lookupMovieDates(
  query: string,
  currentDate?: string
): Promise<LookupMoviePayload> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const err = new Error(
      'Movie search grounding requires a GEMINI_API_KEY secret. You can still add and estimate any movie manually below.'
    ) as Error & { statusCode?: number };
    err.statusCode = 503;
    throw err;
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const todayStr =
    typeof currentDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(currentDate)
      ? currentDate
      : new Date().toISOString().slice(0, 10);

  const prompt = `Today's date is ${todayStr}. Look up the theatrical release date, distributor/studio, and Digital / PVOD / VOD release date (or best expected digital release timeframe based on the studio's theatrical-to-digital window and box office performance) for the movie: "${query.trim()}".

Return ONLY a valid JSON object (no extra prose outside the JSON) with these exact keys:
{
  "title": "Exact official movie title",
  "studioKey": "One of: universal, warner, disney, sony, paramount, lionsgate, a24_neon, apple_amazon, other",
  "studioLabel": "Human-readable distributor name (e.g. Universal Pictures, Warner Bros., Walt Disney Studios, A24)",
  "genre": "Short 1-2 word genre (e.g. Musical Fantasy, Romance Drama, Sci-Fi Thriller, Animated)",
  "theatricalDate": "YYYY-MM-DD of US theatrical release, or null if unknown",
  "confirmedDigitalDate": "YYYY-MM-DD ONLY if an official digital/PVOD/VOD release date has been confirmed or already happened, otherwise null",
  "customWindowMinDays": integer minimum expected days from theatrical to PVOD/Digital if known or typical for this title (or null to use studio default),
  "customWindowMaxDays": integer maximum expected days from theatrical to PVOD/Digital if known or typical for this title (or null to use studio default),
  "boxOfficeTier": "One of: blockbuster (>$50M US opening or major tentpole), moderate ($15M-$50M), indie (<$15M or limited)",
  "expectedStreamingService": "Likely subscription streaming home after PVOD (e.g. Peacock, Max, Disney+, Netflix, Paramount+, Prime Video, Apple TV+)",
  "note": "Concise 1-2 sentence summary explaining its theatrical run, digital status, or best estimated VOD window."
}`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      tools: [{ googleSearch: {} }],
    },
  });

  const rawText = response.text ?? '';
  const parsed = extractJsonObject(rawText);

  if (!parsed) {
    const err = new Error(
      'Could not parse structured movie release details from search results. Try refining the movie title.'
    ) as Error & { statusCode?: number };
    err.statusCode = 502;
    throw err;
  }

  const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
  const sources: GroundingSource[] = [];
  const seenUris = new Set<string>();

  for (const chunk of chunks) {
    const uri = chunk?.web?.uri;
    const title = chunk?.web?.title;
    if (uri && isSafeHttpUrl(uri) && !seenUris.has(uri)) {
      seenUris.add(uri);
      sources.push({
        title: title || uri,
        uri,
      });
    }
  }

  const validStudioKeys = new Set([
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

  const rawStudioKey = typeof parsed.studioKey === 'string' ? parsed.studioKey : 'other';
  const rawTier = typeof parsed.boxOfficeTier === 'string' ? parsed.boxOfficeTier : 'moderate';

  return {
    title: typeof parsed.title === 'string' && parsed.title.trim() ? parsed.title.trim() : query.trim(),
    studioKey: validStudioKeys.has(rawStudioKey) ? rawStudioKey : 'other',
    studioLabel:
      typeof parsed.studioLabel === 'string' && parsed.studioLabel.trim()
        ? parsed.studioLabel.trim()
        : 'Independent / Studio',
    genre: typeof parsed.genre === 'string' && parsed.genre.trim() ? parsed.genre.trim() : 'Feature Film',
    theatricalDate:
      typeof parsed.theatricalDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.theatricalDate)
        ? parsed.theatricalDate
        : null,
    confirmedDigitalDate:
      typeof parsed.confirmedDigitalDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.confirmedDigitalDate)
        ? parsed.confirmedDigitalDate
        : null,
    customWindowMinDays:
      typeof parsed.customWindowMinDays === 'number' && Number.isFinite(parsed.customWindowMinDays)
        ? Math.max(7, Math.min(180, Math.round(parsed.customWindowMinDays)))
        : null,
    customWindowMaxDays:
      typeof parsed.customWindowMaxDays === 'number' && Number.isFinite(parsed.customWindowMaxDays)
        ? Math.max(7, Math.min(200, Math.round(parsed.customWindowMaxDays)))
        : null,
    boxOfficeTier:
      rawTier === 'blockbuster' || rawTier === 'moderate' || rawTier === 'indie' ? rawTier : 'moderate',
    expectedStreamingService:
      typeof parsed.expectedStreamingService === 'string' && parsed.expectedStreamingService.trim()
        ? parsed.expectedStreamingService.trim()
        : 'PVOD Stores',
    note:
      typeof parsed.note === 'string' && parsed.note.trim()
        ? parsed.note.trim()
        : 'Estimated from typical distributor release windows.',
    sources: sources.slice(0, 4),
  };
}
