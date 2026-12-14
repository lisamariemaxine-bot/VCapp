import type { Interest } from '@/constants/categories';
import { MUSIC_MOODS } from '@/constants/music-moods';
import { musicGradient, musicMoodOf } from '@/utils/music-gradient';

import { ColorFlow } from './color-flow';

type Props = {
  item: Pick<Interest, 'category'> & Partial<Pick<Interest, 'title' | 'comment' | 'musicMood'>>;
  borderRadius: number;
};

/** The same drifting color treatment as the categories, in the chosen song palette. */
export function MusicColorFlow({ item, borderRadius }: Props) {
  const gradient = musicGradient(item, true);
  if (!gradient) return null;
  const palette = MUSIC_MOODS[musicMoodOf(item)];
  return (
    <ColorFlow
      paper={gradient.backgroundColor}
      aura={gradient.backgroundImage}
      flow={[palette.dominant, palette.accent]}
      borderRadius={borderRadius}
      motionScale={0.45}
      speed={5.5}
      animateBase
    />
  );
}
