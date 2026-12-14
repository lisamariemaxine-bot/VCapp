/**
 * Design tokens from the moodboard:
 * - Helvetica in light, regular and bold, with oblique (italic) accents
 * - lowercase labels, lots of white space
 * - soft light-grey surfaces with frosted white "glass" cards and pills
 * - large corner radii and very soft shadows
 * - soft ambient color clouds and vivid, randomized solid accent colors
 *
 * Gradients use the CSS `backgroundImage` syntax. React Native 0.88 draws them on
 * iOS and Android, and react-native-web passes them straight to the browser.
 */
import { Platform } from 'react-native';

import type { Category } from './categories';

// Helvetica Neue ships with iOS and macOS. Android has no Helvetica, so it uses its system sans-serif.
export const font = Platform.select({
  ios: 'Helvetica Neue',
  android: 'sans-serif',
  default: '"Helvetica Neue", Helvetica, Arial, sans-serif',
});

export const colors = {
  paper: '#EFEFED', // page background
  ink: '#111111', // main text and active pills
  inkSoft: '#66666B', // secondary text (readable on paper and glass)
  inkHint: '#7C7C82', // placeholders
  glass: 'rgba(255, 255, 255, 0.58)', // frosted cards
  glassStrong: 'rgba(255, 255, 255, 0.9)', // search field, sheets
  glassEdge: 'rgba(255, 255, 255, 0.85)', // thin highlight border on glass
  sheet: '#FCFCFB', // solid white for windows on top of busy content
  line: 'rgba(17, 17, 17, 0.08)', // hairlines
  danger: '#C8363B',
  dangerSoft: 'rgba(200, 54, 59, 0.09)',
};

export const radius = {
  card: 32,
  pill: 999,
};

export const shadow = {
  soft: '0px 18px 40px -22px rgba(17, 17, 17, 0.22)',
  lifted: '0px 30px 70px -30px rgba(17, 17, 17, 0.35)',
};

// Soft colour clouds behind the whole screen (peach top right, lilac left, blue bottom).
// Stronger than the moodboard's faint wash: deeper colours, bigger clouds, and a middle stop
// so each colour holds longer before it fades out.
export const aura = [
  'radial-gradient(ellipse 90% 55% at 100% 0%, #FF9A6EE6 0%, #FF9A6E80 45%, #FF9A6E00 100%)',
  'radial-gradient(ellipse 75% 50% at 0% 34%, #B79CFFCC 0%, #B79CFF66 45%, #B79CFF00 100%)',
  'radial-gradient(ellipse 90% 55% at 90% 100%, #7FBDFFCC 0%, #7FBDFF66 45%, #7FBDFF00 100%)',
].join(', ');

// The round "agent" orb from the moodboard, used as profile avatar.
export const orb = {
  color: '#4A7BC8',
};

/** A fixed number for a title (FNV-1a hash of the lowercase title), so its look never changes. */
export function hashTitle(title: string): number {
  let hash = 2166136261;
  for (const character of title.trim().toLowerCase()) {
    hash ^= character.codePointAt(0) ?? 0;
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function coverOrientationFor(title: string) {
  const variant = hashTitle(title) & 3;
  return { flipX: variant % 2 === 1, flipY: variant >= 2 };
}

export type ShelfStyle = {
  /** See-through colour of the frosted bar; the covers behind it shine through. */
  tint: string;
  /** Seeded colors are used for each profile tile and category cover. */
  color: string;
};

/** Each collection card gets its own bar colour and sticker. */
export const shelfStyles: Record<Category, ShelfStyle> = {
  muziek: {
    tint: 'rgba(183, 163, 245, 0.6)',
    color: '#A9FCBF',
  },
  boeken: {
    tint: 'rgba(245, 170, 142, 0.6)',
    color: '#FFE83A',
  },
  films: {
    tint: 'rgba(160, 192, 252, 0.6)',
    color: '#6847C8',
  },
};

/**
 * Music artwork: a blurred glowing orb zoomed in until it fills the whole shape, edge to edge.
 * Orange in the centre, golden lower left, red-pink upper right, deep purple on the right and
 * lower right, a small violet spot on the left edge, lilac along the top and peach along the
 * bottom. Lit from the lower left. Layers are listed top first and all fade out softly.
 */
export const musicArt = {
  /** The centre colour; it shows wherever no other layer reaches. */
  paper: '#F06A35',
  /** Soft spots that slowly drift over the gradient on the profile tile. */
  flow: ['#F9A23F', '#E0384F', '#5E3A9E'],
  aura: [
    // small violet spot on the left edge, slightly above the middle
    'radial-gradient(ellipse 15% 19% at 2% 40%, #9A47D4CC 0%, #9A47D466 40%, #9A47D424 70%, #9A47D400 100%)',
    // faint lilac-pink along the top, blending into the red
    'radial-gradient(ellipse 70% 30% at 38% 0%, #E7A8F2A6 0%, #E7A8F266 40%, #E7A8F224 70%, #E7A8F200 100%)',
    // soft peach along the bottom, blending into the yellow-orange
    'radial-gradient(ellipse 72% 30% at 34% 100%, #F8D9B8CC 0%, #F8D9B866 40%, #F8D9B824 70%, #F8D9B800 100%)',
    // deep purple on the right side and lower right corner
    'radial-gradient(ellipse 70% 85% at 100% 80%, #5E3A9EFF 0%, #5E3A9EC4 22%, #5E3A9E85 44%, #5E3A9E47 64%, #5E3A9E1A 82%, #5E3A9E00 100%)',
    // red-pink in the upper right corner
    'radial-gradient(ellipse 78% 72% at 100% 0%, #E0384FFF 0%, #E0384FC4 22%, #E0384F85 44%, #E0384F47 64%, #E0384F1A 82%, #E0384F00 100%)',
    // golden yellow-orange in the lower left corner, where the light comes from
    'radial-gradient(ellipse 82% 78% at 0% 100%, #F9A23FFF 0%, #F9A23FC4 22%, #F9A23F85 44%, #F9A23F47 64%, #F9A23F1A 82%, #F9A23F00 100%)',
    // a little extra glow in the warm centre
    'radial-gradient(ellipse 48% 48% at 42% 50%, #FF7A40B3 0%, #FF7A4066 40%, #FF7A4024 70%, #FF7A4000 100%)',
  ].join(', '),
};

/**
 * Book artwork, the green-and-purple sister of the music orb. Built the other way round:
 * lit from the upper right in fresh mint and leaf green, sinking into deep violet in the
 * lower left, with a soft lavender band across the middle and a dark forest-green corner
 * on the lower right. Layers are listed top first and all fade out softly.
 */
export const bookArt = {
  /** The centre colour; it shows wherever no other layer reaches. */
  paper: '#5FA36A',
  flow: ['#9BE8B4', '#8A4FC8', '#C9A8F0'],
  /** The count sits lower left, on the deep violet, so it is white there. */
  ink: '#FFFFFF',
  aura: [
    // small bright lime spot on the top edge, left of centre
    'radial-gradient(ellipse 18% 16% at 30% 0%, #D4F27ACC 0%, #D4F27A66 40%, #D4F27A24 70%, #D4F27A00 100%)',
    // soft lavender band through the middle, where green and purple meet
    'radial-gradient(ellipse 60% 26% at 45% 58%, #C9A8F0B3 0%, #C9A8F066 40%, #C9A8F024 70%, #C9A8F000 100%)',
    // dark forest green in the lower right corner
    'radial-gradient(ellipse 60% 60% at 100% 100%, #1F5C3EFF 0%, #1F5C3EC4 22%, #1F5C3E85 44%, #1F5C3E47 64%, #1F5C3E1A 82%, #1F5C3E00 100%)',
    // deep violet in the lower left, the shadow side
    'radial-gradient(ellipse 80% 85% at 0% 100%, #4B2A8CFF 0%, #4B2A8CC4 22%, #4B2A8C85 44%, #4B2A8C47 64%, #4B2A8C1A 82%, #4B2A8C00 100%)',
    // plum along the left edge, up towards the top
    'radial-gradient(ellipse 40% 70% at 0% 25%, #8A4FC8D9 0%, #8A4FC880 40%, #8A4FC82E 70%, #8A4FC800 100%)',
    // fresh mint in the upper right corner, where the light comes from
    'radial-gradient(ellipse 82% 78% at 100% 0%, #9BE8B4FF 0%, #9BE8B4C4 22%, #9BE8B485 44%, #9BE8B447 64%, #9BE8B41A 82%, #9BE8B400 100%)',
    // a little extra glow of leaf green in the centre
    'radial-gradient(ellipse 48% 48% at 58% 42%, #6CC57CB3 0%, #6CC57C66 40%, #6CC57C24 70%, #6CC57C00 100%)',
  ].join(', '),
};

/**
 * Films & series artwork, the pink, yellow and neon-blue sibling of music and books. Built like a
 * spotlight on a screen: a bright butter-yellow beam from the top left, an almost fluorescent
 * pale blue glowing in the upper right, warm peach in the middle, hot pink spreading from the
 * right and a deeper magenta along the bottom right.
 * The lower left stays light pink, so the dark count on the tile is easy to read.
 * Layers are listed top first and all fade out softly.
 */
export const filmArt = {
  /** The centre colour; it shows wherever no other layer reaches. */
  paper: '#F7A1B8',
  flow: ['#FFD84D', '#FF5FA2', '#7DF9FF'],
  aura: [
    // small icy-white flare in the upper right, like a lens flare
    'radial-gradient(ellipse 16% 14% at 86% 14%, #E8FFFFE6 0%, #E8FFFF80 40%, #E8FFFF2E 70%, #E8FFFF00 100%)',
    // almost fluorescent pale blue glowing in the upper right
    'radial-gradient(ellipse 58% 52% at 88% 18%, #7DF9FFFF 0%, #7DF9FFC4 22%, #7DF9FF85 44%, #7DF9FF47 64%, #7DF9FF1A 82%, #7DF9FF00 100%)',
    // soft blush along the bottom left, behind the count
    'radial-gradient(ellipse 70% 40% at 10% 100%, #FFD1DCD9 0%, #FFD1DC80 40%, #FFD1DC2E 70%, #FFD1DC00 100%)',
    // deep magenta in the lower right corner
    'radial-gradient(ellipse 62% 60% at 100% 100%, #D62A7AFF 0%, #D62A7AC4 22%, #D62A7A85 44%, #D62A7A47 64%, #D62A7A1A 82%, #D62A7A00 100%)',
    // hot pink spreading in from the right edge
    'radial-gradient(ellipse 70% 90% at 100% 55%, #FF5FA2E6 0%, #FF5FA2AD 22%, #FF5FA275 44%, #FF5FA23D 64%, #FF5FA214 82%, #FF5FA200 100%)',
    // butter-yellow beam from the top left, where the light comes from
    'radial-gradient(ellipse 85% 75% at 0% 0%, #FFD84DFF 0%, #FFD84DC4 22%, #FFD84D85 44%, #FFD84D47 64%, #FFD84D1A 82%, #FFD84D00 100%)',
    // a little extra glow of warm peach in the centre
    'radial-gradient(ellipse 50% 45% at 45% 52%, #FFB38AB3 0%, #FFB38A66 40%, #FFB38A24 70%, #FFB38A00 100%)',
  ].join(', '),
};

/** Glassy highlight across the top half of a frosted bar. */
export const glassSheen =
  'linear-gradient(180deg, rgba(255, 255, 255, 0.5) 0%, rgba(255, 255, 255, 0.16) 46%, rgba(255, 255, 255, 0) 54%)';
