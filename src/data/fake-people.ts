/**
 * Fake friends while there are no real accounts to follow yet.
 * Only `useFriends` reads this file, so it can be replaced by a Supabase query later.
 */
import type { Category, Interest, Reply } from '@/constants/categories';
import type { Language } from '@/constants/translations';
import type { AvatarInterests } from '@/utils/avatar-gradient';

export type Person = {
  id: string;
  name: string;
  /** Username without the @. */
  handle: string;
  bio: Record<Language, string>;
  /** Whether this person follows you. */
  followsYou: boolean;
  /** Whether you follow them the first time you open the app. */
  followedAtStart: boolean;
  /** Made-up counts for their own profile. */
  followerCount: number;
  followingCount: number;
  /** Demo favorites that give each person a distinct, consistent avatar. */
  avatarInterests: AvatarInterests;
  posts: Interest[];
};

const HOUR = 60 * 60 * 1000;

// Dates are counted back from when the app starts, so the posts always look recent.
function ago(hours: number) {
  return new Date(Date.now() - hours * HOUR).toISOString();
}

function reply(id: string, authorId: string, authorName: string, text: string, hoursAgo: number): Reply {
  return { id, authorId, authorName, text, postedAt: ago(hoursAgo) };
}

function post(
  personId: string,
  category: Category,
  title: string,
  name: string,
  rating: number,
  comment: string,
  hoursAgo: number,
  replies: Reply[] = [],
): Interest {
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return { id: `${personId}:${category}-${slug}`, category, title, name, rating, comment, postedAt: ago(hoursAgo), replies };
}

const DEMO_PEOPLE: Person[] = [
  {
    id: 'fake-noor',
    avatarInterests: [{ category: 'muziek', musicMood: 'love' }, { category: 'muziek', musicMood: 'energy' }],
    name: 'Noor Peeters',
    handle: 'noorleest',
    bio: { nl: 'Boekenclub op dinsdag, Rosalía op repeat.', en: 'Book club on Tuesdays, Rosalía on repeat.' },
    followsYou: true,
    followedAtStart: true,
    followerCount: 214,
    followingCount: 180,
    posts: [
      post('fake-noor', 'boeken', 'Het smelt', 'Lize Spit', 5, 'Ik heb dit in één weekend uitgelezen en sindsdien kijk ik anders naar elk dorp in de Kempen. Zwaar, maar zo eerlijk.', 3, [
        reply('r-noor-1', 'fake-jonas', 'Jonas De Smet', 'Die laatste honderd pagina’s… ik moest echt even buiten gaan wandelen.', 2),
      ]),
      post('fake-noor', 'muziek', 'Motomami', 'Rosalía', 5, 'Elke track klinkt als een ander genre en toch hangt alles samen. SAOKO om 7u ’s ochtends = beste wekker.', 30),
    ],
  },
  {
    id: 'fake-jonas',
    avatarInterests: [{ category: 'muziek', musicMood: 'calm' }, { category: 'muziek', musicMood: 'melancholy' }],
    name: 'Jonas De Smet',
    handle: 'jonasdesmet',
    bio: { nl: 'Filmnerd. Ga mee naar de Cinematek?', en: 'Film nerd. Coming to the Cinematek?' },
    followsYou: true,
    followedAtStart: true,
    followerCount: 389,
    followingCount: 122,
    posts: [
      post('fake-jonas', 'films', 'Close', 'Lukas Dhont', 5, 'De stilte in deze film zegt meer dan de meeste dialogen. Ik was er dagen stil van.', 6, [
        reply('r-jonas-1', 'fake-noor', 'Noor Peeters', 'Die scène op de fiets door de bloemenvelden 😭', 5),
        reply('r-jonas-2', 'fake-ines', 'Ines Maes', 'Staat op mijn lijst voor dit weekend!', 4),
      ]),
      post('fake-jonas', 'films', 'Past Lives', 'Celine Song', 4, 'Zo’n zachte film over wat had kunnen zijn. Het eindshot blijft in je hoofd hangen.', 52),
    ],
  },
  {
    id: 'fake-ines',
    avatarInterests: [{ category: 'muziek', musicMood: 'dreamy' }, { category: 'muziek', musicMood: 'love' }],
    name: 'Ines Maes',
    handle: 'ines.maes',
    bio: { nl: 'Grafisch ontwerper. Kleur is alles.', en: 'Graphic designer. Colour is everything.' },
    followsYou: true,
    followedAtStart: false,
    followerCount: 97,
    followingCount: 143,
    posts: [
      post('fake-ines', 'boeken', 'Interaction of Color', 'Josef Albers', 5, 'Dit boek heeft letterlijk veranderd hoe ik kleur zie. Elke ontwerper zou het moeten hebben.', 12),
      post('fake-ines', 'muziek', 'Titanic Rising', 'Weyes Blood', 4, 'Klinkt als een film uit de jaren 70 die nooit gemaakt is. Perfect om bij te tekenen.', 80),
    ],
  },
  {
    id: 'fake-milan',
    avatarInterests: [{ category: 'muziek', musicMood: 'energy' }, { category: 'muziek', musicMood: 'calm' }],
    name: 'Milan Janssens',
    handle: 'milanj',
    bio: { nl: 'Vinyl verzamelaar · Gent', en: 'Vinyl collector · Ghent' },
    followsYou: false,
    followedAtStart: true,
    followerCount: 512,
    followingCount: 301,
    posts: [
      post('fake-milan', 'muziek', 'Kind of Blue', 'Miles Davis', 5, 'Mijn vader draaide dit elke zondag. Nu draai ik het elke zondag. Tijdloos.', 9, [
        reply('r-milan-1', 'fake-lotte', 'Lotte Claes', 'So What blijft de beste opener ooit.', 8),
      ]),
      post('fake-milan', 'muziek', 'Multitude', 'Stromae', 4, 'Santé live meezingen in het Sportpaleis was een van de beste avonden van mijn leven.', 40),
      post('fake-milan', 'films', 'The Bear', 'Christopher Storer', 5, 'Stressvolste tv ooit en ik kan niet stoppen. “Yes, chef!”', 100),
    ],
  },
  {
    id: 'fake-lotte',
    avatarInterests: [{ category: 'muziek', musicMood: 'calm' }, { category: 'muziek', musicMood: 'dreamy' }],
    name: 'Lotte Claes',
    handle: 'lotteclaes',
    bio: { nl: 'Murakami, matcha en lange treinritten.', en: 'Murakami, matcha and long train rides.' },
    followsYou: true,
    followedAtStart: false,
    followerCount: 158,
    followingCount: 160,
    posts: [
      post('fake-lotte', 'boeken', 'Norwegian Wood', 'Haruki Murakami', 4, 'Melancholisch op de mooiste manier. Lees het in de herfst, met regen tegen het raam.', 20),
      post('fake-lotte', 'films', 'Spirited Away', 'Hayao Miyazaki', 5, 'Elke keer zie ik iets nieuws. De treinscène op het water is pure magie.', 70),
    ],
  },
  {
    id: 'fake-sem',
    avatarInterests: [{ category: 'muziek', musicMood: 'dark' }, { category: 'muziek', musicMood: 'energy' }],
    name: 'Sem Willems',
    handle: 'semw',
    bio: { nl: 'Series bingen is ook cardio.', en: 'Binge-watching counts as cardio.' },
    followsYou: false,
    followedAtStart: false,
    followerCount: 76,
    followingCount: 210,
    posts: [
      post('fake-sem', 'films', 'Severance', 'Dan Erickson', 5, 'Dat einde van seizoen 1. Ik heb letterlijk naar mijn scherm geroepen.', 15),
      post('fake-sem', 'films', 'Dark', 'Baran bo Odar & Jantje Friese', 4, 'Je hebt een notitieboekje nodig om alles te volgen, maar het is het zo waard.', 120),
    ],
  },
  {
    id: 'fake-amira',
    avatarInterests: [{ category: 'muziek', musicMood: 'love' }, { category: 'muziek', musicMood: 'melancholy' }],
    name: 'Amira El Idrissi',
    handle: 'amira.reads',
    bio: { nl: 'Mythologie, poëzie en te veel thee.', en: 'Mythology, poetry and too much tea.' },
    followsYou: true,
    followedAtStart: true,
    followerCount: 640,
    followingCount: 98,
    posts: [
      post('fake-amira', 'boeken', 'Circe', 'Madeline Miller', 5, 'Een heks die eindelijk haar eigen verhaal mag vertellen. Ik heb er tranen bij gelaten.', 1, [
        reply('r-amira-1', 'fake-noor', 'Noor Peeters', 'Volgende boekenclub-boek? 👀', 1),
      ]),
      post('fake-amira', 'muziek', 'Blonde', 'Frank Ocean', 5, 'Self Control om middernacht in de auto. Meer hoef ik niet te zeggen.', 60),
    ],
  },
  {
    id: 'fake-wout',
    avatarInterests: [{ category: 'muziek', musicMood: 'dark' }, { category: 'muziek', musicMood: 'melancholy' }],
    name: 'Wout Vermeulen',
    handle: 'woutv',
    bio: { nl: 'Gitaar, games en goede films.', en: 'Guitar, games and good films.' },
    followsYou: false,
    followedAtStart: false,
    followerCount: 45,
    followingCount: 67,
    posts: [
      post('fake-wout', 'muziek', 'In Rainbows', 'Radiohead', 5, 'Weird Fishes is het mooiste nummer dat ooit gemaakt is. Fight me.', 26),
    ],
  },
];

// Demo profiles are music-only; keep their original IDs for existing follows and replies.
const DEMO_TRACKS = [
  ['Bags', 'Clairo'], ['Nude', 'Radiohead'], ['Sunset', 'Caroline Polachek'], ['Nights', 'Frank Ocean'],
  ['Moon Song', 'Phoebe Bridgers'], ['Everything In Its Right Place', 'Radiohead'], ['Pink + White', 'Frank Ocean'], ['Dreams', 'Fleetwood Mac'],
];
export const FAKE_PEOPLE: Person[] = DEMO_PEOPLE.map((person, index) => {
  const music = person.posts.filter((item) => item.category === 'muziek');
  const [title, artist] = DEMO_TRACKS[index];
  return { ...person,
    bio: { nl: `${artist} op repeat. Altijd op zoek naar nieuwe muziek.`, en: `${artist} on repeat. Always looking for new music.` },
    posts: music.length ? music : [{ ...post(person.id, 'muziek', title, artist, 5, 'Dit nummer blijft op repeat staan.', 4 + index), musicMood: index % 2 ? 'dreamy' : 'calm' }],
  };
});

export function findPerson(id: string) {
  return FAKE_PEOPLE.find((person) => person.id === id);
}
