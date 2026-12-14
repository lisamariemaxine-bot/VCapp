import { useEffect, useState } from 'react';
import { loadMusic, type MusicRequest, type MusicResponse } from '@/utils/spotify';

export function useSpotify(request: MusicRequest) {
  const key = JSON.stringify(request);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{
    key: string; data: MusicResponse; loading: boolean; error: string | null;
  }>({ key: '', data: { tracks: [], hasMore: false }, loading: true, error: null });

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const timeout = setTimeout(() => controller.abort(), 120000);
    const body = JSON.parse(key) as MusicRequest;
    setState((previous) => ({ key, data: previous.key === key ? previous.data : { tracks: [], hasMore: false }, loading: true, error: null }));
    async function run() {
      try {
        const data = body.action === 'tracks' && body.ids.length === 0
          ? { tracks: [], hasMore: false } : await loadMusic(body, controller.signal);
        if (active) setState({ key, data, loading: false, error: null });
      } catch (error) {
        if (active) setState((previous) => ({ ...previous, loading: false,
          error: controller.signal.aborted ? 'Loading music timed out. Please try again.' : error instanceof Error ? error.message : 'Unable to load music. Please try again.' }));
      } finally { clearTimeout(timeout); }
    }
    void run();
    return () => { active = false; clearTimeout(timeout); controller.abort(); };
  }, [key, attempt]);

  return {
    tracks: state.key === key ? state.data.tracks : [],
    hasMore: state.key === key && state.data.hasMore,
    loading: state.key !== key || state.loading,
    error: state.key === key ? state.error : null,
    retry: () => { setState((previous) => ({ ...previous, loading: true })); setAttempt((value) => value + 1); },
  };
}
