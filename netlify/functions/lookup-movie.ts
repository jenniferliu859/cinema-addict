import { lookupMovieDates } from '../../lib/movieLookup.ts';

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }

  try {
    const body = (await req.json().catch(() => ({}))) as {
      query?: string;
      currentDate?: string;
    };

    const url = new URL(req.url);
    const query = body?.query ?? url.searchParams.get('query');
    const currentDate = body?.currentDate;

    if (!query || typeof query !== 'string' || !query.trim()) {
      return Response.json(
        { error: 'Please enter a movie title to look up.' },
        { status: 400 }
      );
    }

    const payload = await lookupMovieDates(query, currentDate);
    return Response.json(payload, { status: 200 });
  } catch (err) {
    const statusCode =
      err instanceof Error &&
      'statusCode' in err &&
      typeof (err as { statusCode?: number }).statusCode === 'number'
        ? (err as { statusCode: number }).statusCode
        : 500;
    const message =
      err instanceof Error ? err.message : 'Failed to look up movie release dates.';
    return Response.json({ error: message }, { status: statusCode });
  }
}
