import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import { lookupMovieDates } from './lib/movieLookup.ts';
import {
  bulkSyncMoviesInNeon,
  deleteMovieFromNeon,
  isNeonConfigured,
  listMoviesFromNeon,
  sanitizeMoviePayload,
  sanitizeWorkspaceKey,
  StoredMovie,
  upsertMovieInNeon,
} from './lib/neon.ts';

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '1mb' }));

app.post('/api/lookup-movie', async (req: Request, res: Response) => {
  const { query, currentDate } = (req.body ?? {}) as {
    query?: string;
    currentDate?: string;
  };

  if (!query || typeof query !== 'string' || !query.trim()) {
    res.status(400).json({ error: 'Please enter a movie title to look up.' });
    return;
  }

  try {
    const payload = await lookupMovieDates(query, currentDate);
    res.json(payload);
  } catch (err) {
    const statusCode =
      err instanceof Error &&
      'statusCode' in err &&
      typeof (err as { statusCode?: number }).statusCode === 'number'
        ? (err as { statusCode: number }).statusCode
        : 500;
    const message =
      err instanceof Error ? err.message : 'Failed to look up movie release dates.';
    res.status(statusCode).json({ error: message });
  }
});

app.get('/api/movies', async (req: Request, res: Response) => {
  const workspaceKey = sanitizeWorkspaceKey(req.query.workspace);
  if (!isNeonConfigured()) {
    res.json({ configured: false, movies: [] });
    return;
  }

  try {
    const movies = await listMoviesFromNeon(workspaceKey);
    res.json({ configured: true, movies });
  } catch (err) {
    console.error('NeonDB GET /api/movies error:', err);
    res.status(500).json({ error: 'Could not load movies from NeonDB.' });
  }
});

app.post('/api/movies', async (req: Request, res: Response) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const workspaceKey = sanitizeWorkspaceKey(body.workspace ?? req.query.workspace);

  if (!isNeonConfigured()) {
    res.json({ configured: false, savedLocally: true });
    return;
  }

  try {
    if (Array.isArray(body.movies)) {
      const sanitizedList = body.movies
        .map(sanitizeMoviePayload)
        .filter((item): item is StoredMovie => item !== null)
        .slice(0, 200);

      const synced = await bulkSyncMoviesInNeon(workspaceKey, sanitizedList);
      res.json({ configured: true, movies: synced });
      return;
    }

    const movie = sanitizeMoviePayload(body.movie ?? body);
    if (!movie) {
      res.status(400).json({ error: 'Invalid movie payload.' });
      return;
    }

    const saved = await upsertMovieInNeon(workspaceKey, movie);
    res.json({ configured: true, movie: saved });
  } catch (err) {
    console.error('NeonDB POST /api/movies error:', err);
    res.status(500).json({ error: 'Could not save movie to NeonDB.' });
  }
});

app.patch('/api/movies/:id', async (req: Request, res: Response) => {
  const movieId = String(req.params.id ?? '').trim().slice(0, 100);
  const body = (req.body ?? {}) as Record<string, unknown>;
  const workspaceKey = sanitizeWorkspaceKey(body.workspace ?? req.query.workspace);

  if (!movieId) {
    res.status(400).json({ error: 'Missing movie id.' });
    return;
  }

  if (!isNeonConfigured()) {
    res.json({ configured: false, savedLocally: true });
    return;
  }

  try {
    const rawMovie =
      body.movie && typeof body.movie === 'object'
        ? (body.movie as Record<string, unknown>)
        : body;

    const movie = sanitizeMoviePayload({ ...rawMovie, id: movieId });
    if (!movie) {
      res.status(400).json({ error: 'Invalid movie update payload.' });
      return;
    }

    const saved = await upsertMovieInNeon(workspaceKey, movie);
    res.json({ configured: true, movie: saved });
  } catch (err) {
    console.error('NeonDB PATCH /api/movies/:id error:', err);
    res.status(500).json({ error: 'Could not update movie in NeonDB.' });
  }
});

app.delete('/api/movies/:id', async (req: Request, res: Response) => {
  const movieId = String(req.params.id ?? '').trim().slice(0, 100);
  const workspaceKey = sanitizeWorkspaceKey(req.query.workspace);

  if (!movieId) {
    res.status(400).json({ error: 'Missing movie id.' });
    return;
  }

  if (!isNeonConfigured()) {
    res.json({ configured: false, savedLocally: true });
    return;
  }

  try {
    await deleteMovieFromNeon(workspaceKey, movieId);
    res.json({ configured: true, deletedId: movieId });
  } catch (err) {
    console.error('NeonDB DELETE /api/movies/:id error:', err);
    res.status(500).json({ error: 'Could not delete movie from NeonDB.' });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
