import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Cloud, Film, RefreshCw, Search, SlidersHorizontal } from 'lucide-react';
import { AddEditMovieModal } from './components/AddEditMovieModal';
import { CloudSyncModal } from './components/CloudSyncModal';
import { MovieCard } from './components/MovieCard';
import { NextUpSpotlight } from './components/NextUpSpotlight';
import { StudioGuideView } from './components/StudioGuideView';
import { TimelineView } from './components/TimelineView';
import { AppView, TopBar } from './components/TopBar';
import { SEED_MOVIES } from './data/seedMovies';
import {
  calculateDigitalWindow,
  formatIsoDate,
  PERFORMANCE_TIER_META,
  STICKER_ORDER,
  STUDIO_PROFILES,
} from './data/studios';
import { BoxOfficeTier, MovieEntry, StudioKey } from './types/movie';

const STORAGE_KEY = 'matinee_ribbon_movies_v1';
const WORKSPACE_STORAGE_KEY = 'matinee_ribbon_workspace_v1';
const DELETED_IDS_STORAGE_KEY = 'matinee_ribbon_deleted_ids_v1';
const SEEDED_WORKSPACES_KEY = 'matinee_ribbon_seeded_workspaces_v1';

function readStoredStringSet(key: string): Set<string> {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.map(String)) : new Set();
  } catch {
    return new Set();
  }
}

function writeStoredStringSet(key: string, values: Set<string>): void {
  try {
    localStorage.setItem(key, JSON.stringify(Array.from(values)));
  } catch {
    // Ignore storage quota errors
  }
}

type WatchlistFilter = 'all' | 'out_now' | 'soon' | 'window_open' | 'in_theaters';
type SortMode = 'earliest' | 'title' | 'recent';

export default function App() {
  const deletedIdsRef = useRef<Set<string>>(readStoredStringSet(DELETED_IDS_STORAGE_KEY));

  const [workspaceKey, setWorkspaceKey] = useState<string>(() => {
    try {
      return localStorage.getItem(WORKSPACE_STORAGE_KEY) || 'default';
    } catch {
      return 'default';
    }
  });

  const [movies, setMovies] = useState<MovieEntry[]>(() => {
    const deleted = deletedIdsRef.current;
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const seedMap = new Map(SEED_MOVIES.map((s) => [s.id, s]));
          return (parsed as MovieEntry[])
            .filter((m) => m && typeof m.id === 'string' && !deleted.has(m.id))
            .map((m) => {
              const freshSeed = seedMap.get(m.id);
              const hasStaleSeedDate =
                freshSeed &&
                ((m.id === 'seed-practical-magic-2' && m.confirmedDigitalDate === '2026-11-03') ||
                  (m.id === 'seed-verity' && !m.confirmedDigitalDate) ||
                  (m.id === 'seed-narnia' && m.theatricalDate === '2026-11-26') ||
                  (m.id === 'seed-devil-wears-prada-2' && m.confirmedDigitalDate === '2026-07-07') ||
                  (m.id === 'seed-hunger-games-reaping' && !m.webEstimatedDate) ||
                  Boolean(freshSeed.performanceSummary && !m.performanceSummary));

              if (hasStaleSeedDate && freshSeed) {
                return {
                  ...freshSeed,
                  stickerId: m.stickerId || freshSeed.stickerId,
                  originalPredictedDate:
                    m.originalPredictedDate ?? freshSeed.originalPredictedDate ?? null,
                  personalTargetDate: m.personalTargetDate ?? null,
                  watched: m.watched,
                  rating: m.rating,
                };
              }

              return {
                ...m,
                performanceSummary: m.performanceSummary ?? null,
                webEstimatedDate: m.webEstimatedDate ?? null,
                originalPredictedDate:
                  m.originalPredictedDate ?? freshSeed?.originalPredictedDate ?? null,
                personalTargetDate: m.personalTargetDate ?? null,
                lastCheckedAt: m.lastCheckedAt ?? null,
              };
            });
        }
      }
    } catch {
      // Fallback to seed list on corrupt JSON
    }
    return SEED_MOVIES.filter((m) => !deleted.has(m.id));
  });

  const [cloudConfigured, setCloudConfigured] = useState(false);
  const [cloudLoaded, setCloudLoaded] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  const [refreshingIds, setRefreshingIds] = useState<Set<string>>(() => new Set());
  const [refreshNotices, setRefreshNotices] = useState<Record<string, string>>({});
  const [isCheckingAll, setIsCheckingAll] = useState(false);
  const [checkAllStatus, setCheckAllStatus] = useState<string | null>(null);
  const autoCheckedDoneRef = useRef(false);
  const checkingAllRef = useRef(false);

  const [activeView, setActiveView] = useState<AppView>('watchlist');
  const [filter, setFilter] = useState<WatchlistFilter>('all');
  const [sortMode, setSortMode] = useState<SortMode>('earliest');
  const [searchQuery, setSearchQuery] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [cloudModalOpen, setCloudModalOpen] = useState(false);
  const [editingMovie, setEditingMovie] = useState<MovieEntry | null>(null);
  const [presetValues, setPresetValues] = useState<Partial<MovieEntry> | null>(null);

  const referenceDate = useMemo(() => new Date(), []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(movies));
    } catch {
      // Ignore storage quota errors
    }
  }, [movies]);

  useEffect(() => {
    try {
      localStorage.setItem(WORKSPACE_STORAGE_KEY, workspaceKey);
    } catch {
      // Ignore storage quota errors
    }
  }, [workspaceKey]);

  const persistMovieToCloud = useCallback(
    async (movie: MovieEntry) => {
      try {
        const res = await fetch('/api/movies', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ workspace: workspaceKey, movie }),
        });
        if (res.ok) {
          const data = await res.json();
          setCloudConfigured(Boolean(data.configured));
        }
      } catch {
        // Local state already saved in localStorage
      }
    },
    [workspaceKey]
  );

  const deleteMovieFromCloud = useCallback(
    async (id: string) => {
      try {
        const res = await fetch(
          `/api/movies/${encodeURIComponent(id)}?workspace=${encodeURIComponent(workspaceKey)}`,
          { method: 'DELETE' }
        );
        if (res.ok) {
          const data = await res.json();
          setCloudConfigured(Boolean(data.configured));
        }
      } catch {
        // Local state already updated
      }
    },
    [workspaceKey]
  );

  const loadFromCloud = useCallback(
    async (targetWorkspace: string, seedIfEmpty: MovieEntry[]) => {
      setIsSyncing(true);
      setSyncError(null);
      try {
        const res = await fetch(
          `/api/movies?workspace=${encodeURIComponent(targetWorkspace)}`
        );
        const data = await res.json();
        if (!res.ok) {
          setSyncError(data.error || 'Could not reach NeonDB.');
          return;
        }
        setCloudConfigured(Boolean(data.configured));

        if (data.configured) {
          const seededWorkspaces = readStoredStringSet(SEEDED_WORKSPACES_KEY);
          const rawCloudMovies = Array.isArray(data.movies)
            ? (data.movies as MovieEntry[])
            : [];
          const cloudMovies = rawCloudMovies.filter(
            (m) => !deletedIdsRef.current.has(m.id)
          );

          // Clean up any remotely lingering rows that were already deleted locally
          const deletedOnClientButInCloud = rawCloudMovies.filter((m) =>
            deletedIdsRef.current.has(m.id)
          );
          for (const stale of deletedOnClientButInCloud) {
            void fetch(
              `/api/movies/${encodeURIComponent(stale.id)}?workspace=${encodeURIComponent(targetWorkspace)}`,
              { method: 'DELETE' }
            ).catch(() => undefined);
          }

          if (cloudMovies.length > 0) {
            seededWorkspaces.add(targetWorkspace);
            writeStoredStringSet(SEEDED_WORKSPACES_KEY, seededWorkspaces);
            setMovies(cloudMovies);
          } else if (rawCloudMovies.length > 0) {
            // All rows returned by cloud were locally deleted
            seededWorkspaces.add(targetWorkspace);
            writeStoredStringSet(SEEDED_WORKSPACES_KEY, seededWorkspaces);
            setMovies([]);
          } else if (!seededWorkspaces.has(targetWorkspace) && seedIfEmpty.length > 0) {
            const toSeed = seedIfEmpty.filter((m) => !deletedIdsRef.current.has(m.id));
            seededWorkspaces.add(targetWorkspace);
            writeStoredStringSet(SEEDED_WORKSPACES_KEY, seededWorkspaces);
            if (toSeed.length > 0) {
              const pushRes = await fetch('/api/movies', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  workspace: targetWorkspace,
                  movies: toSeed,
                }),
              });
              const pushData = await pushRes.json();
              if (pushRes.ok && Array.isArray(pushData.movies)) {
                setMovies(
                  (pushData.movies as MovieEntry[]).filter(
                    (m) => !deletedIdsRef.current.has(m.id)
                  )
                );
              }
            }
          }
        }
      } catch {
        setSyncError('Offline or unreachable; keeping local changes.');
      } finally {
        setIsSyncing(false);
        setCloudLoaded(true);
      }
    },
    []
  );

  useEffect(() => {
    void loadFromCloud(workspaceKey, movies);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceKey]);

  const refreshSingleMovie = useCallback(
    async (
      movie: MovieEntry,
      silentOnMissingKey = false
    ): Promise<'confirmed' | 'updated' | 'unavailable' | 'error'> => {
      if (deletedIdsRef.current.has(movie.id)) {
        return 'updated';
      }
      setRefreshingIds((prev) => new Set(prev).add(movie.id));
      try {
        const todayIso = referenceDate.toISOString().slice(0, 10);
        const res = await fetch('/api/lookup-movie', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: movie.title, currentDate: todayIso }),
        });

        const data = await res.json();
        if (!res.ok) {
          if (res.status === 503 && silentOnMissingKey) {
            return 'unavailable';
          }
          if (!deletedIdsRef.current.has(movie.id)) {
            setRefreshNotices((prev) => ({
              ...prev,
              [movie.id]: data.error || 'Could not check web right now.',
            }));
          }
          return res.status === 503 ? 'unavailable' : 'error';
        }

        if (deletedIdsRef.current.has(movie.id)) {
          return 'updated';
        }

        const nowIso = new Date().toISOString();
        const foundNewConfirmation = Boolean(
          data.confirmedDigitalDate && data.confirmedDigitalDate !== movie.confirmedDigitalDate
        );

        const nextStudioKey =
          data.studioKey && STUDIO_PROFILES[data.studioKey as StudioKey]
            ? (data.studioKey as StudioKey)
            : movie.studioKey;
        const studioChanged = nextStudioKey !== movie.studioKey;
        const theatricalChanged = Boolean(
          data.theatricalDate && data.theatricalDate !== movie.theatricalDate
        );
        const nextTier: BoxOfficeTier = data.boxOfficeTier || movie.boxOfficeTier;
        const tierChanged = nextTier !== movie.boxOfficeTier;
        const alreadyHadSameConfirmation = Boolean(
          movie.confirmedDigitalDate &&
            data.confirmedDigitalDate &&
            movie.confirmedDigitalDate === data.confirmedDigitalDate
        );

        const priorSnapshot = !movie.originalPredictedDate
          ? !movie.confirmedDigitalDate
            ? movie.webEstimatedDate || data.originalPredictedDate || null
            : data.originalPredictedDate || null
          : null;

        const shouldRefreshOriginalPrediction = Boolean(
          data.originalPredictedDate &&
            (theatricalChanged || (alreadyHadSameConfirmation && tierChanged))
        );

        const updatedMovie: MovieEntry = {
          ...movie,
          studioKey: nextStudioKey,
          studioLabel: data.studioLabel || movie.studioLabel,
          theatricalDate: data.theatricalDate || movie.theatricalDate,
          confirmedDigitalDate: data.confirmedDigitalDate ?? movie.confirmedDigitalDate,
          webEstimatedDate: data.confirmedDigitalDate
            ? null
            : (data.webEstimatedDate ?? null),
          originalPredictedDate: shouldRefreshOriginalPrediction
            ? data.originalPredictedDate
            : movie.originalPredictedDate ||
              priorSnapshot ||
              data.originalPredictedDate ||
              null,
          customWindowMinDays:
            typeof data.customWindowMinDays === 'number'
              ? data.customWindowMinDays
              : studioChanged || theatricalChanged
                ? null
                : movie.customWindowMinDays,
          customWindowMaxDays:
            typeof data.customWindowMaxDays === 'number'
              ? data.customWindowMaxDays
              : studioChanged || theatricalChanged
                ? null
                : movie.customWindowMaxDays,
          boxOfficeTier: nextTier,
          performanceSummary:
            typeof data.performanceSummary === 'string' && data.performanceSummary.trim()
              ? data.performanceSummary.trim()
              : (movie.performanceSummary ?? null),
          expectedStreamingService:
            data.expectedStreamingService || movie.expectedStreamingService,
          note:
            !movie.note ||
            /^(Best predicted|Confirmed|Global theatrical|Theatrical date|Estimated from|Released on Digital|Opens in theaters|Cozy autumn|Amazon MGM|Holiday tentpole)/i.test(
              movie.note.trim()
            )
              ? data.note || movie.note || ''
              : movie.note,
          sources:
            Array.isArray(data.sources) && data.sources.length > 0
              ? data.sources
              : movie.sources,
          lastCheckedAt: nowIso,
        };

        let stillInList = true;
        setMovies((prev) => {
          if (!prev.some((m) => m.id === movie.id) || deletedIdsRef.current.has(movie.id)) {
            stillInList = false;
            return prev;
          }
          return prev.map((m) => (m.id === movie.id ? updatedMovie : m));
        });

        if (stillInList && !deletedIdsRef.current.has(movie.id)) {
          void persistMovieToCloud(updatedMovie);
        }

        setRefreshNotices((prev) => ({
          ...prev,
          [movie.id]: foundNewConfirmation
            ? `Confirmed date found: ${data.confirmedDigitalDate}`
            : data.confirmedDigitalDate
              ? `Confirmed for ${data.confirmedDigitalDate}`
              : data.webEstimatedDate
                ? `Updated via release trackers — best estimate: ${data.webEstimatedDate}`
                : data.predictedDigitalDate
                  ? `Checked release sites — best predicted date: ${data.predictedDigitalDate}`
                  : 'Release sites checked — estimate updated.',
        }));

        return foundNewConfirmation ? 'confirmed' : 'updated';
      } catch {
        if (!silentOnMissingKey) {
          setRefreshNotices((prev) => ({
            ...prev,
            [movie.id]: 'Network error checking web.',
          }));
        }
        return 'error';
      } finally {
        setRefreshingIds((prev) => {
          const next = new Set(prev);
          next.delete(movie.id);
          return next;
        });
      }
    },
    [referenceDate, persistMovieToCloud]
  );

  const runCheckAllActive = useCallback(
    async (targetMovies: MovieEntry[], silentOnMissingKey: boolean) => {
      if (checkingAllRef.current) return;

      const targets = [...targetMovies].sort((a, b) => {
        const rank = (m: MovieEntry) => (m.watched ? 2 : m.confirmedDigitalDate ? 1 : 0);
        return rank(a) - rank(b);
      });

      if (targets.length === 0) {
        if (!silentOnMissingKey) {
          setCheckAllStatus('No movies in your watchlist yet.');
        }
        return;
      }

      checkingAllRef.current = true;
      setIsCheckingAll(true);
      let confirmedCount = 0;

      try {
        for (let i = 0; i < targets.length; i += 1) {
          setCheckAllStatus(`Rechecking ${i + 1} of ${targets.length}...`);
          const res = await refreshSingleMovie(targets[i], silentOnMissingKey);
          if (res === 'confirmed') confirmedCount += 1;
          if (res === 'unavailable') {
            if (!silentOnMissingKey) {
              setCheckAllStatus('Public web lookup is temporarily unavailable; try again shortly.');
            } else {
              setCheckAllStatus(null);
            }
            return;
          }
          if (i + 1 < targets.length) {
            await new Promise((r) => setTimeout(r, 300));
          }
        }

        setCheckAllStatus(
          confirmedCount > 0
            ? `Checked ${targets.length} movies — found ${confirmedCount} newly confirmed date(s).`
            : `Checked all ${targets.length} movies — dates, theater drops & estimates are up to date.`
        );
      } finally {
        checkingAllRef.current = false;
        setIsCheckingAll(false);
      }
    },
    [refreshSingleMovie]
  );

  // Automatically recheck all active watchlist movies on site load
  useEffect(() => {
    if (!cloudLoaded || autoCheckedDoneRef.current) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;

    autoCheckedDoneRef.current = true;
    void runCheckAllActive(movies, true);
  }, [cloudLoaded, movies, runCheckAllActive]);

  const handleCheckAllUnconfirmed = async () => {
    await runCheckAllActive(movies, false);
  };

  const enrichedMovies = useMemo(() => {
    return movies.map((movie) => ({
      movie,
      computed: calculateDigitalWindow(movie, referenceDate),
    }));
  }, [movies, referenceDate]);

  const stats = useMemo(() => {
    const active = enrichedMovies.filter((item) => !item.movie.watched);
    return {
      activeCount: active.length,
      windowOpenCount: active.filter((i) => i.computed.status === 'window_open').length,
      outNowCount: active.filter((i) => i.computed.status === 'out_now').length,
      watchedCount: enrichedMovies.filter((i) => i.movie.watched).length,
    };
  }, [enrichedMovies]);

  const spotlightMovie = useMemo(() => {
    const active = enrichedMovies.filter((i) => !i.movie.watched);
    if (active.length === 0) return null;

    const pinned = active.find((i) => i.movie.pinned);
    if (pinned) return pinned.movie;

    const upcoming = active
      .filter((i) => i.computed.daysUntilBest >= -3)
      .sort((a, b) => a.computed.bestEstimate.getTime() - b.computed.bestEstimate.getTime());

    return (upcoming[0] ?? active[0]).movie;
  }, [enrichedMovies]);

  const filteredWatchlist = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const base = enrichedMovies.filter(({ movie, computed }) => {
      if (movie.watched) return false;

      if (q) {
        const haystack =
          `${movie.title} ${movie.studioLabel} ${movie.genre} ${movie.expectedStreamingService}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      if (filter === 'out_now') return computed.status === 'out_now';
      if (filter === 'window_open') return computed.status === 'window_open';
      if (filter === 'in_theaters') {
        return (
          computed.status === 'in_theaters' ||
          computed.status === 'confirmed_upcoming' ||
          computed.status === 'personal_estimate'
        );
      }
      if (filter === 'soon') {
        return computed.daysUntilBest >= -2 && computed.daysUntilBest <= 30;
      }
      return true;
    });

    base.sort((a, b) => {
      if (sortMode === 'title') {
        return a.movie.title.localeCompare(b.movie.title);
      }
      if (sortMode === 'recent') {
        return b.movie.createdAt.localeCompare(a.movie.createdAt);
      }
      return a.computed.bestEstimate.getTime() - b.computed.bestEstimate.getTime();
    });

    return base.map((item) => item.movie);
  }, [enrichedMovies, searchQuery, filter, sortMode]);

  const watchedList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return movies
      .filter((m) => {
        if (!m.watched) return false;
        if (!q) return true;
        return `${m.title} ${m.studioLabel} ${m.genre}`.toLowerCase().includes(q);
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [movies, searchQuery]);

  const handleOpenAddModal = () => {
    setEditingMovie(null);
    setPresetValues(null);
    setModalOpen(true);
  };

  const handleOpenEditModal = (movie: MovieEntry) => {
    setEditingMovie(movie);
    setPresetValues(null);
    setModalOpen(true);
  };

  const handleSaveMovie = (saved: MovieEntry) => {
    if (deletedIdsRef.current.has(saved.id)) {
      deletedIdsRef.current.delete(saved.id);
      writeStoredStringSet(DELETED_IDS_STORAGE_KEY, deletedIdsRef.current);
    }
    setMovies((prev) => {
      const exists = prev.some((m) => m.id === saved.id);
      if (exists) {
        return prev.map((m) => (m.id === saved.id ? saved : m));
      }
      return [saved, ...prev];
    });
    void persistMovieToCloud(saved);
    setModalOpen(false);
    setEditingMovie(null);
    setPresetValues(null);
  };

  const handleUpdateTargetDate = (id: string, nextDate: string | null) => {
    let updated: MovieEntry | null = null;
    setMovies((prev) =>
      prev.map((m) => {
        if (m.id !== id) return m;
        const capturedOrig =
          m.originalPredictedDate ??
          m.webEstimatedDate ??
          formatIsoDate(calculateDigitalWindow(m, referenceDate).originalPredictedEstimate);
        updated = {
          ...m,
          originalPredictedDate: capturedOrig,
          personalTargetDate: nextDate,
        };
        return updated;
      })
    );
    if (updated) {
      void persistMovieToCloud(updated);
    }
  };

  const handleUpdatePerformance = (id: string, tier: BoxOfficeTier) => {
    let updated: MovieEntry | null = null;
    setMovies((prev) =>
      prev.map((m) => {
        if (m.id !== id) return m;
        const tierLabel = PERFORMANCE_TIER_META[tier].shortLabel;
        const grossPrefix = m.performanceSummary
          ? m.performanceSummary.split('·')[0]?.trim() || ''
          : '';
        const hasGross = /\$\d/.test(grossPrefix);
        const nextSummary = hasGross ? `${grossPrefix} · ${tierLabel}` : tierLabel;
        const capturedOrig =
          m.originalPredictedDate ??
          m.webEstimatedDate ??
          formatIsoDate(calculateDigitalWindow(m, referenceDate).originalPredictedEstimate);

        updated = {
          ...m,
          boxOfficeTier: tier,
          performanceSummary: nextSummary,
          originalPredictedDate: capturedOrig,
          webEstimatedDate: null,
          customWindowMinDays: null,
          customWindowMaxDays: null,
        };
        return updated;
      })
    );
    if (updated) {
      void persistMovieToCloud(updated);
    }
  };

  const handleToggleWatched = (id: string) => {
    let updated: MovieEntry | null = null;
    setMovies((prev) =>
      prev.map((m) => {
        if (m.id !== id) return m;
        updated = { ...m, watched: !m.watched, pinned: false };
        return updated;
      })
    );
    if (updated) {
      void persistMovieToCloud(updated);
    }
  };

  const handleTogglePinned = (id: string) => {
    let updated: MovieEntry | null = null;
    setMovies((prev) =>
      prev.map((m) => {
        if (m.id === id) {
          updated = { ...m, pinned: !m.pinned };
          return updated;
        }
        return { ...m, pinned: false };
      })
    );
    if (updated) {
      void persistMovieToCloud(updated);
    }
  };

  const handleDeleteMovie = (id: string) => {
    deletedIdsRef.current.add(id);
    writeStoredStringSet(DELETED_IDS_STORAGE_KEY, deletedIdsRef.current);
    setMovies((prev) => prev.filter((m) => m.id !== id));
    setRefreshNotices((prev) => {
      if (!(id in prev)) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });
    void deleteMovieFromCloud(id);
  };

  const handleCycleSticker = (id: string) => {
    let updated: MovieEntry | null = null;
    setMovies((prev) =>
      prev.map((m) => {
        if (m.id !== id) return m;
        const currentIndex = STICKER_ORDER.indexOf(m.stickerId);
        const nextSticker = STICKER_ORDER[(currentIndex + 1) % STICKER_ORDER.length];
        updated = { ...m, stickerId: nextSticker };
        return updated;
      })
    );
    if (updated) {
      void persistMovieToCloud(updated);
    }
  };

  const handleRateMovie = (id: string, rating: number) => {
    let updated: MovieEntry | null = null;
    setMovies((prev) =>
      prev.map((m) => {
        if (m.id !== id) return m;
        updated = { ...m, rating };
        return updated;
      })
    );
    if (updated) {
      void persistMovieToCloud(updated);
    }
  };

  const handleCreateFromEstimate = (preset: {
    studioKey: StudioKey;
    studioLabel: string;
    theatricalDate: string;
    boxOfficeTier: BoxOfficeTier;
    performanceSummary?: string;
    expectedStreamingService: string;
  }) => {
    setEditingMovie(null);
    setPresetValues(preset);
    setModalOpen(true);
  };

  const handleSyncNow = async () => {
    setIsSyncing(true);
    setSyncError(null);
    try {
      const res = await fetch('/api/movies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workspace: workspaceKey, movies }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSyncError(data.error || 'Sync failed.');
        return;
      }
      setCloudConfigured(Boolean(data.configured));
      if (data.configured && Array.isArray(data.movies)) {
        setMovies(data.movies);
      }
    } catch {
      setSyncError('Network error syncing with NeonDB.');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleImportMovies = (imported: MovieEntry[]) => {
    const normalized = imported.map((m) => {
      if (deletedIdsRef.current.has(m.id)) {
        deletedIdsRef.current.delete(m.id);
      }
      return {
        ...m,
        performanceSummary: m.performanceSummary ?? null,
        webEstimatedDate: m.webEstimatedDate ?? null,
        originalPredictedDate: m.originalPredictedDate ?? null,
        personalTargetDate: m.personalTargetDate ?? null,
        lastCheckedAt: m.lastCheckedAt ?? null,
      };
    });
    writeStoredStringSet(DELETED_IDS_STORAGE_KEY, deletedIdsRef.current);
    setMovies(normalized);
    if (cloudConfigured) {
      void fetch('/api/movies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workspace: workspaceKey, movies: normalized }),
      });
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <TopBar
        activeView={activeView}
        onSelectView={setActiveView}
        onOpenAddModal={handleOpenAddModal}
      />

      <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-8 py-8">
        {activeView === 'watchlist' && (
          <>
            <NextUpSpotlight
              spotlightMovie={spotlightMovie}
              referenceDate={referenceDate}
              stats={stats}
              isRefreshing={spotlightMovie ? refreshingIds.has(spotlightMovie.id) : false}
              refreshNotice={spotlightMovie ? refreshNotices[spotlightMovie.id] ?? null : null}
              onEditMovie={handleOpenEditModal}
              onUpdateTargetDate={handleUpdateTargetDate}
              onUpdatePerformance={handleUpdatePerformance}
              onRefreshFromWeb={(m) => void refreshSingleMovie(m, false)}
              onToggleWatched={handleToggleWatched}
              onCycleSticker={handleCycleSticker}
              onOpenAddModal={handleOpenAddModal}
            />

            <div className="flex flex-col gap-3 mb-6">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div
                  className="flex flex-wrap items-center gap-1 p-1 bg-[#FCE7F1]/85 border border-[#F5CFE0] rounded-2xl self-start"
                  role="group"
                  aria-label="Filter movies by release status"
                >
                  {(
                    [
                      { id: 'all', label: 'All Watchlist' },
                      { id: 'out_now', label: 'Out Now' },
                      { id: 'window_open', label: 'Window Open' },
                      { id: 'soon', label: 'Soon (≤30d)' },
                      { id: 'in_theaters', label: 'In Theaters' },
                    ] as { id: WatchlistFilter; label: string }[]
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setFilter(tab.id)}
                      className={`px-3 py-1.5 min-h-[34px] text-xs font-medium rounded-xl transition-colors whitespace-nowrap shrink-0 ${
                        filter === tab.id
                          ? 'bg-white text-[#BE185D] shadow-xs'
                          : 'text-[#7B5263] hover:text-[#341A26]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
                  <div className="relative flex-1 sm:w-56">
                    <Search
                      className="w-4 h-4 text-[#A97489] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Filter title, studio..."
                      aria-label="Filter watchlist"
                      className="w-full pl-9 pr-3 py-2 min-h-[40px] rounded-xl border border-[#F3CFE0] bg-white/95 text-sm text-[#341A26] placeholder:text-[#B38899] focus:outline-none focus:ring-2 focus:ring-[#DB2777]"
                    />
                  </div>

                  <div className="relative flex items-center">
                    <SlidersHorizontal
                      className="w-3.5 h-3.5 text-[#A97489] absolute left-3 pointer-events-none"
                      aria-hidden="true"
                    />
                    <select
                      value={sortMode}
                      onChange={(e) => setSortMode(e.target.value as SortMode)}
                      aria-label="Sort movies"
                      className="pl-8 pr-4 py-2 min-h-[40px] rounded-xl border border-[#F3CFE0] bg-white/95 text-xs font-medium text-[#52303F] focus:outline-none focus:ring-2 focus:ring-[#DB2777]"
                    >
                      <option value="earliest">Earliest Digital Date</option>
                      <option value="recent">Recently Added</option>
                      <option value="title">Title (A–Z)</option>
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleCheckAllUnconfirmed()}
                    disabled={isCheckingAll}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl border border-[#F3CFE0] bg-white/95 text-xs font-medium text-[#BE185D] hover:bg-[#FFF0F6] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${isCheckingAll ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                    <span>Check Release Sites</span>
                  </button>
                </div>
              </div>

              {checkAllStatus && (
                <p className="text-xs font-medium text-[#8B556C]">{checkAllStatus}</p>
              )}
            </div>

            {filteredWatchlist.length === 0 ? (
              <div className="relative bg-white border border-[#F3CFE0] journal-card rounded-3xl p-10 text-center">
                <span
                  aria-hidden="true"
                  className="washi-tape-polka hidden sm:block absolute -top-2 left-1/2 -translate-x-1/2 w-20 h-4 rounded-[2px] pointer-events-none"
                />
                <Film className="w-8 h-8 text-[#DB2777] mx-auto mb-3" aria-hidden="true" />
                <h2 className="font-display text-xl font-semibold text-[#2C1A22]">
                  {movies.filter((m) => !m.watched).length === 0
                    ? 'Your watchlist is clear'
                    : 'No movies match this filter'}
                </h2>
                <p className="text-sm text-[#6B4E5A] mt-1 mb-5">
                  {movies.filter((m) => !m.watched).length === 0
                    ? 'Add a theatrical release above to track its predicted digital drop date and collect a sticker.'
                    : 'Try clearing your search or add a new theatrical movie to estimate its VOD drop.'}
                </p>
                <div className="flex items-center justify-center gap-3">
                  {(filter !== 'all' || searchQuery) && (
                    <button
                      type="button"
                      onClick={() => {
                        setFilter('all');
                        setSearchQuery('');
                      }}
                      className="px-4 py-2 min-h-[40px] rounded-xl border border-[#F3CFE0] text-sm font-medium text-[#4D343E] hover:bg-[#FFF5F8] transition-colors"
                    >
                      Reset Filters
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleOpenAddModal}
                    className="px-4 py-2 min-h-[40px] rounded-xl bg-gradient-to-r from-[#DB2777] to-[#BE185D] text-white text-sm font-medium hover:from-[#BE185D] hover:to-[#9D174D] transition-all"
                  >
                    Add Movie
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredWatchlist.map((movie) => (
                  <MovieCard
                    key={movie.id}
                    movie={movie}
                    referenceDate={referenceDate}
                    isRefreshing={refreshingIds.has(movie.id)}
                    refreshNotice={refreshNotices[movie.id] ?? null}
                    onEdit={handleOpenEditModal}
                    onUpdateTargetDate={handleUpdateTargetDate}
                    onUpdatePerformance={handleUpdatePerformance}
                    onRefreshFromWeb={(m) => void refreshSingleMovie(m, false)}
                    onToggleWatched={handleToggleWatched}
                    onTogglePinned={handleTogglePinned}
                    onDelete={handleDeleteMovie}
                    onCycleSticker={handleCycleSticker}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {activeView === 'timeline' && (
          <TimelineView
            movies={movies}
            referenceDate={referenceDate}
            onEditMovie={handleOpenEditModal}
            onCycleSticker={handleCycleSticker}
            onOpenAddModal={handleOpenAddModal}
          />
        )}

        {activeView === 'studios' && (
          <StudioGuideView onCreateFromEstimate={handleCreateFromEstimate} />
        )}

        {activeView === 'watched' && (
          <section aria-label="Watched movie diary" className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#EFE0E5] pb-5">
              <div>
                <span className="text-xs font-medium text-[#15803D]">Completed Archive</span>
                <h1
                  className="font-display text-3xl font-semibold text-[#2C1A22] mt-1"
                  style={{ textWrap: 'balance' }}
                >
                  Watched Movie Diary
                </h1>
                <p className="text-sm text-[#6B4E5A] mt-1">
                  Movies you&apos;ve already streamed or rented, saved with your heart ratings and notes.
                </p>
              </div>

              <div className="relative sm:w-64">
                <Search
                  className="w-4 h-4 text-[#9B7785] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search watched diary..."
                  aria-label="Search watched diary"
                  className="w-full pl-9 pr-3 py-2 min-h-[40px] rounded-xl border border-[#ECD6DE] bg-white text-sm text-[#2C1A22] placeholder:text-[#A98895] focus:outline-none focus:ring-2 focus:ring-[#BE185D]"
                />
              </div>
            </div>

            {watchedList.length === 0 ? (
              <div className="bg-white border border-[#ECD6DE] rounded-2xl p-10 text-center">
                <Film className="w-8 h-8 text-[#BE185D] mx-auto mb-3" aria-hidden="true" />
                <h2 className="font-display text-xl font-semibold text-[#2C1A22]">
                  Your watched diary is empty
                </h2>
                <p className="text-sm text-[#6B4E5A] mt-1 mb-5">
                  Click &ldquo;Mark Watched&rdquo; on any movie in your watchlist once you&apos;ve had your watch night.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveView('watchlist')}
                  className="px-4 py-2 min-h-[40px] rounded-lg bg-[#2C1A22] text-white text-sm font-medium hover:bg-[#432935] transition-colors"
                >
                  Back to Watchlist
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {watchedList.map((movie) => (
                  <MovieCard
                    key={movie.id}
                    movie={movie}
                    referenceDate={referenceDate}
                    onEdit={handleOpenEditModal}
                    onUpdateTargetDate={handleUpdateTargetDate}
                    onUpdatePerformance={handleUpdatePerformance}
                    onRefreshFromWeb={(m) => void refreshSingleMovie(m, false)}
                    onToggleWatched={handleToggleWatched}
                    onTogglePinned={handleTogglePinned}
                    onDelete={handleDeleteMovie}
                    onCycleSticker={handleCycleSticker}
                    onRateMovie={handleRateMovie}
                  />
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      <footer className="border-t border-[#F4CEDD] bg-[#FFF8FB]/90 py-5 px-4 sm:px-8 mt-12">
        <div className="max-w-[1200px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#8D6274]">
          <span className="font-display italic text-sm text-[#831843]">Matinée Ribbon</span>
          <span>
            Digital &amp; PVOD estimates combine live web checks with studio release window patterns.
          </span>
          <button
            type="button"
            onClick={() => setCloudModalOpen(true)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#BE185D] hover:underline whitespace-nowrap shrink-0"
          >
            <Cloud className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Cloud Sync &amp; Netlify Setup</span>
          </button>
        </div>
      </footer>

      <AddEditMovieModal
        isOpen={modalOpen}
        editingMovie={editingMovie}
        presetValues={presetValues}
        referenceDate={referenceDate}
        onClose={() => {
          setModalOpen(false);
          setEditingMovie(null);
          setPresetValues(null);
        }}
        onSave={handleSaveMovie}
      />

      <CloudSyncModal
        isOpen={cloudModalOpen}
        workspaceKey={workspaceKey}
        cloudConfigured={cloudConfigured}
        isSyncing={isSyncing}
        syncError={syncError}
        movies={movies}
        onClose={() => setCloudModalOpen(false)}
        onChangeWorkspaceKey={setWorkspaceKey}
        onSyncNow={handleSyncNow}
        onImportMovies={handleImportMovies}
      />
    </div>
  );
}
