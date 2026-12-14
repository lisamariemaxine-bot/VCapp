/**
 * The only place the app gets search results from.
 *
 * Music comes from Spotify, through the `spotify` Supabase Edge Function
 * (see src/utils/spotify.ts). Books and films & series still search the local
 * sample list: to make those real too, swap `searchLocal` for Google Books and
 * TMDB and map their JSON to `Interest` objects.
 */
import { CATEGORY_IDS, type Category, type Interest } from '@/constants/categories';
import { loadMusic, type SpotifyTrack } from '@/utils/spotify';

import { SAMPLE_ITEMS } from './sample-items';

export type SearchScope = Category | 'alles';

// Local sample items for books and films & series, each tagged with its category.
const LOCAL_CATALOG: Interest[] = CATEGORY_IDS.filter((category) => category !== 'muziek').flatMap((category) =>
  SAMPLE_ITEMS[category].map((item) => ({ ...item, category })),
);

export async function searchCatalog(query: string, scope: SearchScope, signal?: AbortSignal, onPartialFailure?: (error: unknown) => void): Promise<Interest[]> {
  const text = query.trim();
  if (!text) return [];
  if (scope === 'muziek') return searchMusic(text, signal);

  const local = searchLocal(text, scope);
  if (scope !== 'alles') return local;

  // Searching everything: music first. If Spotify is down, still show books and films.
  try {
    const music = await searchMusic(text, signal);
    return [...music.slice(0, 5), ...local];
  } catch (error) {
    if (signal?.aborted || local.length === 0) throw error;
    onPartialFailure?.(error);
    return local;
  }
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

function searchLocal(query: string, scope: SearchScope): Interest[] {
  const needle = normalizeCatalogText(query);
  if (!needle) return [];
  return LOCAL_CATALOG
    .filter((item) => scope === 'alles' || item.category === scope)
    .map((item) => ({ item, score: matchScore(item, needle) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title))
    .map(({ item }) => item);
}

// Titles that start with the search text come first, then other title matches, then name matches.
function matchScore(item: Interest, needle: string) {
  const title = normalizeCatalogText(item.title);
  if (title.startsWith(needle)) return 3;
  if (title.includes(needle)) return 2;
  if (normalizeCatalogText(item.name).includes(needle)) return 1;
  return 0;
}

// Lowercase and drop accents, so "bjork" finds "Björk" and "amelie" finds "Amélie".
export function normalizeCatalogText(text: string) {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}
