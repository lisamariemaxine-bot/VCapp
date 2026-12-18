import type { Interest } from '@/constants/categories';
import { bookArt, filmArt } from '@/constants/moodboard';
import { MUSIC_MOODS } from '@/constants/music-moods';
import { musicMoodOf } from '@/utils/music-gradient';

export type AvatarInterests = readonly (Pick<Interest, 'category'> & Partial<Pick<Interest, 'title' | 'comment' | 'musicMood'>>)[];

/** Each musical mood contributes only its dominant color, never its entire gradient. */
export function avatarPalette(items: AvatarInterests) {
  const groups = new Map<string, { key: string; color: string; count: number }>();
  const source: AvatarInterests = items.length ? items : [{ category: 'muziek', musicMood: 'love' }, { category: 'muziek', musicMood: 'dreamy' }, { category: 'muziek', musicMood: 'calm' }];
  for (const item of source) {
    const mood = musicMoodOf(item);
    const key = item.category === 'muziek' ? `muziek:${mood}` : item.category;
    const color = item.category === 'muziek' ? MUSIC_MOODS[mood].dominant : item.category === 'boeken' ? bookArt.paper : filmArt.paper;
    const previous = groups.get(key);
    groups.set(key, { key, color, count: (previous?.count ?? 0) + 1 });
  }
  return [...groups.values()].sort((a, b) => a.key.localeCompare(b.key)).map(({ key, color, count }) => ({ key, color, weight: count / source.length }));
}

export function avatarGradient(items: AvatarInterests) {
  const palette = avatarPalette(items);
  const dominant = [...palette].sort((a, b) => b.weight - a.weight)[0];
  // Give each color an opaque core and a short soft edge so the hues stay distinct.
  const clouds = palette.map(({ color, weight }, index) => {
    const angle = (index / palette.length) * Math.PI * 2 - Math.PI / 2;
    const x = (50 + Math.cos(angle) * 32).toFixed(1);
    const y = (50 + Math.sin(angle) * 32).toFixed(1);
    const radius = (24 + Math.sqrt(weight) * 38).toFixed(1);
    return {
      weight,
      gradient: `radial-gradient(ellipse ${radius}% ${radius}% at ${x}% ${y}%, ${color}FF 0%, ${color}FF 55%, ${color}CC 70%, ${color}00 100%)`,
    };
  });
  // Smaller accents sit on top so they remain visible over the dominant base color.
  clouds.sort((a, b) => a.weight - b.weight);
  return {
    backgroundColor: dominant.color,
    backgroundImage: [
      'radial-gradient(ellipse at 30% 20%, #FFFFFF26 0%, #FFFFFF00 45%)',
      ...clouds.map(({ gradient }) => gradient),
    ].join(', '),
  };
}
