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
  webEstimatedDate: string | null;
  originalPredictedDate: string | null;
  predictedDigitalDate: string | null;
  customWindowMinDays: number | null;
  customWindowMaxDays: number | null;
  boxOfficeTier: 'blockbuster' | 'moderate' | 'indie';
  performanceSummary: string | null;
  expectedStreamingService: string;
  note: string;
  sources: GroundingSource[];
}

const FETCH_HEADERS = {
  'User-Agent':
    'MatineeRibbon/1.0 (https://matinee-ribbon.netlify.app; support@matinee-ribbon.app)',
  Accept: 'application/json',
};

const BROWSER_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8',
};

const MONTHS: Record<string, number> = {
  january: 1,
  jan: 1,
  february: 2,
  feb: 2,
  march: 3,
  mar: 3,
  april: 4,
  apr: 4,
  may: 5,
  june: 6,
  jun: 6,
  july: 7,
  jul: 7,
  august: 8,
  aug: 8,
  september: 9,
  sept: 9,
  sep: 9,
  october: 10,
  oct: 10,
  november: 11,
  nov: 11,
  december: 12,
  dec: 12,
};

const STUDIO_SVOD_DEFAULTS: Record<string, string> = {
  universal: 'Peacock',
  warner: 'Max',
  disney: 'Disney+ / Hulu',
  sony: 'Netflix',
  paramount: 'Paramount+',
  lionsgate: 'Starz',
  a24_neon: 'Max / Hulu',
  apple_amazon: 'Apple TV+ / Prime Video',
  other: 'PVOD Stores',
};

const STUDIO_BOUNDS: Record<
  string,
  { standardMin: number; standardMax: number; blockbusterMin: number; blockbusterMax: number }
> = {
  universal: { standardMin: 18, standardMax: 24, blockbusterMin: 31, blockbusterMax: 45 },
  warner: { standardMin: 32, standardMax: 42, blockbusterMin: 42, blockbusterMax: 55 },
  disney: { standardMin: 55, standardMax: 65, blockbusterMin: 60, blockbusterMax: 75 },
  sony: { standardMin: 38, standardMax: 52, blockbusterMin: 48, blockbusterMax: 62 },
  paramount: { standardMin: 28, standardMax: 38, blockbusterMin: 35, blockbusterMax: 49 },
  lionsgate: { standardMin: 17, standardMax: 25, blockbusterMin: 24, blockbusterMax: 35 },
  a24_neon: { standardMin: 28, standardMax: 42, blockbusterMin: 35, blockbusterMax: 52 },
  apple_amazon: { standardMin: 30, standardMax: 42, blockbusterMin: 38, blockbusterMax: 52 },
  other: { standardMin: 30, standardMax: 45, blockbusterMin: 38, blockbusterMax: 55 },
};

const GLOBAL_ITUNES_STORES = ['US', 'GB', 'CA', 'AU', 'DE'] as const;

const PREMIERE_OR_FESTIVAL_KEYWORDS =
  /\b(festival|cannes|sundance|venice|tiff|toronto|berlin|berlinale|sxsw|telluride|tribeca|locarno|busan|premiere|theatre|theater|cinema|cinemas|curzon|mayfair|picturehouse|playhouse|alamo|cineworld|bfi|grand rex|palais|pavilion|auditorium|westfield|odeon|leicester|lincoln center|el capitan|dolby|palladium|studios|los angeles|new york(?: city)?|hollywood|beverly hills|burbank|westwood|london|paris|rome|madrid|seoul|tokyo|sydney|melbourne|chicago|austin|boston|miami|san francisco)\b/i;

const KNOWN_COMMERCIAL_COUNTRY_KEYWORDS =
  /\b(united states|u\.s\.|us|united kingdom|u\.k\.|uk|canada|australia|france|germany|spain|italy|japan|south korea|korea|brazil|mexico|india|china|ireland|new zealand|netherlands|sweden|norway|denmark|belgium|switzerland|austria|poland|portugal|argentina|taiwan|hong kong|singapore|worldwide|international)\b/i;

async function fetchJsonWithTimeout<T>(
  url: string,
  timeoutMs = 6500,
  headers: Record<string, string> = FETCH_HEADERS
): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { headers, signal: controller.signal });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchTextWithTimeout(
  url: string,
  timeoutMs = 6000,
  init?: RequestInit
): Promise<{ text: string; url: string } | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      ...init,
      headers: {
        ...BROWSER_HEADERS,
        ...(init?.headers ?? {}),
      },
      signal: controller.signal,
    });
    if (!res.ok) return null;
    return { text: await res.text(), url: res.url };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function toIsoDate(year: number, month: number, day: number): string | null {
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    year < 1920 ||
    year > 2035 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return null;
  }
  const test = new Date(Date.UTC(year, month - 1, day));
  if (
    test.getUTCFullYear() !== year ||
    test.getUTCMonth() !== month - 1 ||
    test.getUTCDate() !== day
  ) {
    return null;
  }
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function parseIsoUtc(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, (m || 1) - 1, d || 1));
}

function formatIsoUtc(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDaysIso(iso: string, days: number): string {
  const d = parseIsoUtc(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return formatIsoUtc(d);
}

function diffDaysIso(aIso: string, bIso: string): number {
  const msPerDay = 86_400_000;
  return Math.round((parseIsoUtc(aIso).getTime() - parseIsoUtc(bIso).getTime()) / msPerDay);
}

function snapToNearestTuesdayIso(iso: string): string {
  const d = parseIsoUtc(iso);
  const day = d.getUTCDay();
  const diffToTue = (2 - day + 7) % 7;
  const prevTueDiff = diffToTue === 0 ? 0 : diffToTue - 7;
  const offset = Math.abs(prevTueDiff) <= diffToTue ? prevTueDiff : diffToTue;
  d.setUTCDate(d.getUTCDate() + offset);
  return formatIsoUtc(d);
}

function formatReadableIso(iso: string): string {
  return parseIsoUtc(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function decodeHtmlEntities(raw: string): string {
  return raw
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;|&#8217;|&#8216;/g, "'")
    .replace(/&#8211;|&#8212;|&ndash;|&mdash;/g, '-')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_m, dec) => {
      const code = Number(dec);
      return Number.isFinite(code) ? String.fromCharCode(code) : '';
    });
}

function stripHtmlToLines(html: string): string {
  return decodeHtmlEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<(?:\/p|\/div|\/h[1-6]|br\s*\/?|\/li|\/tr)>/gi, '\n')
      .replace(/<[^>]+>/g, ' ')
  )
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n')
    .trim();
}

function stripWikiMarkup(raw: string): string {
  return decodeHtmlEntities(
    raw
      .replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, '')
      .replace(/<ref[^>]*\/>/gi, '')
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/\{\{cite[^}]*\}\}/gi, '')
      .replace(/\[\[(?:[^|\]]*\|)?([^\]]+)\]\]/g, '$1')
      .replace(/''+/g, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\{\{[^}]+\}\}/g, ' ')
  )
    .replace(/\s+/g, ' ')
    .trim();
}

function extractInfoboxField(wikitext: string, fieldName: string): string {
  const regex = new RegExp(
    `\\|\\s*${fieldName}\\s*=\\s*([\\s\\S]*?)(?=\\n\\s*\\||\\n\\}\\})`,
    'i'
  );
  const match = wikitext.match(regex);
  return match ? match[1].trim() : '';
}

function extractDateFromSentence(
  sentence: string,
  anchorIso?: string | null
): string | null {
  const monthNames =
    'January|Jan\\.?|February|Feb\\.?|March|Mar\\.?|April|Apr\\.?|May|June|Jun\\.?|July|Jul\\.?|August|Aug\\.?|September|Sept?\\.?|October|Oct\\.?|November|Nov\\.?|December|Dec\\.?';

  // Month DD, YYYY
  const mdy = sentence.match(
    new RegExp(`\\b(${monthNames})\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(\\d{4})\\b`, 'i')
  );
  if (mdy) {
    const key = mdy[1].replace('.', '').toLowerCase();
    const m = MONTHS[key];
    if (m) return toIsoDate(Number(mdy[3]), m, Number(mdy[2]));
  }

  // DD Month YYYY
  const dmy = sentence.match(
    new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(${monthNames})\\s+(\\d{4})\\b`, 'i')
  );
  if (dmy) {
    const key = dmy[2].replace('.', '').toLowerCase();
    const m = MONTHS[key];
    if (m) return toIsoDate(Number(dmy[3]), m, Number(dmy[1]));
  }

  // ISO YYYY-MM-DD
  const isoMatch = sentence.match(/\b(202\d-\d{2}-\d{2})\b/);
  if (isoMatch) {
    const [y, m, d] = isoMatch[1].split('-').map(Number);
    return toIsoDate(y, m, d);
  }

  // MM/DD/YYYY or MM/DD/YY or MM/DD
  const slashMatch = sentence.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/);
  if (slashMatch) {
    const m = Number(slashMatch[1]);
    const d = Number(slashMatch[2]);
    let y: number | null = null;
    if (slashMatch[3]) {
      const rawY = Number(slashMatch[3]);
      y = rawY < 100 ? 2000 + rawY : rawY;
    } else if (anchorIso) {
      const [anchorY, anchorM] = anchorIso.split('-').map(Number);
      y = m + 2 < anchorM ? anchorY + 1 : anchorY;
    }
    if (y) {
      const iso = toIsoDate(y, m, d);
      if (iso && (!anchorIso || diffDaysIso(iso, anchorIso) >= 7)) {
        return iso;
      }
    }
  }

  // Month DD (no year) — infer from anchor date when available
  if (anchorIso) {
    const md = sentence.match(
      new RegExp(`\\b(${monthNames})\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b`, 'i')
    );
    if (md) {
      const key = md[1].replace('.', '').toLowerCase();
      const monthNum = MONTHS[key];
      const dayNum = Number(md[2]);
      if (monthNum) {
        const [anchorYear, anchorMonth] = anchorIso.split('-').map(Number);
        const inferredYear = monthNum + 2 < anchorMonth ? anchorYear + 1 : anchorYear;
        const candidate = toIsoDate(inferredYear, monthNum, dayNum);
        if (candidate && diffDaysIso(candidate, anchorIso) >= 7) {
          return candidate;
        }
      }
    }
  }

  return null;
}

function parseVagueEstimateToTuesday(phrase: string, currentDateIso: string): string | null {
  const exact = extractDateFromSentence(phrase, currentDateIso);
  if (exact) return exact;

  const currentYear = Number(currentDateIso.slice(0, 4));
  const monthNames =
    'January|Jan\\.?|February|Feb\\.?|March|Mar\\.?|April|Apr\\.?|May|June|Jun\\.?|July|Jul\\.?|August|Aug\\.?|September|Sept?\\.?|October|Oct\\.?|November|Nov\\.?|December|Dec\\.?';

  // e.g. "Late November / Early December 2026"
  const crossMonth = phrase.match(
    new RegExp(`Late\\s+(${monthNames})\\s*\\/\\s*Early\\s+(${monthNames})(?:\\s+(\\d{4}))?`, 'i')
  );
  if (crossMonth) {
    const m2 = MONTHS[crossMonth[2].replace('.', '').toLowerCase()];
    const y = crossMonth[3] ? Number(crossMonth[3]) : currentYear;
    if (m2) {
      const target = toIsoDate(y, m2, 2);
      return target ? snapToNearestTuesdayIso(target) : null;
    }
  }

  const single = phrase.match(
    new RegExp(
      `(?:(Early\\s*\\/\\s*Mid|Mid\\s*\\/\\s*Late|Early|Mid|Late)\\s+)?(${monthNames})(?:\\s+(\\d{4}))?`,
      'i'
    )
  );
  if (single) {
    const qual = (single[1] || 'mid').toLowerCase().replace(/\s+/g, '');
    const m = MONTHS[single[2].replace('.', '').toLowerCase()];
    const y = single[3] ? Number(single[3]) : currentYear;
    if (m) {
      const day =
        qual === 'early'
          ? 5
          : qual === 'early/mid'
            ? 10
            : qual === 'mid'
              ? 15
              : qual === 'mid/late'
                ? 21
                : 25;
      const target = toIsoDate(y, m, day);
      return target ? snapToNearestTuesdayIso(target) : null;
    }
  }

  return null;
}

function normalizeTitleTokens(input: string): string[] {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !['the', 'and', 'for', 'with', 'part'].includes(w));
}

function titlesMatchRoughly(candidate: string, expected: string): boolean {
  const normCand = candidate.toLowerCase().replace(/[^a-z0-9]/g, '');
  const normExp = expected.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!normCand || !normExp) return false;
  if (normCand === normExp) return true;
  if (normCand.includes(normExp) || normExp.includes(normCand)) return true;
  const tokens = normalizeTitleTokens(expected);
  if (tokens.length === 0) return false;
  const matched = tokens.filter((t) => candidate.toLowerCase().includes(t));
  return matched.length >= Math.max(1, Math.ceil(tokens.length * 0.7));
}

const WIKIDATA_STUDIO_QIDS: Record<string, { studioKey: string; studioLabel: string }> = {
  Q168383: { studioKey: 'universal', studioLabel: 'Universal Pictures' },
  Q192557: { studioKey: 'universal', studioLabel: 'Universal Pictures' },
  Q954434: { studioKey: 'universal', studioLabel: 'Focus Features' },
  Q126399: { studioKey: 'warner', studioLabel: 'Warner Bros. Pictures' },
  Q8016302: { studioKey: 'warner', studioLabel: 'Warner Bros. Pictures' },
  Q79015: { studioKey: 'warner', studioLabel: 'New Line Cinema' },
  Q1323594: { studioKey: 'disney', studioLabel: 'Walt Disney Studios Motion Pictures' },
  Q7414: { studioKey: 'disney', studioLabel: 'Walt Disney Pictures' },
  Q434841: { studioKey: 'disney', studioLabel: '20th Century Studios' },
  Q953040: { studioKey: 'disney', studioLabel: 'Searchlight Pictures' },
  Q186941: { studioKey: 'sony', studioLabel: 'Sony Pictures Releasing' },
  Q1097348: { studioKey: 'sony', studioLabel: 'Sony Pictures Releasing' },
  Q130879: { studioKey: 'sony', studioLabel: 'Columbia Pictures' },
  Q461795: { studioKey: 'sony', studioLabel: 'TriStar Pictures' },
  Q254132: { studioKey: 'sony', studioLabel: 'Screen Gems' },
  Q159846: { studioKey: 'paramount', studioLabel: 'Paramount Pictures' },
  Q465449: { studioKey: 'paramount', studioLabel: 'Miramax' },
  Q515869: { studioKey: 'lionsgate', studioLabel: 'Lionsgate' },
  Q1329615: { studioKey: 'lionsgate', studioLabel: 'Lionsgate' },
  Q2399622: { studioKey: 'lionsgate', studioLabel: 'Roadside Attractions' },
  Q17096926: { studioKey: 'a24_neon', studioLabel: 'A24' },
  Q29043726: { studioKey: 'a24_neon', studioLabel: 'Neon' },
  Q3196299: { studioKey: 'a24_neon', studioLabel: 'IFC Films' },
  Q16984483: { studioKey: 'a24_neon', studioLabel: 'Bleecker Street' },
  Q38903: { studioKey: 'a24_neon', studioLabel: 'StudioCanal' },
  Q4740868: { studioKey: 'apple_amazon', studioLabel: 'Amazon MGM Studios' },
  Q179200: { studioKey: 'apple_amazon', studioLabel: 'Metro-Goldwyn-Mayer' },
  Q65363208: { studioKey: 'apple_amazon', studioLabel: 'Apple Original Films' },
  Q907311: { studioKey: 'other', studioLabel: 'Netflix' },
};

function classifyStudioName(label: string): { studioKey: string; studioLabel: string } | null {
  const lower = label.toLowerCase();
  if (lower.includes('universal') || lower.includes('focus features')) {
    return { studioKey: 'universal', studioLabel: label };
  }
  if (lower.includes('warner') || lower.includes('new line')) {
    return { studioKey: 'warner', studioLabel: label };
  }
  if (
    lower.includes('disney') ||
    lower.includes('20th century') ||
    lower.includes('twentieth century') ||
    lower.includes('pixar') ||
    lower.includes('searchlight') ||
    lower.includes('buena vista') ||
    lower.includes('marvel studios')
  ) {
    return { studioKey: 'disney', studioLabel: label };
  }
  if (
    lower.includes('sony') ||
    lower.includes('columbia') ||
    lower.includes('tristar') ||
    lower.includes('screen gems')
  ) {
    return { studioKey: 'sony', studioLabel: label };
  }
  if (
    lower.includes('paramount') ||
    lower.includes('miramax') ||
    lower.includes('republic pictures')
  ) {
    return { studioKey: 'paramount', studioLabel: label };
  }
  if (
    lower.includes('lionsgate') ||
    lower.includes('lions gate') ||
    lower.includes('summit') ||
    lower.includes('roadside attractions')
  ) {
    return { studioKey: 'lionsgate', studioLabel: label };
  }
  if (
    lower.includes('a24') ||
    lower.includes('neon') ||
    lower.includes('mubi') ||
    lower.includes('ifc') ||
    lower.includes('bleecker') ||
    lower.includes('magnolia') ||
    lower.includes('janus') ||
    lower.includes('briarcliff') ||
    lower.includes('vertical') ||
    lower.includes('rlje') ||
    lower.includes('studiocanal') ||
    lower.includes('angel studios')
  ) {
    return { studioKey: 'a24_neon', studioLabel: label };
  }
  if (
    lower.includes('apple') ||
    lower.includes('amazon') ||
    lower.includes('mgm') ||
    lower.includes('metro-goldwyn-mayer') ||
    lower.includes('united artists') ||
    lower.includes('orion pictures')
  ) {
    return { studioKey: 'apple_amazon', studioLabel: label };
  }
  return null;
}

function mapDistributorToStudio(rawDistributor: string): {
  studioKey: string;
  studioLabel: string;
} {
  // Unwrap Wikipedia list templates like {{Plainlist|\n* [[Universal Pictures]]}} before splitting
  const unwrapped = rawDistributor
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, '')
    .replace(/<ref[^>]*\/>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\{\{\s*(?:Plainlist|ubl|unbulleted list|flatlist|hlist|plain list|unbulleted)\s*\|?/gi, '\n')
    .replace(/\{\{efn[^}]*\}\}/gi, '')
    .replace(/\}\}/g, '')
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]+)\]\]/g, '$1')
    .replace(/''+/g, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '\n');

  const items = unwrapped
    .split(/[\n;*•,]+/)
    .map((s) => s.replace(/\([^)]*\)/g, '').trim())
    .filter((s) => s.length >= 2 && !/^\{\{/.test(s) && !/^through\s+/i.test(s));

  if (items.length === 0) {
    return { studioKey: 'other', studioLabel: 'Studio Release' };
  }

  // Prefer US/Global distributor if listed alongside an international sub-distributor
  const rawLines = unwrapped
    .split(/[\n;*•]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 2);
  const usLine = rawLines.find((l) => /\b(united states|u\.s\.|north america|worldwide)\b/i.test(l));
  if (usLine) {
    const cleanUs = usLine.replace(/\([^)]*\)/g, '').trim();
    const classifiedUs = classifyStudioName(cleanUs);
    if (classifiedUs) return classifiedUs;
  }

  for (const item of items) {
    const classified = classifyStudioName(item);
    if (classified) return classified;
  }

  return { studioKey: 'other', studioLabel: items[0].slice(0, 60) };
}

function inferDistributorFromText(text: string): {
  studioKey: string;
  studioLabel: string;
} | null {
  const candidates = [
    'Universal Pictures',
    'Focus Features',
    'Warner Bros.',
    'New Line Cinema',
    'Walt Disney Studios',
    '20th Century Studios',
    'Searchlight Pictures',
    'Sony Pictures',
    'Columbia Pictures',
    'Paramount Pictures',
    'Lionsgate',
    'Amazon MGM',
    'MGM',
    'Apple Original Films',
    'A24',
    'NEON',
    'Bleecker Street',
    'Briarcliff Entertainment',
    'IFC Films',
    'Magnolia Pictures',
    'MUBI',
  ];
  for (const name of candidates) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`\\b${escaped}\\b`, 'i').test(text)) {
      const classified = classifyStudioName(name);
      if (classified) return classified;
    }
  }
  return null;
}

interface GrossParsed {
  tier: 'blockbuster' | 'moderate' | 'indie';
  millions: number;
  formatted: string;
}

function formatGrossMillions(inMillions: number): string {
  if (inMillions >= 1000) {
    return `$${(inMillions / 1000).toFixed(2).replace(/\.00$/, '')}B`;
  }
  if (inMillions >= 100) {
    return `$${inMillions.toFixed(1).replace(/\.0$/, '')}M`;
  }
  return `$${inMillions.toFixed(1).replace(/\.0$/, '')}M`;
}

function parseGrossInfo(rawGross: string): GrossParsed | null {
  const unwrapped = rawGross.replace(/\{\{(?:USD|currency)\|([^|}]+)[^}]*\}\}/gi, '$1');
  const cleaned = stripWikiMarkup(unwrapped).toLowerCase();
  const numMatch = cleaned.match(/([\d,.]+)\s*(billion|million|mil|m|b)?/i);
  if (!numMatch) return null;

  const val = Number(numMatch[1].replace(/,/g, ''));
  if (!Number.isFinite(val) || val <= 0) return null;

  const unit = (numMatch[2] || '').toLowerCase();
  const inMillions =
    unit === 'billion' || unit === 'b'
      ? val * 1000
      : unit === 'million' || unit === 'mil' || unit === 'm'
        ? val
        : val / 1_000_000;

  if (!Number.isFinite(inMillions) || inMillions <= 0) return null;

  const tier: 'blockbuster' | 'moderate' | 'indie' =
    inMillions >= 120 ? 'blockbuster' : inMillions >= 25 ? 'moderate' : 'indie';

  return {
    tier,
    millions: inMillions,
    formatted: formatGrossMillions(inMillions),
  };
}

// ============================================================================
// SOURCE 1: DVDReleaseDates.com (authoritative theatrical + Digital HD dates)
// ============================================================================
interface DvdReleaseDatesResult {
  title: string | null;
  url: string;
  theatricalDate: string | null;
  digitalDate: string | null;
  digitalIsPastOrConfirmed: boolean;
  grossInfo: GrossParsed | null;
  genre: string | null;
}

async function fetchDvdReleaseDates(
  query: string,
  currentDateIso: string
): Promise<DvdReleaseDatesResult | null> {
  const searchRes = await fetchTextWithTimeout('https://www.dvdsreleasedates.com/search/', 6000, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ searchStr: query }).toString(),
  });
  if (!searchRes) return null;

  let pageHtml = searchRes.text;
  let pageUrl =
    pageHtml.match(/<link rel=['"]canonical['"] href=['"]([^'"]+)['"]/i)?.[1] ||
    searchRes.url;

  if (!pageHtml.includes('movietable')) {
    const fieldIdx = pageHtml.indexOf("id='field'");
    const rightIdx = pageHtml.indexOf("id='rightcolumn'");
    const mostReqIdx = pageHtml.indexOf('Most Requested');
    const sliceEnd =
      rightIdx > fieldIdx
        ? rightIdx
        : mostReqIdx > fieldIdx
          ? mostReqIdx
          : fieldIdx + 9000;
    const resultBlock =
      fieldIdx >= 0 ? pageHtml.slice(fieldIdx, sliceEnd) : pageHtml.slice(0, 9000);

    const candidates: Array<{ href: string; text: string; idNum: number }> = [];
    const linkRegex = /href=['"](\/movies\/(\d+)\/[^'"]+)['"][^>]*>([\s\S]*?)<\/a>/gi;
    let m: RegExpExecArray | null;
    while ((m = linkRegex.exec(resultBlock)) !== null) {
      const text = decodeHtmlEntities(m[3].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
      if (!text) continue;
      candidates.push({ href: m[1], text, idNum: Number(m[2]) || 0 });
    }

    const matching = candidates.filter((c) => titlesMatchRoughly(c.text, query));
    const pool = matching.length > 0 ? matching : candidates;
    if (pool.length === 0) return null;

    // Prefer the highest movie ID (most recent release matching title)
    pool.sort((a, b) => b.idNum - a.idNum);
    const chosen = pool[0];
    const detailUrl = `https://www.dvdsreleasedates.com${chosen.href}`;
    const detailRes = await fetchTextWithTimeout(detailUrl, 5500);
    if (!detailRes || !detailRes.text.includes('movietable')) return null;
    pageHtml = detailRes.text;
    pageUrl =
      pageHtml.match(/<link rel=['"]canonical['"] href=['"]([^'"]+)['"]/i)?.[1] ||
      detailUrl;
  }

  const rawName = pageHtml.match(/<span itemprop=['"]name['"]>([\s\S]*?)<\/span>/i)?.[1];
  const parsedTitle = rawName
    ? decodeHtmlEntities(rawName.replace(/<[^>]+>/g, '').trim())
    : null;

  if (parsedTitle && !titlesMatchRoughly(parsedTitle, query)) {
    return null;
  }

  const theaterIso =
    pageHtml.match(/Theater date[\s\S]{0,160}?content=['"](\d{4}-\d{2}-\d{2})['"]/i)?.[1] ||
    (() => {
      const raw = pageHtml.match(
        /Theater date[\s\S]{0,160}?<span class=['"]mediumtext['"]>([\s\S]*?)<\/span>/i
      )?.[1];
      return raw ? extractDateFromSentence(raw.replace(/<[^>]+>/g, ' ')) : null;
    })();

  const rawGross = pageHtml.match(
    /Theater gross[\s\S]{0,140}?<span class=['"]mediumtext['"]>([\s\S]*?)<\/span>/i
  )?.[1];
  const grossInfo = rawGross
    ? parseGrossInfo(rawGross.replace(/<[^>]+>/g, ' '))
    : null;

  const genreMatches = [
    ...pageHtml.matchAll(/<span itemprop=['"]genre['"]>([\s\S]*?)<\/span>/gi),
  ].map((g) => decodeHtmlEntities(g[1].trim()));
  const genre = genreMatches[0] || null;

  const h2Raw = pageHtml.match(/<h2[^>]*>([\s\S]*?)<\/h2>/i)?.[1] || '';
  const digitalSpanMatch = h2Raw.match(
    /Digital HD[^.<]*?<span class=['"]([^'"]*)['"][^>]*>([\s\S]*?)<\/span>/i
  );
  let digitalDate: string | null = null;
  let digitalIsPastOrConfirmed = false;

  if (digitalSpanMatch) {
    const cls = digitalSpanMatch[1].toLowerCase();
    const text = decodeHtmlEntities(digitalSpanMatch[2].replace(/<[^>]+>/g, ' ').trim());
    if (!/not announced|tba/i.test(text)) {
      digitalDate = extractDateFromSentence(text, theaterIso || currentDateIso);
      if (digitalDate && (cls.includes('past') || digitalDate <= currentDateIso)) {
        digitalIsPastOrConfirmed = true;
      }
    }
  } else {
    // Fallback to lower "Digital HD Release Date" box on page
    const lowerDigital = pageHtml.match(/Digital HD Release Date\s*<[^>]*>?\s*([^<\n]+)/i)?.[1];
    if (lowerDigital && !/not announced|tba/i.test(lowerDigital)) {
      digitalDate = extractDateFromSentence(lowerDigital, theaterIso || currentDateIso);
      if (digitalDate && digitalDate <= currentDateIso) {
        digitalIsPastOrConfirmed = true;
      }
    }
  }

  return {
    title: parsedTitle,
    url: pageUrl,
    theatricalDate: theaterIso,
    digitalDate,
    digitalIsPastOrConfirmed,
    grossInfo,
    genre,
  };
}

// ============================================================================
// SOURCE 2: WhenToStream.com (Weekly Tracking Report + WP REST posts)
// ============================================================================
interface WpPost {
  link?: string;
  date?: string;
  title?: { rendered?: string };
  content?: { rendered?: string };
}

interface WhenToStreamResult {
  confirmedDigitalDate: string | null;
  estimatedDigitalDate: string | null;
  estimatePhrase: string | null;
  trackingNote: string | null;
  theatricalDate: string | null;
  streamingService: string | null;
  sources: GroundingSource[];
}

async function fetchWhenToStreamSignals(
  title: string,
  currentDateIso: string
): Promise<WhenToStreamResult> {
  const [trackingPosts, titlePosts] = await Promise.all([
    fetchJsonWithTimeout<WpPost[]>(
      'https://www.whentostream.com/wp-json/wp/v2/posts?per_page=1&search=Weekly+Tracking+Report',
      5500,
      BROWSER_HEADERS
    ),
    fetchJsonWithTimeout<WpPost[]>(
      `https://www.whentostream.com/wp-json/wp/v2/posts?per_page=5&search=${encodeURIComponent(title)}`,
      5500,
      BROWSER_HEADERS
    ),
  ]);

  let confirmedDigitalDate: string | null = null;
  let estimatedDigitalDate: string | null = null;
  let estimatePhrase: string | null = null;
  let trackingNote: string | null = null;
  let theatricalDate: string | null = null;
  let streamingService: string | null = null;
  const sources: GroundingSource[] = [];

  const titleTokens = normalizeTitleTokens(title);
  const titleUpper = title.toUpperCase();

  // 1. Inspect latest Weekly Tracking Report
  const report = Array.isArray(trackingPosts) ? trackingPosts[0] : null;
  if (report?.content?.rendered) {
    const text = stripHtmlToLines(report.content.rendered);
    const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);

    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];
      // Movie sections in Weekly Tracking Report appear as uppercase headings right before Theatrical Release Date
      const nextFew = lines.slice(i + 1, i + 4).join(' ');
      const looksLikeMovieHeading =
        line.length >= 2 &&
        line.length <= 90 &&
        line === line.toUpperCase() &&
        /Theatrical Release Date:/i.test(nextFew) &&
        (line.includes(titleUpper) ||
          (titleTokens.length > 0 &&
            titleTokens.every((t) => line.toLowerCase().includes(t))));

      if (looksLikeMovieHeading) {
        const blockLines: string[] = [];
        for (let j = i + 1; j < Math.min(i + 12, lines.length); j += 1) {
          if (
            j > i + 1 &&
            lines[j].length <= 90 &&
            lines[j] === lines[j].toUpperCase() &&
            /[A-Z]{3,}/.test(lines[j]) &&
            !/PVOD|VOD|SVOD|AMAZON|TBA|N\/A/i.test(lines[j])
          ) {
            break;
          }
          blockLines.push(lines[j]);
        }

        const block = blockLines.join(' ');
        const theatMatch = block.match(/Theatrical Release Date:\s*([^\n]+?)(?=\s*Tracking:|$)/i);
        if (theatMatch) {
          theatricalDate = extractDateFromSentence(theatMatch[1]);
        }

        const trackMatch = block.match(/Tracking:\s*([\s\S]+?)(?=\s*Pre-Order|$)/i);
        if (trackMatch) {
          trackingNote = trackMatch[1].trim().slice(0, 220);
          if (/release date is set|confirmed for|arriving on|hits digital on/i.test(trackingNote)) {
            confirmedDigitalDate = extractDateFromSentence(
              trackingNote,
              theatricalDate || currentDateIso
            );
          }
        }

        const estMatch = block.match(
          /(?:PVOD|VOD\/Digital|Digital)\s+Estimate:\s*([^\n]+?)(?=\s*Amazon Pre-Order|$)/i
        );
        if (estMatch && !confirmedDigitalDate) {
          estimatePhrase = estMatch[1].trim();
          estimatedDigitalDate = parseVagueEstimateToTuesday(estimatePhrase, currentDateIso);
        }

        if (report.link) {
          sources.push({
            title: `WhenToStream: ${decodeHtmlEntities(report.title?.rendered || 'Weekly Tracking Report')}`,
            uri: report.link,
          });
        }
        break;
      }
    }
  }

  // 2. Inspect individual WhenToStream posts mentioning the movie
  if (Array.isArray(titlePosts)) {
    const streamerRegex =
      /\b(Peacock|HBO Max|Max|Disney\+|Hulu|Netflix|Paramount\+|Prime Video|Apple TV\+|Starz)\b/i;

    for (const post of titlePosts) {
      const pTitle = decodeHtmlEntities(post.title?.rendered || '');
      const pBody = stripHtmlToLines(post.content?.rendered || '');
      const mentionsMovie =
        pTitle.toLowerCase().includes(title.toLowerCase()) ||
        pBody.toLowerCase().includes(title.toLowerCase());

      if (!mentionsMovie) continue;

      if (post.link && sources.length < 2) {
        sources.push({
          title: `WhenToStream: ${pTitle.slice(0, 75)}`,
          uri: post.link,
        });
      }

      if (!streamingService) {
        const headerStreamMatch = pTitle.match(streamerRegex);
        if (headerStreamMatch) streamingService = headerStreamMatch[1];
      }

      if (
        !confirmedDigitalDate &&
        /New Release Tuesday|PVOD|Digital/i.test(pTitle) &&
        pTitle.toLowerCase().includes(title.toLowerCase())
      ) {
        const sentences = pBody.split(/(?<=[.!?])\s+/);
        for (const s of sentences) {
          if (
            s.toLowerCase().includes(title.toLowerCase()) &&
            /\b(available|digital|pvod|vod|rent|buy|release date)\b/i.test(s)
          ) {
            const d = extractDateFromSentence(s, post.date?.slice(0, 10) || currentDateIso);
            if (d && (!theatricalDate || diffDaysIso(d, theatricalDate) >= 10)) {
              confirmedDigitalDate = d;
              break;
            }
          }
        }
      }
    }
  }

  return {
    confirmedDigitalDate,
    estimatedDigitalDate,
    estimatePhrase,
    trackingNote,
    theatricalDate,
    streamingService,
    sources,
  };
}

// ============================================================================
// SOURCE 3: Wikipedia + Wikidata (global theatrical dates & Home media)
// ============================================================================
function parseFilmDateTemplateGlobal(rawReleased: string): {
  earliestGlobal: string | null;
  earliestLocation: string | null;
  usDate: string | null;
  streamingDate: string | null;
} {
  const parsedDates: { iso: string; location: string }[] = [];
  const filmDateRegex = /\{\{Film date\|([^}]+)\}\}/gi;
  const streamingLocationRegex =
    /\b(netflix|disney\+|hulu|prime video|amazon|apple tv\+|peacock|max|paramount\+|digital|vod)\b/i;
  let match: RegExpExecArray | null;

  while ((match = filmDateRegex.exec(rawReleased)) !== null) {
    const parts = match[1]
      .split('|')
      .map((p) => p.trim())
      .filter((p) => p && !p.includes('='));

    for (let i = 0; i + 2 < parts.length; i += 1) {
      const y = Number(parts[i]);
      const m = Number(parts[i + 1]);
      const d = Number(parts[i + 2]);
      const iso = toIsoDate(y, m, d);
      if (iso) {
        const nextVal = parts[i + 3] || '';
        const isNextYear = /^\d{4}$/.test(nextVal);
        const loc = isNextYear ? '' : stripWikiMarkup(nextVal);
        parsedDates.push({ iso, location: loc });
        i += isNextYear ? 2 : 3;
      }
    }
  }

  if (parsedDates.length > 0) {
    parsedDates.sort((a, b) => a.iso.localeCompare(b.iso));
    const streamingEntry = parsedDates.find((d) => streamingLocationRegex.test(d.location));
    const theatricalPool = parsedDates.filter((d) => !streamingLocationRegex.test(d.location));
    const nonPremiereDates = theatricalPool.filter(
      (d) => !PREMIERE_OR_FESTIVAL_KEYWORDS.test(d.location)
    );
    const countryDates = nonPremiereDates.filter((d) =>
      KNOWN_COMMERCIAL_COUNTRY_KEYWORDS.test(d.location)
    );
    const pool =
      countryDates.length > 0
        ? countryDates
        : nonPremiereDates.length > 0
          ? nonPremiereDates
          : theatricalPool.length > 0
            ? theatricalPool
            : parsedDates;
    const earliest = pool[0];
    const us = pool.find((d) => /\b(united states|u\.s\.|us)\b/i.test(d.location));
    return {
      earliestGlobal: earliest.iso,
      earliestLocation: earliest.location || 'Global',
      usDate: us?.iso ?? null,
      streamingDate: streamingEntry?.iso ?? null,
    };
  }

  const startMatch = rawReleased.match(/\{\{Start date\|(\d{4})\|(\d{1,2})\|(\d{1,2})/i);
  if (startMatch) {
    const iso = toIsoDate(Number(startMatch[1]), Number(startMatch[2]), Number(startMatch[3]));
    return {
      earliestGlobal: iso,
      earliestLocation: 'Global',
      usDate: null,
      streamingDate: null,
    };
  }

  const proseDate = extractDateFromSentence(stripWikiMarkup(rawReleased));
  return {
    earliestGlobal: proseDate,
    earliestLocation: 'Global',
    usDate: null,
    streamingDate: null,
  };
}

function extractDigitalAndStreamingFromWikitext(
  wikitext: string,
  defaultStreaming: string,
  theatricalDate: string | null
): {
  confirmedDigitalDate: string | null;
  streamingService: string;
  homeMediaSummary: string | null;
} {
  const homeMediaIdx = wikitext.search(
    /==+\s*(?:Home media|Digital|Streaming|Video on demand)[^=\n]*==+/i
  );
  const releaseIdx = wikitext.search(/==+\s*Release\s*==+/i);
  const sliceStart = homeMediaIdx >= 0 ? homeMediaIdx : releaseIdx;
  const relevantRaw =
    sliceStart >= 0 ? wikitext.slice(sliceStart, sliceStart + 14000) : wikitext;

  const withoutHeadings = relevantRaw.replace(/={2,}\s*[^=\n]+\s*={2,}/g, ' ');
  const prose = stripWikiMarkup(withoutHeadings);
  const sentences = prose.split(/(?<=[.!?])\s+/);

  let confirmedDigitalDate: string | null = null;
  let streamingService = defaultStreaming;
  let homeMediaSummary: string | null = null;

  const digitalKeywords =
    /\b(digital(?:ly)?|digital download|video on demand|vod|pvod|electronic sell-through|digital platforms|digital release)\b/i;
  const streamerPattern =
    /\b(Peacock|Max|HBO Max|Disney\+|Hulu|Netflix|Paramount\+|Prime Video|Amazon Prime|Apple TV\+|Starz)\b/i;

  for (const sentence of sentences) {
    if (!homeMediaSummary && digitalKeywords.test(sentence)) {
      homeMediaSummary = sentence.slice(0, 220);
    }

    if (digitalKeywords.test(sentence)) {
      const foundDate = extractDateFromSentence(sentence, theatricalDate);
      if (
        foundDate &&
        !confirmedDigitalDate &&
        (!theatricalDate || diffDaysIso(foundDate, theatricalDate) >= 10)
      ) {
        confirmedDigitalDate = foundDate;
        homeMediaSummary = sentence.slice(0, 220);
      }
    }

    const sMatch = sentence.match(streamerPattern);
    if (sMatch && streamingService === defaultStreaming) {
      streamingService = sMatch[1];
    }
  }

  return {
    confirmedDigitalDate,
    streamingService,
    homeMediaSummary,
  };
}

interface WikiSearchResult {
  query?: {
    search?: Array<{ title: string; snippet?: string }>;
  };
}

interface WikiPageResponse {
  query?: {
    pages?: Record<
      string,
      {
        title?: string;
        pageprops?: { wikibase_item?: string };
        revisions?: Array<{
          slots?: { main?: { '*'?: string } };
        }>;
      }
    >;
  };
}

interface WikidataResponse {
  entities?: Record<
    string,
    {
      labels?: { en?: { value?: string } };
      claims?: {
        P577?: Array<{
          mainsnak?: {
            datavalue?: {
              value?: { time?: string; precision?: number };
            };
          };
        }>;
        P750?: Array<{
          mainsnak?: {
            datavalue?: {
              value?: { id?: string };
            };
          };
        }>;
        P272?: Array<{
          mainsnak?: {
            datavalue?: {
              value?: { id?: string };
            };
          };
        }>;
        P2142?: Array<{
          mainsnak?: {
            datavalue?: {
              value?: { amount?: string };
            };
          };
        }>;
      };
    }
  >;
}

interface ItunesSearchResponse {
  results?: Array<{
    wrapperType?: string;
    kind?: string;
    artistName?: string;
    trackName?: string;
    primaryGenreName?: string;
    releaseDate?: string;
    trackRentalPrice?: number;
    trackPrice?: number;
    trackHdPrice?: number;
    trackViewUrl?: string;
  }>;
}

async function fetchWikidataReleaseSignals(qid: string): Promise<{
  earliestCommercialIso: string | null;
  grossInfo: GrossParsed | null;
  distributor: { studioKey: string; studioLabel: string } | null;
}> {
  const url = `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${encodeURIComponent(qid)}&props=claims&format=json`;
  const data = await fetchJsonWithTimeout<WikidataResponse>(url, 4500);
  const claims = data?.entities?.[qid]?.claims;
  if (!claims) {
    return { earliestCommercialIso: null, grossInfo: null, distributor: null };
  }

  const dates: string[] = [];
  for (const claim of claims.P577 ?? []) {
    const timeStr = claim.mainsnak?.datavalue?.value?.time;
    const precision = claim.mainsnak?.datavalue?.value?.precision ?? 0;
    if (!timeStr || precision < 11) continue;
    const m = timeStr.match(/^\+?(\d{4})-(\d{2})-(\d{2})T/);
    if (!m) continue;
    const iso = toIsoDate(Number(m[1]), Number(m[2]), Number(m[3]));
    if (iso) dates.push(iso);
  }

  dates.sort();
  let earliestCommercialIso: string | null = null;
  if (dates.length > 0) {
    earliestCommercialIso = dates[0];
    if (dates.length >= 3 && diffDaysIso(dates[2], dates[0]) > 21) {
      earliestCommercialIso = dates[1];
    }
  }

  let grossInfo: GrossParsed | null = null;
  const amounts = (claims.P2142 ?? [])
    .map((c) => Number(String(c.mainsnak?.datavalue?.value?.amount ?? '').replace(/^\+/, '')))
    .filter((n) => Number.isFinite(n) && n > 0);
  if (amounts.length > 0) {
    const inMillions = Math.max(...amounts) / 1_000_000;
    grossInfo = {
      tier: inMillions >= 120 ? 'blockbuster' : inMillions >= 25 ? 'moderate' : 'indie',
      millions: inMillions,
      formatted: formatGrossMillions(inMillions),
    };
  }

  // Extract distributor from P750 (distributed by), falling back to P272 (production company)
  const distIds = (claims.P750 ?? [])
    .map((c) => c.mainsnak?.datavalue?.value?.id)
    .filter((id): id is string => Boolean(id));
  const prodIds = (claims.P272 ?? [])
    .map((c) => c.mainsnak?.datavalue?.value?.id)
    .filter((id): id is string => Boolean(id));

  let distributor: { studioKey: string; studioLabel: string } | null = null;
  for (const id of distIds) {
    if (WIKIDATA_STUDIO_QIDS[id]) {
      distributor = WIKIDATA_STUDIO_QIDS[id];
      break;
    }
  }

  // If unknown Q-ID in P750, resolve its English label via Wikidata
  if (!distributor && distIds.length > 0) {
    const idsParam = distIds.slice(0, 4).join('|');
    const lblRes = await fetchJsonWithTimeout<WikidataResponse>(
      `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${encodeURIComponent(idsParam)}&props=labels&languages=en&format=json`,
      3500
    );
    for (const id of distIds.slice(0, 4)) {
      const label = lblRes?.entities?.[id]?.labels?.en?.value;
      if (label) {
        const classified = classifyStudioName(label);
        if (classified) {
          distributor = classified;
          break;
        }
        if (!distributor) {
          distributor = { studioKey: 'other', studioLabel: label };
        }
      }
    }
  }

  if (!distributor) {
    for (const id of prodIds) {
      if (WIKIDATA_STUDIO_QIDS[id]) {
        distributor = WIKIDATA_STUDIO_QIDS[id];
        break;
      }
    }
  }

  return { earliestCommercialIso, grossInfo, distributor };
}

async function fetchGlobalItunesSignals(resolvedTitle: string): Promise<{
  earliestDigitalDate: string | null;
  storefront: string | null;
  source: GroundingSource | null;
  genre: string | null;
}> {
  const results = await Promise.all(
    GLOBAL_ITUNES_STORES.map(async (country) => {
      const url =
        `https://itunes.apple.com/search?media=movie&entity=movie&country=${country}&limit=5&term=` +
        encodeURIComponent(resolvedTitle);
      const res = await fetchJsonWithTimeout<ItunesSearchResponse>(url, 4500);
      const match = res?.results?.find(
        (item) =>
          (item.kind === 'feature-movie' || item.wrapperType === 'track') &&
          item.trackName &&
          titlesMatchRoughly(item.trackName, resolvedTitle)
      );
      return match ? { country, match } : null;
    })
  );

  const valid = results.filter(
    (r): r is { country: (typeof GLOBAL_ITUNES_STORES)[number]; match: NonNullable<ItunesSearchResponse['results']>[number] } =>
      Boolean(r)
  );

  if (valid.length === 0) {
    return { earliestDigitalDate: null, storefront: null, source: null, genre: null };
  }

  let earliestIso: string | null = null;
  let earliestCountry: string | null = null;
  let bestSource: GroundingSource | null = null;
  let genre: string | null = null;

  for (const { country, match } of valid) {
    if (!genre && match.primaryGenreName) genre = match.primaryGenreName;
    if (!bestSource && match.trackViewUrl) {
      bestSource = {
        title: `Apple TV (${country}): ${match.trackName || resolvedTitle}`,
        uri: match.trackViewUrl,
      };
    }

    const hasDigitalOffer = Boolean(
      match.trackRentalPrice || match.trackPrice || match.trackHdPrice
    );
    const iso = match.releaseDate?.slice(0, 10);
    if (hasDigitalOffer && iso && /^\d{4}-\d{2}-\d{2}$/.test(iso)) {
      if (!earliestIso || iso < earliestIso) {
        earliestIso = iso;
        earliestCountry = country;
        if (match.trackViewUrl) {
          bestSource = {
            title: `Apple TV (${country}): ${match.trackName || resolvedTitle}`,
            uri: match.trackViewUrl,
          };
        }
      }
    }
  }

  return {
    earliestDigitalDate: earliestIso,
    storefront: earliestCountry,
    source: bestSource,
    genre,
  };
}

interface BoxOfficeMojoSignals {
  url: string;
  peakTheaters: number;
  latestTheaters: number;
  latestWeekChange: number;
  latestWeekendNum: number;
  retentionPct: number;
  droppedPct: number;
  droppedFromMostTheaters: boolean;
  losingScreens: boolean;
  grossInfo: GrossParsed | null;
}

async function fetchBoxOfficeMojoSignals(
  title: string,
  targetYear: string | null,
  currentDateIso: string
): Promise<BoxOfficeMojoSignals | null> {
  const searchUrl =
    'https://www.boxofficemojo.com/search/?q=' + encodeURIComponent(title);
  const searchRes = await fetchTextWithTimeout(searchUrl, 4500);
  if (!searchRes) return null;

  const html = searchRes.text;
  const fallbackYear = targetYear || currentDateIso.slice(0, 4);
  const candidates: Array<{ path: string; text: string; score: number }> = [];
  const linkRegex = /href="(\/title\/tt\d+[^"]*)"[^>]*>([^<]+)<\/a>/gi;
  let m: RegExpExecArray | null;

  while ((m = linkRegex.exec(html)) !== null) {
    const linkTitle = decodeHtmlEntities(m[2].trim());
    if (!titlesMatchRoughly(linkTitle, title)) continue;

    const afterSnippet = html.slice(m.index, m.index + 420);
    let score = linkTitle.toLowerCase() === title.toLowerCase() ? 5 : 2;
    if (afterSnippet.includes(`(${fallbackYear})`) || afterSnippet.includes(fallbackYear)) {
      score += 6;
    }
    const prevYear = String(Number(fallbackYear) - 1);
    if (afterSnippet.includes(`(${prevYear})`)) {
      score += 2;
    }
    // Penalize noticeably older titles when a recent year is expected
    const oldYearMatch = afterSnippet.match(/\((19\d{2}|20[01]\d|202[0-3])\)/);
    if (oldYearMatch && Number(fallbackYear) >= 2025) {
      score -= 8;
    }
    candidates.push({ path: m[1], text: linkTitle, score });
  }

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => b.score - a.score);
  const best = candidates[0];
  if (best.score < 0) return null;

  const titleRes = await fetchTextWithTimeout(
    `https://www.boxofficemojo.com${best.path}`,
    4500
  );
  if (!titleRes) return null;

  const tHtml = titleRes.text;
  const pageTitleTag = tHtml.match(/<title>([\s\S]*?)<\/title>/i)?.[1] || '';
  const pageYearMatch = pageTitleTag.match(/\((\d{4})\)/);
  if (pageYearMatch && targetYear && Math.abs(Number(pageYearMatch[1]) - Number(targetYear)) > 1) {
    return null;
  }

  const relMatch =
    tHtml.match(/href="(\/release\/rl\d+\/weekend[^"]*)"/i)?.[1] ||
    tHtml.match(/href="(\/release\/rl\d+)"/i)?.[1];
  if (!relMatch) return null;

  const weekendPath = relMatch.includes('/weekend')
    ? relMatch
    : `${relMatch}/weekend`;
  const wkRes = await fetchTextWithTimeout(
    `https://www.boxofficemojo.com${weekendPath}`,
    4500
  );
  if (!wkRes) return null;

  const trs = [...wkRes.text.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)];
  const parsedRows: Array<{
    weekendNum: number;
    theaters: number;
    change: number;
    grossRaw: string;
  }> = [];

  for (const tr of trs) {
    const cells = [...tr[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) =>
      decodeHtmlEntities(c[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim())
    );
    if (cells.length < 9) continue;
    const wkNum = Number(cells[8].replace(/,/g, ''));
    const theaters = Number(cells[4].replace(/,/g, ''));
    if (!Number.isInteger(wkNum) || wkNum <= 0) continue;
    if (!Number.isFinite(theaters) || theaters <= 0) continue;

    const changeStr = cells[5].replace(/,/g, '').trim();
    const change = /^-?\+?\d+$/.test(changeStr) ? Number(changeStr) : 0;

    parsedRows.push({
      weekendNum: wkNum,
      theaters,
      change,
      grossRaw: cells[7],
    });
  }

  if (parsedRows.length === 0) return null;

  // Deduplicate holiday sub-rows sharing the same weekend number by preferring the entry with non-zero change / last entry
  const byWeekend = new Map<number, (typeof parsedRows)[number]>();
  for (const row of parsedRows) {
    const existing = byWeekend.get(row.weekendNum);
    if (!existing || row.change !== 0) {
      byWeekend.set(row.weekendNum, row);
    }
  }

  const ordered = Array.from(byWeekend.values()).sort(
    (a, b) => a.weekendNum - b.weekendNum
  );
  const latest = ordered[ordered.length - 1];
  const peakTheaters = Math.max(...ordered.map((r) => r.theaters));
  const retentionPct =
    peakTheaters > 0 ? Math.round((latest.theaters / peakTheaters) * 100) : 100;
  const droppedPct = Math.max(0, 100 - retentionPct);

  const droppedFromMostTheaters =
    peakTheaters >= 500 &&
    latest.weekendNum >= 2 &&
    (latest.theaters <= 400 ||
      retentionPct <= 25 ||
      (latest.weekendNum <= 4 && (latest.theaters <= 650 || retentionPct <= 38)));

  const losingScreens =
    peakTheaters >= 500 &&
    latest.weekendNum >= 2 &&
    (retentionPct <= 65 || latest.change <= -650);

  return {
    url: `https://www.boxofficemojo.com${weekendPath.split('?')[0]}`,
    peakTheaters,
    latestTheaters: latest.theaters,
    latestWeekChange: latest.change,
    latestWeekendNum: latest.weekendNum,
    retentionPct,
    droppedPct,
    droppedFromMostTheaters,
    losingScreens,
    grossInfo: parseGrossInfo(latest.grossRaw),
  };
}

function nextUpcomingTuesdayIso(fromIso: string): string {
  const utc = parseIsoUtc(fromIso);
  const daysToNextTue = (2 - utc.getUTCDay() + 7) % 7;
  return addDaysIso(fromIso, daysToNextTue);
}

function computePredictedWindow(params: {
  studioKey: string;
  boxOfficeTier: 'blockbuster' | 'moderate' | 'indie';
  theatricalDate: string | null;
  confirmedDigitalDate: string | null;
  webEstimatedDate: string | null;
  webEstimateIsVague?: boolean;
  droppedFromMostTheaters?: boolean;
  holdBackSignal?: boolean;
  currentDateIso: string;
}): {
  predictedDigitalDate: string | null;
  minDays: number;
  maxDays: number;
  acceleratedByTheaterDrop: boolean;
} {
  const bounds = STUDIO_BOUNDS[params.studioKey] ?? STUDIO_BOUNDS.other;
  let minDays = bounds.standardMin;
  let maxDays = bounds.standardMax;

  if (params.boxOfficeTier === 'blockbuster') {
    minDays = bounds.blockbusterMin;
    maxDays = bounds.blockbusterMax;
  } else if (params.boxOfficeTier === 'indie') {
    minDays = Math.max(
      14,
      bounds.standardMin - Math.max(3, Math.round(bounds.standardMin * 0.18))
    );
    maxDays = Math.max(
      minDays + 6,
      bounds.standardMax - Math.max(4, Math.round(bounds.standardMax * 0.18))
    );
  }

  if (params.confirmedDigitalDate) {
    return {
      predictedDigitalDate: params.confirmedDigitalDate,
      minDays,
      maxDays,
      acceleratedByTheaterDrop: false,
    };
  }

  const nextTueIso = nextUpcomingTuesdayIso(params.currentDateIso);

  if (params.droppedFromMostTheaters && params.theatricalDate && !params.holdBackSignal) {
    const accelDays = minDays + Math.max(0, Math.round((maxDays - minDays) * 0.2));
    let accelTue = snapToNearestTuesdayIso(addDaysIso(params.theatricalDate, accelDays));
    if (accelTue < params.currentDateIso) {
      accelTue = nextTueIso;
    }

    if (!params.webEstimatedDate) {
      return {
        predictedDigitalDate: accelTue,
        minDays,
        maxDays,
        acceleratedByTheaterDrop: true,
      };
    }

    const daysAway = diffDaysIso(params.webEstimatedDate, params.currentDateIso);
    if (
      (daysAway > 14 || (params.webEstimateIsVague && daysAway > 6)) &&
      accelTue < params.webEstimatedDate
    ) {
      return {
        predictedDigitalDate: accelTue,
        minDays,
        maxDays,
        acceleratedByTheaterDrop: true,
      };
    }
  }

  if (params.webEstimatedDate) {
    return {
      predictedDigitalDate: params.webEstimatedDate,
      minDays,
      maxDays,
      acceleratedByTheaterDrop: false,
    };
  }

  if (!params.theatricalDate) {
    return {
      predictedDigitalDate: null,
      minDays,
      maxDays,
      acceleratedByTheaterDrop: false,
    };
  }

  const windowEndIso = addDaysIso(params.theatricalDate, maxDays);
  const midpointIso = addDaysIso(
    params.theatricalDate,
    Math.round((minDays + maxDays) / 2)
  );
  let predicted = snapToNearestTuesdayIso(midpointIso);

  if (predicted < params.currentDateIso && params.currentDateIso <= windowEndIso) {
    if (diffDaysIso(nextTueIso, windowEndIso) <= 2) {
      predicted = nextTueIso;
    }
  }

  return {
    predictedDigitalDate: predicted,
    minDays,
    maxDays,
    acceleratedByTheaterDrop: false,
  };
}

export async function lookupMovieDates(
  query: string,
  currentDate?: string
): Promise<LookupMoviePayload> {
  const cleanQuery = query.trim();
  const currentDateIso =
    currentDate && /^\d{4}-\d{2}-\d{2}$/.test(currentDate)
      ? currentDate
      : new Date().toISOString().slice(0, 10);

  // Run authoritative VOD tracker sites + Wikipedia search concurrently
  const wikiSearchPromise = (async (): Promise<string[]> => {
    const candidates: string[] = [];
    const searchTerms = [cleanQuery, `${cleanQuery} film`];
    for (const term of searchTerms) {
      const url =
        'https://en.wikipedia.org/w/api.php?action=query&list=search&srlimit=8&format=json&srsearch=' +
        encodeURIComponent(term);
      const searchRes = await fetchJsonWithTimeout<WikiSearchResult>(url);
      const hits = searchRes?.query?.search ?? [];
      for (const h of hits) {
        const snippet = (h.snippet || '').toLowerCase();
        // Skip Wikipedia disambiguation pages
        if (snippet.includes('may refer to')) continue;
        const baseWikiTitle = h.title.replace(/\s*\((?:\d{4}\s+)?film\)$/i, '').trim();
        if (!titlesMatchRoughly(baseWikiTitle, cleanQuery)) continue;
        if (
          /\(\d{4}\s+film\)|\(film\)/i.test(h.title) ||
          /\bfilm\b|directed by|box office|theatrical|animated/i.test(snippet)
        ) {
          if (!candidates.includes(h.title)) candidates.push(h.title);
        }
      }
      if (candidates.length >= 2) break;
    }
    return candidates.slice(0, 3);
  })();

  const [dvdRes, wtsRes, wikiCandidateTitles] = await Promise.all([
    fetchDvdReleaseDates(cleanQuery, currentDateIso),
    fetchWhenToStreamSignals(cleanQuery, currentDateIso),
    wikiSearchPromise,
  ]);

  let resolvedTitle = dvdRes?.title || cleanQuery;
  const knownYear = dvdRes?.theatricalDate?.slice(0, 4) || wtsRes.theatricalDate?.slice(0, 4);
  if (knownYear) {
    const yearFilmTitle = `${resolvedTitle} (${knownYear} film)`;
    if (!wikiCandidateTitles.includes(yearFilmTitle)) {
      wikiCandidateTitles.unshift(yearFilmTitle);
    }
  }

  let wikibaseItem: string | null = null;
  let studioKey = 'other';
  let studioLabel = 'Studio Release';
  let genre = dvdRes?.genre || 'Feature Film';
  let theatricalDate: string | null = dvdRes?.theatricalDate || wtsRes.theatricalDate || null;
  let wikiTheatricalDate: string | null = null;
  let earliestLocationLabel: string | null = null;
  let confirmedDigitalDate: string | null = null;
  let webEstimatedDate: string | null = null;
  let bestGross: GrossParsed | null = dvdRes?.grossInfo ?? null;
  let expectedStreamingService = wtsRes.streamingService || 'PVOD Stores';
  let homeMediaSummary: string | null = null;
  let bestWikiTitle: string | null = null;

  const sources: GroundingSource[] = [];
  if (dvdRes?.url) {
    sources.push({
      title: `DVDReleaseDates: ${dvdRes.title || cleanQuery}`,
      uri: dvdRes.url,
    });
  }
  for (const ws of wtsRes.sources) {
    sources.push(ws);
  }

  // Batch-fetch candidate Wikipedia pages (single request) and choose the true Infobox film page matching the release year
  if (wikiCandidateTitles.length > 0) {
    const pageUrl =
      'https://en.wikipedia.org/w/api.php?action=query&prop=revisions|pageprops&rvprop=content&rvslots=main&format=json&titles=' +
      encodeURIComponent(wikiCandidateTitles.slice(0, 4).join('|'));
    const pageRes = await fetchJsonWithTimeout<WikiPageResponse>(pageUrl);
    const pages = pageRes?.query?.pages ? Object.values(pageRes.query.pages) : [];

    let chosenPage: (typeof pages)[number] | null = null;
    let bestScore = -1;

    for (const p of pages) {
      const wt = p.revisions?.[0]?.slots?.main?.['*'] || '';
      if (!wt || !/\{\{Infobox film/i.test(wt)) continue;
      const cleanedCandidateTitle = (p.title || '')
        .replace(/\s*\((?:\d{4}\s+)?film\)$/i, '')
        .trim();
      if (
        !titlesMatchRoughly(cleanedCandidateTitle, cleanQuery) &&
        !titlesMatchRoughly(cleanedCandidateTitle, resolvedTitle)
      ) {
        continue;
      }
      let score = 1;
      if (cleanedCandidateTitle.toLowerCase() === cleanQuery.toLowerCase()) score += 4;
      if (knownYear && p.title?.includes(knownYear)) score += 5;
      const relRaw = extractInfoboxField(wt, 'released');
      if (relRaw && knownYear && relRaw.includes(knownYear)) score += 4;
      if (extractInfoboxField(wt, 'distributor')) score += 2;
      if (score > bestScore) {
        bestScore = score;
        chosenPage = p;
      }
    }

    const pageObj = chosenPage;
    const wikitext = pageObj?.revisions?.[0]?.slots?.main?.['*'] || '';
    wikibaseItem = pageObj?.pageprops?.wikibase_item ?? null;

    if (pageObj?.title) {
      bestWikiTitle = pageObj.title;
      const cleanedWikiTitle = pageObj.title.replace(/\s*\((?:\d{4}\s+)?film\)$/i, '').trim();
      if (!dvdRes?.title) resolvedTitle = cleanedWikiTitle;
      sources.push({
        title: `Wikipedia: ${pageObj.title}`,
        uri: `https://en.wikipedia.org/wiki/${encodeURIComponent(pageObj.title.replace(/ /g, '_'))}`,
      });
    }

    if (wikitext) {
      const rawDistributor = extractInfoboxField(wikitext, 'distributor');
      const rawStudio = extractInfoboxField(wikitext, 'studio');
      if (rawDistributor) {
        const mapped = mapDistributorToStudio(rawDistributor);
        studioKey = mapped.studioKey;
        studioLabel = mapped.studioLabel;
      }
      if (studioKey === 'other' && rawStudio) {
        const mappedStudio = mapDistributorToStudio(rawStudio);
        if (mappedStudio.studioKey !== 'other') {
          studioKey = mappedStudio.studioKey;
          studioLabel = mappedStudio.studioLabel;
        } else if (studioLabel === 'Studio Release') {
          studioLabel = mappedStudio.studioLabel;
        }
      }

      const rawReleased = extractInfoboxField(wikitext, 'released');
      if (rawReleased) {
        const globalParsed = parseFilmDateTemplateGlobal(rawReleased);
        wikiTheatricalDate = globalParsed.earliestGlobal;
        earliestLocationLabel = globalParsed.earliestLocation;
        if (globalParsed.streamingDate && !confirmedDigitalDate) {
          confirmedDigitalDate = globalParsed.streamingDate;
        }
        if (!theatricalDate) {
          theatricalDate = wikiTheatricalDate;
        } else if (
          wikiTheatricalDate &&
          earliestLocationLabel &&
          !PREMIERE_OR_FESTIVAL_KEYWORDS.test(earliestLocationLabel) &&
          diffDaysIso(theatricalDate, wikiTheatricalDate) > 0 &&
          diffDaysIso(theatricalDate, wikiTheatricalDate) <= 10
        ) {
          // Use earliest global commercial country release if within 10 days of US date
          theatricalDate = wikiTheatricalDate;
        }
      }

      const rawGross = extractInfoboxField(wikitext, 'gross');
      if (rawGross) {
        const wikiGross = parseGrossInfo(rawGross);
        if (wikiGross && (!bestGross || wikiGross.millions > bestGross.millions)) {
          bestGross = wikiGross;
        }
      }

      if (genre === 'Feature Film') {
        const rawGenre = extractInfoboxField(wikitext, 'genre');
        if (rawGenre) {
          const cleanedGenre = stripWikiMarkup(rawGenre).split(/[,\n;]/)[0]?.trim();
          if (cleanedGenre) genre = cleanedGenre.slice(0, 40);
        }
      }

      const defaultSvod = STUDIO_SVOD_DEFAULTS[studioKey] ?? 'PVOD Stores';
      const digitalInfo = extractDigitalAndStreamingFromWikitext(
        wikitext,
        defaultSvod,
        theatricalDate
      );
      if (digitalInfo.confirmedDigitalDate) {
        confirmedDigitalDate = digitalInfo.confirmedDigitalDate;
      }
      if (expectedStreamingService === 'PVOD Stores') {
        expectedStreamingService = digitalInfo.streamingService;
      }
      homeMediaSummary = digitalInfo.homeMediaSummary;
    }
  }

  // Run Wikidata + Apple TV Global Storefronts + Box Office Mojo Theater Tracking concurrently
  const targetYearForBom = theatricalDate?.slice(0, 4) || knownYear || null;
  const [wikidataRes, itunesRes, bomRes] = await Promise.all([
    wikibaseItem ? fetchWikidataReleaseSignals(wikibaseItem) : Promise.resolve(null),
    fetchGlobalItunesSignals(resolvedTitle),
    fetchBoxOfficeMojoSignals(resolvedTitle, targetYearForBom, currentDateIso),
  ]);

  if (wikidataRes) {
    if (
      wikidataRes.grossInfo &&
      (!bestGross || wikidataRes.grossInfo.millions > bestGross.millions)
    ) {
      bestGross = wikidataRes.grossInfo;
    }
    if (wikidataRes.distributor) {
      if (studioKey === 'other' && wikidataRes.distributor.studioKey !== 'other') {
        studioKey = wikidataRes.distributor.studioKey;
        studioLabel = wikidataRes.distributor.studioLabel;
      } else if (studioLabel === 'Studio Release') {
        studioLabel = wikidataRes.distributor.studioLabel;
      }
    }
    if (wikidataRes.earliestCommercialIso && !theatricalDate) {
      theatricalDate = wikidataRes.earliestCommercialIso;
      earliestLocationLabel = 'earliest global territory';
    }
  }

  if (bomRes?.grossInfo && (!bestGross || bomRes.grossInfo.millions > bestGross.millions)) {
    bestGross = bomRes.grossInfo;
  }
  if (bomRes?.url) {
    sources.push({
      title: `Box Office Mojo: ${resolvedTitle}`,
      uri: bomRes.url,
    });
  }

  // Final fallback: infer distributor from WhenToStream tracking text or Apple TV artistName if still generic
  if (studioKey === 'other') {
    const inferred =
      (wtsRes.trackingNote ? inferDistributorFromText(wtsRes.trackingNote) : null) ||
      (homeMediaSummary ? inferDistributorFromText(homeMediaSummary) : null);
    if (inferred) {
      studioKey = inferred.studioKey;
      studioLabel = inferred.studioLabel;
    }
  }

  // Ensure expectedStreamingService defaults to the resolved studio's SVOD home if still PVOD Stores
  if (expectedStreamingService === 'PVOD Stores' && studioKey !== 'other') {
    expectedStreamingService = STUDIO_SVOD_DEFAULTS[studioKey] ?? 'PVOD Stores';
  }

  if (itunesRes.genre && genre === 'Feature Film') genre = itunesRes.genre;
  if (itunesRes.source) sources.push(itunesRes.source);

  // Merge Digital dates using strict source-reliability hierarchy:
  // 1. DVDReleaseDates confirmed/past release OR Wikipedia Home media OR WhenToStream confirmed
  if (dvdRes?.digitalDate && dvdRes.digitalIsPastOrConfirmed && !confirmedDigitalDate) {
    confirmedDigitalDate = dvdRes.digitalDate;
  }

  if (!confirmedDigitalDate && wtsRes.confirmedDigitalDate) {
    confirmedDigitalDate = wtsRes.confirmedDigitalDate;
  }

  let webEstimateIsVague = false;
  if (dvdRes?.digitalDate && !dvdRes.digitalIsPastOrConfirmed && !confirmedDigitalDate) {
    webEstimatedDate = dvdRes.digitalDate;
  }

  if (
    !confirmedDigitalDate &&
    itunesRes.earliestDigitalDate &&
    (!theatricalDate || diffDaysIso(itunesRes.earliestDigitalDate, theatricalDate) >= 10)
  ) {
    confirmedDigitalDate = itunesRes.earliestDigitalDate;
  }

  if (!confirmedDigitalDate && !webEstimatedDate && wtsRes.estimatedDigitalDate) {
    webEstimatedDate = wtsRes.estimatedDigitalDate;
    webEstimateIsVague = true;
  }

  if (!dvdRes && wtsRes.sources.length === 0 && !bestWikiTitle && !itunesRes.source && !bomRes) {
    const err = new Error(
      `No release listing found for "${cleanQuery}". You can still enter its theatrical date and studio manually below.`
    ) as Error & { statusCode?: number };
    err.statusCode = 404;
    throw err;
  }

  // Assess live theatrical performance & theater drop signals
  let boxOfficeTier: 'blockbuster' | 'moderate' | 'indie' = bestGross?.tier ?? 'moderate';
  const trackText = `${wtsRes.trackingNote ?? ''} ${homeMediaSummary ?? ''}`.toLowerCase();
  const daysInTheaters = theatricalDate ? diffDaysIso(currentDateIso, theatricalDate) : 0;

  const textSaysDropped =
    /\b(mostly out of theaters|disappeared from theaters|losing (?:most|a lot of) theaters|dropped from (?:most )?theaters|exiting theaters|pulled from most theaters|faded quickly|bombed|underperformed)\b/i.test(
      trackText
    );
  const droppedFromMostTheaters = Boolean(bomRes?.droppedFromMostTheaters || textSaysDropped);
  const holdBackSignal = /\b(pushing back|no sign of a pre-order|pushed a bit)\b/i.test(trackText);

  const isSpecialtyOrMidTierDistributor = ['other', 'a24_neon', 'lionsgate', 'apple_amazon'].includes(
    studioKey
  );
  if (
    !droppedFromMostTheaters &&
    isSpecialtyOrMidTierDistributor &&
    bestGross &&
    bestGross.millions >= 70
  ) {
    boxOfficeTier = 'blockbuster';
  }

  if (droppedFromMostTheaters) {
    const bigHitStillWide = Boolean(
      bestGross && bestGross.millions >= 100 && (bomRes?.latestTheaters ?? 0) > 1000
    );
    const finishedLongHitRun = Boolean(
      bestGross &&
        bestGross.millions >= 80 &&
        (daysInTheaters > 50 || (bomRes?.latestWeekendNum ?? 0) >= 6)
    );
    if (!bigHitStillWide && !finishedLongHitRun) {
      boxOfficeTier = 'indie';
    }
  } else if (
    /\b(impressive staying power|holding strong|strong legs|blockbuster|crossed \$100m)\b/i.test(
      trackText
    ) &&
    (!bestGross || bestGross.millions >= 70)
  ) {
    boxOfficeTier = 'blockbuster';
  }

  const tierDescription =
    boxOfficeTier === 'blockbuster'
      ? 'Hit hold'
      : boxOfficeTier === 'indie'
        ? 'Early PVOD pace'
        : 'Steady run';

  let theaterDetail = '';
  if (bomRes) {
    if (bomRes.latestTheaters <= 500 && bomRes.peakTheaters >= 500) {
      theaterDetail = `Out of most theaters (${bomRes.latestTheaters.toLocaleString()} left)`;
    } else if (bomRes.droppedFromMostTheaters) {
      theaterDetail = `Dropped ${bomRes.droppedPct}% of theaters (${bomRes.latestTheaters.toLocaleString()} left)`;
    } else if (bomRes.losingScreens) {
      const chg = bomRes.latestWeekChange < 0 ? `, ${bomRes.latestWeekChange.toLocaleString()}` : '';
      theaterDetail = `Losing screens (${bomRes.latestTheaters.toLocaleString()} left${chg})`;
    } else {
      theaterDetail = `${bomRes.latestTheaters.toLocaleString()} theaters`;
    }
  }

  let performanceSummary: string;
  if (bestGross && theaterDetail) {
    performanceSummary = `${bestGross.formatted} gross · ${theaterDetail}`;
  } else if (bestGross) {
    performanceSummary = `${bestGross.formatted} theatrical gross · ${tierDescription}`;
  } else if (theaterDetail) {
    performanceSummary = `${theaterDetail} · ${tierDescription}`;
  } else if (textSaysDropped) {
    performanceSummary = 'Dropped from most theaters · Closer VOD likely';
  } else if (/\bexpanding slowly\b|\bexpanding\b/i.test(trackText)) {
    performanceSummary = 'Expanding in theaters · Holding pace';
  } else if (theatricalDate && daysInTheaters < 0) {
    performanceSummary = 'Upcoming theatrical release';
  } else if (theatricalDate && daysInTheaters <= 7) {
    performanceSummary = 'Opening week · Tracking debut gross';
  } else {
    performanceSummary = tierDescription;
  }

  const initialWebEstimateBeforeDrop = webEstimatedDate;

  const prediction = computePredictedWindow({
    studioKey,
    boxOfficeTier,
    theatricalDate,
    confirmedDigitalDate,
    webEstimatedDate,
    webEstimateIsVague,
    droppedFromMostTheaters,
    holdBackSignal,
    currentDateIso,
  });

  // Always compute what the model would have predicted before seeing any confirmed date or theater-drop shift
  const preConfirmPrediction = computePredictedWindow({
    studioKey,
    boxOfficeTier,
    theatricalDate,
    confirmedDigitalDate: null,
    webEstimatedDate: !confirmedDigitalDate ? initialWebEstimateBeforeDrop : null,
    webEstimateIsVague,
    droppedFromMostTheaters: confirmedDigitalDate ? false : droppedFromMostTheaters,
    holdBackSignal,
    currentDateIso: theatricalDate || currentDateIso,
  });

  const originalPredictedDate = confirmedDigitalDate
    ? preConfirmPrediction.predictedDigitalDate
    : initialWebEstimateBeforeDrop ||
      preConfirmPrediction.predictedDigitalDate ||
      prediction.predictedDigitalDate;

  // Mirror theater-drop accelerated Tuesday date into webEstimatedDate so UI displays the closer target
  if (
    !confirmedDigitalDate &&
    prediction.acceleratedByTheaterDrop &&
    prediction.predictedDigitalDate
  ) {
    webEstimatedDate = prediction.predictedDigitalDate;
  }

  // Craft transparent explanation citing the authoritative sites checked & theater drop cues
  let note = '';
  const theaterDropCue =
    !confirmedDigitalDate && bomRes?.droppedFromMostTheaters
      ? ` Dropped ${bomRes.droppedPct}% from peak theaters (${bomRes.latestTheaters.toLocaleString()} left) — digital release likely closer.`
      : !confirmedDigitalDate && textSaysDropped
        ? ' Mostly out of theaters — digital drop likely closer.'
        : '';

  if (confirmedDigitalDate) {
    if (homeMediaSummary) {
      note = homeMediaSummary;
    } else if (dvdRes?.digitalDate === confirmedDigitalDate) {
      note = `Confirmed Digital HD date (${formatReadableIso(confirmedDigitalDate)}) verified via DVDReleaseDates${theatricalDate ? ` (theaters ${formatReadableIso(theatricalDate)})` : ''}.`;
    } else if (wtsRes.confirmedDigitalDate === confirmedDigitalDate) {
      note = `Confirmed digital release (${formatReadableIso(confirmedDigitalDate)}) reported by WhenToStream.`;
    } else if (itunesRes.earliestDigitalDate === confirmedDigitalDate && itunesRes.storefront) {
      note = `Confirmed digital release (${formatReadableIso(confirmedDigitalDate)}) live on Apple TV (${itunesRes.storefront}).`;
    } else {
      note = `Confirmed global digital date: ${formatReadableIso(confirmedDigitalDate)}.`;
    }
  } else if (webEstimatedDate) {
    const trackerName =
      prediction.acceleratedByTheaterDrop
        ? 'Box Office Mojo & studio window'
        : dvdRes?.digitalDate === webEstimatedDate
          ? 'DVDReleaseDates'
          : 'WhenToStream';
    const extraDetail = theaterDropCue || (wtsRes.trackingNote ? ` ${wtsRes.trackingNote}` : '');
    note = `Best predicted digital date: ${formatReadableIso(webEstimatedDate)} via ${trackerName}${!prediction.acceleratedByTheaterDrop && wtsRes.estimatePhrase ? ` (${wtsRes.estimatePhrase})` : ''}.${extraDetail}`.slice(
      0,
      300
    );
  } else if (prediction.predictedDigitalDate) {
    const territoryNote =
      theatricalDate && earliestLocationLabel && earliestLocationLabel !== 'United States'
        ? ` from ${formatReadableIso(theatricalDate)} (${earliestLocationLabel})`
        : theatricalDate
          ? ` from theaters ${formatReadableIso(theatricalDate)}`
          : '';
    const extraDetail = theaterDropCue || (wtsRes.trackingNote ? ` ${wtsRes.trackingNote}` : '');
    note = `Best predicted digital date: ${formatReadableIso(prediction.predictedDigitalDate)} (${prediction.minDays}–${prediction.maxDays}d ${studioLabel} window${territoryNote}).${extraDetail}`.slice(
      0,
      300
    );
  } else {
    note = `Estimated from ${studioLabel} release window patterns (${prediction.minDays}–${prediction.maxDays} days).`;
  }

  const uniqueSources: GroundingSource[] = [];
  const seenUris = new Set<string>();
  for (const s of sources) {
    if (!seenUris.has(s.uri)) {
      seenUris.add(s.uri);
      uniqueSources.push(s);
    }
  }

  return {
    title: resolvedTitle,
    studioKey,
    studioLabel,
    genre,
    theatricalDate,
    confirmedDigitalDate,
    webEstimatedDate,
    originalPredictedDate,
    predictedDigitalDate: prediction.predictedDigitalDate,
    customWindowMinDays: null,
    customWindowMaxDays: null,
    boxOfficeTier,
    performanceSummary,
    expectedStreamingService,
    note,
    sources: uniqueSources.slice(0, 4),
  };
}
