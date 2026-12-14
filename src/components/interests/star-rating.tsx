import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { colors } from '@/constants/moodboard';
import { useLanguage } from '@/hooks/use-language';

export const MAX_STARS = 5;

// A four-pointed star: points up, down, left and right, with the top and bottom points
// stretched further apart than the side points. The sides curve inwards towards the centre.
const STAR_PATH = 'M10 0 Q11.4 12.6 20 14 Q11.4 15.4 10 28 Q8.6 15.4 0 14 Q8.6 12.6 10 0 Z';
const STAR_RATIO = 28 / 20; // height / width of the shape above

/** One star, filled or as an outline. */
export function Star({ filled, size = 22 }: { filled: boolean; size?: number }) {
  return (
    <Svg width={size} height={size * STAR_RATIO} viewBox="-1 -1 22 30" aria-hidden>
      <Path
        d={STAR_PATH}
        fill={filled ? colors.ink : 'transparent'}
        stroke={colors.ink}
        strokeWidth={filled ? 0 : 1.2}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** A score out of four stars, read-only. */
export function StarRating({ value, size = 16 }: { value: number; size?: number }) {
  const { t } = useLanguage();
  return (
    <View
      style={styles.row}
      accessible
      accessibilityRole="image"
      accessibilityLabel={t('rating.label', { count: value, max: MAX_STARS })}>
      {Array.from({ length: MAX_STARS }, (_, index) => (
        <Star key={index} filled={index < value} size={size} />
      ))}
    </View>
  );
}

/** Four tappable stars for giving a score. */
export function StarPicker({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  const { t } = useLanguage();
  return (
    <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel={t('rating.pick')}>
      {Array.from({ length: MAX_STARS }, (_, index) => {
        const stars = index + 1;
        return (
          <Pressable
            key={stars}
            onPress={() => onChange(stars)}
            accessibilityRole="radio"
            aria-checked={value === stars}
            accessibilityLabel={t('rating.label', { count: stars, max: MAX_STARS })}
            hitSlop={4}
            style={({ pressed }) => [styles.pick, pressed && styles.pressed]}>
            <Star filled={stars <= value} size={26} />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pick: {
    minWidth: 44,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    transform: [{ scale: 0.9 }],
  },
});
