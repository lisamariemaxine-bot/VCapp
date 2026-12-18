/** Music search uses the authenticated Spotify Edge Function. Legacy scope values remain compatible. */
import { type Category, type Interest } from '@/constants/categories';
import { loadMusic, type SpotifyTrack } from '@/utils/spotify';

export type SearchScope = Category | 'alles';

export async function searchCatalog(query: string, _scope: SearchScope, signal?: AbortSignal, _onPartialFailure?: (error: unknown) => void): Promise<Interest[]> {
  const text = query.trim();
  return text ? searchMusic(text, signal) : [];
}

async function searchMusic(query: string, signal?: AbortSignal): Promise<Interest[]> {
  const { tracks } = await loadMusic({ action: 'search', query: query.slice(0, 200), offset: 0 }, signal ?? new AbortController().signal);
  // Only real Spotify tracks that come with their cover.
  return tracks.filter((track) => track.artwork).map(fromSpotify);
}

function fromSpotify(track: SpotifyTrack): Interest {
  return {
    id: `spotify:${track.id}`,
    category: 'muziek',
    title: track.name,
    name: track.artists,
    artwork: track.artwork ?? undefined,
    url: track.url,
  };
}

export function normalizeCatalogText(text: string) {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}
