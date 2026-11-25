import {
  bulkSyncMoviesInNeon,
  isNeonConfigured,
  listMoviesFromNeon,
  sanitizeMoviePayload,
  sanitizeWorkspaceKey,
  StoredMovie,
  upsertMovieInNeon,
} from '../../lib/neon.ts';

export default async function handler(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const workspaceKey = sanitizeWorkspaceKey(url.searchParams.get('workspace'));

  if (!isNeonConfigured()) {
    if (req.method === 'GET') {
      return Response.json({ configured: false, movies: [] }, { status: 200 });
    }
    if (req.method === 'POST' || req.method === 'PUT') {
      return Response.json({ configured: false, savedLocally: true }, { status: 200 });
    }
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }

  try {
    if (req.method === 'GET') {
      const movies = await listMoviesFromNeon(workspaceKey);
      return Response.json({ configured: true, movies }, { status: 200 });
    }

    if (req.method === 'POST' || req.method === 'PUT') {
      const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
      const bodyWorkspace = sanitizeWorkspaceKey(body?.workspace ?? workspaceKey);

      if (Array.isArray(body?.movies)) {
        const sanitizedList = body.movies
          .map(sanitizeMoviePayload)
          .filter((item): item is StoredMovie => item !== null)
          .slice(0, 200);

        const synced = await bulkSyncMoviesInNeon(bodyWorkspace, sanitizedList);
        return Response.json({ configured: true, movies: synced }, { status: 200 });
      }

      const movie = sanitizeMoviePayload(body?.movie ?? body);
      if (!movie) {
        return Response.json({ error: 'Invalid movie payload.' }, { status: 400 });
      }

      const saved = await upsertMovieInNeon(bodyWorkspace, movie);
      return Response.json({ configured: true, movie: saved }, { status: 200 });
    }

    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  } catch (err) {
    console.error('NeonDB movies function error:', err);
    return Response.json(
      { error: 'Could not sync movies with NeonDB.' },
      { status: 500 }
    );
  }
}
