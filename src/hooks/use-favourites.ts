import { useEffect, useRef, useState } from 'react';

import { supabase } from '@/utils/supabase';

export function useFavourites(userId: string | undefined) {
  const [ids, setIds] = useState<Set<string>>(new Set());
  const [pending, setPending] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const generation = useRef(0);
  const locks = useRef(new Set<string>());
  const [loadedUser, setLoadedUser] = useState<string | undefined>(undefined);

  useEffect(() => {
    const current = ++generation.current;
    const controller = new AbortController();
    locks.current = new Set();
    async function load() {
      setLoadedUser(undefined);
      setIds(new Set());
      setPending(new Set());
      setError(null);
      setLoading(true);
      if (!userId) { setLoading(false); return; }
      try {
        // Paginate so accounts with more than the API's page limit load all stars.
        const favourites = new Set<string>();
        const pageSize = 500;
        for (let offset = 0; ; offset += pageSize) {
          const { data, error: queryError } = await supabase
            .from('favourites').select('spotify_track_id').eq('user_id', userId)
            .order('spotify_track_id').range(offset, offset + pageSize - 1)
            .abortSignal(controller.signal);
          if (generation.current !== current) return;
          if (queryError) throw queryError;
          for (const row of data ?? []) favourites.add(String(row.spotify_track_id));
          if (!data || data.length < pageSize) break;
        }
        setLoadedUser(userId);
        setIds(favourites);
      } catch {
        if (generation.current === current) setError('Unable to load favourites. Please try again.');
      } finally {
        if (generation.current === current) setLoading(false);
      }
    }
    void load();
    return () => { generation.current = current + 1; controller.abort(); };
  }, [userId, attempt]);

  async function setSaved(trackId: string, saved: boolean) {
    const id = trackId;
    if (!userId || loadedUser !== userId || locks.current.has(id)) return false;
    const current = generation.current;
    locks.current.add(id);
    setPending(new Set(locks.current));
    setError(null);
    try {
      const { error: mutationError } = saved
        ? await supabase.from('favourites').delete().eq('user_id', userId).eq('spotify_track_id', id)
        : await supabase.from('favourites').insert({ spotify_track_id: id });
      if (generation.current !== current) return false;
      // Another device may already have saved the same track.
      if (mutationError && !(mutationError.code === '23505' && !saved)) throw mutationError;
      setIds((previous) => {
        const next = new Set(previous);
        if (saved) next.delete(id); else next.add(id);
        return next;
      });
      return true;
    } catch {
      if (generation.current === current) setError(saved ? 'Unable to remove your favourite. Please try again.' : 'Unable to save your favourite. Please try again.');
      return false;
    } finally {
      if (generation.current === current) {
        locks.current.delete(id);
        setPending(new Set(locks.current));
      }
    }
  }

  return {
    ids: loadedUser === userId ? ids : new Set<string>(),
    pending,
    loading,
    ready: !!userId && loadedUser === userId,
    error,
    toggle: (id: string) => setSaved(id, ids.has(id)),
    save: (id: string) => setSaved(id, false),
    retry: () => {
      if (locks.current.size === 0) setAttempt((value) => value + 1);
    },
  };
}
