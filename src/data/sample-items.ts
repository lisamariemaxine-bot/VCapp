/**
 * Sample data while there is no API yet.
 * Only `searchCatalog` in ./catalog.ts reads this file, so it can be deleted
 * once that function talks to Spotify, Google Books and TMDB.
 */
import type { Category } from '@/constants/categories';

type SampleItem = { id: string; title: string; name: string };

export const SAMPLE_ITEMS: Record<Category, SampleItem[]> = {
  // Albums with their artist
  muziek: [
    { id: 'muziek-blonde', title: 'Blonde', name: 'Frank Ocean' },
    { id: 'muziek-rumours', title: 'Rumours', name: 'Fleetwood Mac' },
    { id: 'muziek-homogenic', title: 'Homogenic', name: 'Björk' },
    { id: 'muziek-to-pimp-a-butterfly', title: 'To Pimp a Butterfly', name: 'Kendrick Lamar' },
    { id: 'muziek-currents', title: 'Currents', name: 'Tame Impala' },
    { id: 'muziek-motomami', title: 'Motomami', name: 'Rosalía' },
    { id: 'muziek-random-access-memories', title: 'Random Access Memories', name: 'Daft Punk' },
    { id: 'muziek-in-rainbows', title: 'In Rainbows', name: 'Radiohead' },
    { id: 'muziek-titanic-rising', title: 'Titanic Rising', name: 'Weyes Blood' },
    { id: 'muziek-kind-of-blue', title: 'Kind of Blue', name: 'Miles Davis' },
    { id: 'muziek-multitude', title: 'Multitude', name: 'Stromae' },
    { id: 'muziek-brat', title: 'Brat', name: 'Charli xcx' },
  ],

  // Books with their author
  boeken: [
    { id: 'boeken-het-smelt', title: 'Het smelt', name: 'Lize Spit' },
    { id: 'boeken-het-verdriet-van-belgie', title: 'Het verdriet van België', name: 'Hugo Claus' },
    { id: 'boeken-norwegian-wood', title: 'Norwegian Wood', name: 'Haruki Murakami' },
    { id: 'boeken-the-bell-jar', title: 'The Bell Jar', name: 'Sylvia Plath' },
    { id: 'boeken-normal-people', title: 'Normal People', name: 'Sally Rooney' },
    { id: 'boeken-klara-and-the-sun', title: 'Klara and the Sun', name: 'Kazuo Ishiguro' },
    { id: 'boeken-de-avonden', title: 'De avonden', name: 'Gerard Reve' },
    { id: 'boeken-circe', title: 'Circe', name: 'Madeline Miller' },
    { id: 'boeken-tomorrow', title: 'Tomorrow, and Tomorrow, and Tomorrow', name: 'Gabrielle Zevin' },
    { id: 'boeken-ways-of-seeing', title: 'Ways of Seeing', name: 'John Berger' },
    { id: 'boeken-interaction-of-color', title: 'Interaction of Color', name: 'Josef Albers' },
    { id: 'boeken-grid-systems', title: 'Grid Systems in Graphic Design', name: 'Josef Müller-Brockmann' },
  ],

  // Films and series with their director or creator
  films: [
    { id: 'films-close', title: 'Close', name: 'Lukas Dhont' },
    { id: 'films-lost-in-translation', title: 'Lost in Translation', name: 'Sofia Coppola' },
    { id: 'films-in-the-mood-for-love', title: 'In the Mood for Love', name: 'Wong Kar-wai' },
    { id: 'films-spirited-away', title: 'Spirited Away', name: 'Hayao Miyazaki' },
    { id: 'films-past-lives', title: 'Past Lives', name: 'Celine Song' },
    { id: 'films-amelie', title: 'Amélie', name: 'Jean-Pierre Jeunet' },
    { id: 'films-fleabag', title: 'Fleabag', name: 'Phoebe Waller-Bridge' },
    { id: 'films-severance', title: 'Severance', name: 'Dan Erickson' },
    { id: 'films-the-bear', title: 'The Bear', name: 'Christopher Storer' },
    { id: 'films-succession', title: 'Succession', name: 'Jesse Armstrong' },
    { id: 'films-dark', title: 'Dark', name: 'Baran bo Odar & Jantje Friese' },
    { id: 'films-everything-everywhere', title: 'Everything Everywhere All at Once', name: 'Daniel Kwan & Daniel Scheinert' },
  ],
};
