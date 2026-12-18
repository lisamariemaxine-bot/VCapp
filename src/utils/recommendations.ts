import type { Interest } from '@/constants/categories';
import type { MusicMood } from '@/constants/music-moods';

export const DISCOVERY_QUERIES: Record<MusicMood, string> = {
  love: 'genre:r-n-b', melancholy: 'genre:singer-songwriter', energy: 'genre:dance',
  calm: 'genre:ambient', dark: 'genre:alternative', dreamy: 'genre:dream-pop', neutral: 'genre:indie',
};
/** Search-based discovery, using saved artists rather than claiming Spotify listening insights. */
export function discoverySeed(items: readonly Interest[]) {
  const artists = new Map<string, number>();
  for (const item of items) {
    if (item.category !== 'muziek' || !item.name.trim()) continue;
    const artist = item.name.split(',')[0].trim();
    artists.set(artist, (artists.get(artist) ?? 0) + (item.rating ?? 3));
  }
  return [...artists].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0];
}
export function unseenMusic(results: readonly Interest[], saved: readonly Interest[]) {
  const key = (item: Interest) => `${item.title.trim().toLowerCase()}|${item.name.trim().toLowerCase()}`;
  const ids = new Set(saved.map((item) => item.id));
  const titles = new Set(saved.map(key));
  const seen = new Set<string>();
  return results.filter((item) => {
    if (item.category !== 'muziek' || ids.has(item.id) || titles.has(key(item)) || seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
}
