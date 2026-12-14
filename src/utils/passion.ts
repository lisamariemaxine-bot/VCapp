import type { Category, Interest } from '@/constants/categories';
import type { Language } from '@/constants/translations';

/**
 * A short line about who you are, read from your collection:
 * what you add most, what else you like, and how you give stars.
 * Rule-based and local for now; an AI description could take its place later.
 */
export function describePassion(items: Interest[], language: Language): string {
  const words = WORDS[language];
  if (items.length === 0) return words.empty;

  const counts: Record<Category, number> = { muziek: 0, boeken: 0, films: 0 };
  for (const item of items) counts[item.category] += 1;
  const ranked = (Object.keys(counts) as Category[]).sort((a, b) => counts[b] - counts[a]);
  const [first, second, third] = ranked;

  // The main type: one category that leads, or an all-rounder when all three are level.
  const allEven = counts[first] === counts[third];
  let line =
    allEven && items.length >= 3
      ? words.allRounder
      : counts[first] === counts[second]
        ? words.pair[pairKey(first, second)]
        : words.main[first];

  // Something extra when a second category has things in it too.
  if (!allEven && counts[first] !== counts[second] && counts[second] > 0) {
    line += ` ${words.softSpot[second]}`;
  }

  // How generous the stars are.
  const ratings = items.map((item) => item.rating).filter((rating): rating is number => !!rating);
  if (ratings.length > 0) {
    const average = ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length;
    if (average >= 4.5) line += `, ${words.generous}`;
    else if (average <= 2.5) line += `, ${words.critical}`;
  }

  // Long reviews say something too.
  const comments = items.map((item) => item.comment?.length ?? 0).filter((length) => length > 0);
  if (comments.length > 0 && comments.reduce((a, b) => a + b, 0) / comments.length > 120) {
    line += ` ${words.explainer}`;
  }

  return line;
}

function pairKey(a: Category, b: Category): PairKey {
  return [a, b].sort().join('+') as PairKey;
}

type PairKey = 'boeken+muziek' | 'films+muziek' | 'boeken+films';

type Words = {
  empty: string;
  allRounder: string;
  main: Record<Category, string>;
  pair: Record<PairKey, string>;
  softSpot: Record<Category, string>;
  generous: string;
  critical: string;
  explainer: string;
};

const WORDS: Record<Language, Words> = {
  nl: {
    empty: 'nog een mysterie. Voeg muziek, boeken of films toe.',
    allRounder: 'een allesverslinder van muziek, boeken en films',
    main: {
      muziek: 'een muziekliefhebber',
      boeken: 'een boekenwurm',
      films: 'een filmfanaat',
    },
    pair: {
      'boeken+muziek': 'een lezer met de koptelefoon altijd op',
      'films+muziek': 'iemand die leeft voor beeld en geluid',
      'boeken+films': 'een verhalenverzamelaar, op papier en op scherm',
    },
    softSpot: {
      muziek: 'met een zwak voor muziek',
      boeken: 'met een zwak voor boeken',
      films: 'met een zwak voor films',
    },
    generous: 'die snel verliefd wordt',
    critical: 'met een kritische blik',
    explainer: 'en altijd uitlegt waarom',
  },
  en: {
    empty: 'still a mystery. Add some music, books or films.',
    allRounder: 'an all-rounder of music, books and films',
    main: {
      muziek: 'a music lover',
      boeken: 'a bookworm',
      films: 'a film buff',
    },
    pair: {
      'boeken+muziek': 'a reader with headphones always on',
      'films+muziek': 'someone who lives for sound and screen',
      'boeken+films': 'a collector of stories, on paper and on screen',
    },
    softSpot: {
      muziek: 'with a soft spot for music',
      boeken: 'with a soft spot for books',
      films: 'with a soft spot for films',
    },
    generous: 'who falls in love easily',
    critical: 'with a critical eye',
    explainer: 'and always explains why',
  },
};
