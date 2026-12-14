import type { MusicMood } from './music-moods';
import type { Language } from './translations';

/**
 * The three categories of the profile and the shape of one saved item.
 */

export type Category = 'muziek' | 'boeken' | 'films';

/** One thing in someone's collection: an album, a book, or a film/series. */
export type Interest = {
  id: string;
  category: Category;
  title: string;
  /** Artist for music, author for books, director or creator for films & series. */
  name: string;
  /** Required when a user adds this item; optional only for items saved before comments existed. */
  comment?: string;
  /** Optional user-chosen musical mood; older posts use a text-based suggestion. */
  musicMood?: MusicMood;
  /** Score out of 5 stars (posts from before had at most 4). Missing on items saved before ratings existed. */
  rating?: number;
  /** When the review was posted, as an ISO date. Missing on items saved before dates existed. */
  postedAt?: string;
  /** Real cover image, e.g. the album art from Spotify. Without it the app draws its own artwork. */
  artwork?: string;
  /** Where to listen to it, e.g. the track on open.spotify.com. */
  url?: string;
  /** Comments others (or you) leave on the post, oldest first. */
  replies?: Reply[];
};

/** A comment on someone's post. */
export type Reply = {
  id: string;
  authorId: string;
  authorName: string;
  text: string;
  /** ISO date. */
  postedAt: string;
};

export type CategoryInfo = {
  id: Category;
  label: Record<Language, string>;
  /** What the `name` field means in this category. */
  role: Record<Language, string>;
  /** Music is a round record, books and films are portrait covers. */
  shape: 'circle' | 'portrait';
  searchHint: Record<Language, string>;
  emptyText: Record<Language, string>;
};

export const CATEGORIES: CategoryInfo[] = [
  {
    id: 'muziek',
    label: { en: 'Music', nl: 'muziek' },
    role: { en: 'artist', nl: 'artiest' },
    shape: 'circle',
    searchHint: { en: 'Search for an album or artist', nl: 'zoek een album of artiest' },
    emptyText: { en: 'No music yet. Add an album with +.', nl: 'Nog geen muziek. Voeg een album toe met +.' },
  },
  {
    id: 'boeken',
    label: { en: 'Books', nl: 'boeken' },
    role: { en: 'author', nl: 'auteur' },
    shape: 'portrait',
    searchHint: { en: 'Search for a book or author', nl: 'zoek een boek of auteur' },
    emptyText: { en: 'No books yet. Add a book with +.', nl: 'Nog geen boeken. Voeg een boek toe met +.' },
  },
  {
    id: 'films',
    label: { en: 'Films & series', nl: 'films & series' },
    role: { en: 'director / creator', nl: 'regisseur / maker' },
    shape: 'portrait',
    searchHint: { en: 'Search for a film, series or creator', nl: 'zoek een film, serie of maker' },
    emptyText: {
      en: 'No films or series yet. Add one with +.',
      nl: 'Nog geen films of series. Voeg er een toe met +.',
    },
  },
];

export const CATEGORY_IDS: Category[] = CATEGORIES.map((category) => category.id);

export function categoryInfo(id: Category): CategoryInfo {
  return CATEGORIES.find((category) => category.id === id) ?? CATEGORIES[0];
}
