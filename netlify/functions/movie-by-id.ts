import {
  deleteMovieFromNeon,
  isNeonConfigured,
  sanitizeMoviePayload,
  sanitizeWorkspaceKey,
  upsertMovieInNeon,
} from '../../lib/neon.ts';

function extractMovieId(req: Request): string {
  const url = new URL(req.url);
  const fromParam = url.searchParams.get('id');
  if (fromParam) {
    return decodeURIComponent(fromParam).trim().slice(0, 100);
  }

  const segments = url.pathname.split('/').filter(Boolean);
  const last = segments[segments.length - 1];
  if (last && last !== 'movie-by-id' && last !== 'movies') {
    return decodeURIComponent(last).trim().slice(0, 100);
  }
  return '';
}

export default async function handler(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const movieId = extractMovieId(req);
  const workspaceKey = sanitizeWorkspaceKey(url.searchParams.get('workspace'));

  if (!movieId) {
    return Response.json({ error: 'Missing movie id.' }, { status: 400 });
  }

  if (!isNeonConfigured()) {
    return Response.json({ configured: false, savedLocally: true }, { status: 200 });
  }

  try {
    if (req.method === 'PATCH' || req.method === 'PUT') {
      const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
      const bodyWorkspace = sanitizeWorkspaceKey(body?.workspace ?? workspaceKey);
      const rawMovie =
        body?.movie && typeof body.movie === 'object'
          ? (body.movie as Record<string, unknown>)
          : body;

      const movie = sanitizeMoviePayload({ ...rawMovie, id: movieId });
      if (!movie) {
        return Response.json(
          { error: 'Invalid movie update payload.' },
          { status: 400 }
        );
      }

      const saved = await upsertMovieInNeon(bodyWorkspace, movie);
      return Response.json({ configured: true, movie: saved }, { status: 200 });
    }

    if (req.method === 'DELETE') {
      await deleteMovieFromNeon(workspaceKey, movieId);
      return Response.json({ configured: true, deletedId: movieId }, { status: 200 });
    }

    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  } catch (err) {
    console.error('NeonDB movie-by-id function error:', err);
    return Response.json(
      { error: 'Could not update movie in NeonDB.' },
      { status: 500 }
    );
  }
}
