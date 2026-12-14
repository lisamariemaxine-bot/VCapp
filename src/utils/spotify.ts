import { FunctionsHttpError } from '@supabase/supabase-js';
import { supabase } from '@/utils/supabase';

export type SpotifyTrack = {
  id: string;
  name: string;
  artists: string;
  album: string;
  artwork: string | null;
  url: `https://open.spotify.com/track/${string}`;
};
export type MusicRequest = { action: 'search'; query: string; offset: number } | { action: 'tracks'; ids: string[] };
export type MusicResponse = { tracks: SpotifyTrack[]; hasMore: boolean };

export async function loadMusic(body: MusicRequest, signal: AbortSignal): Promise<MusicResponse> {
  const { data, error } = await supabase.functions.invoke('spotify', { body, signal });
  if (error) {
    if (error instanceof FunctionsHttpError) {
      const response = error.context as Response;
      const payload = await response.json().catch(() => null);
      if (typeof payload?.error === 'string') throw new Error(payload.error);
      if (response.status === 401) throw new Error('Your session expired. Please log in again.');
      if (response.status === 429) {
        const seconds = Number(response.headers.get('Retry-After'));
        throw new Error(Number.isFinite(seconds) && seconds > 0 ? `Spotify is busy. Try again in ${Math.ceil(seconds)} seconds.` : 'HTTP 429');
      }
      if (response.status === 404) throw new Error('The music service is not deployed yet. Please try again later.');
      throw new Error(`Music service returned HTTP ${response.status}.`);
    }
    throw new Error('Unable to reach the music service. Check your connection and try again.');
  }
  if (!data || !Array.isArray(data.tracks) || typeof data.hasMore !== 'boolean') throw new Error('The music service returned an unexpected response. Please try again.');
  return data as MusicResponse;
}
