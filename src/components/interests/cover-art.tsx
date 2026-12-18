import { Image } from 'expo-image';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { categoryInfo, type Category } from '@/constants/categories';
import { colors, musicArt, shelfStyles } from '@/constants/moodboard';

import { Orb } from './orb';

type Props = {
  category: Category;
  title: string;
  /** A real cover image (album art from Spotify). Without it the app draws its own artwork. */
  artwork?: string;
  /** Width in points. Covers are 2:3 portrait, records are round. */
  width: number;
  /** Adds a soft coloured glow underneath, for the large detail view. */
  glow?: boolean;
  style?: StyleProp<ViewStyle>;
};

/**
 * Placeholder artwork until real images come from an API:
 * a round record with a soft blurred sphere for music, and a portrait cover for books and films & series.
 * Each category keeps its own palette; the title fixes the cover's orientation.
 */
export function CoverArt({ category, title, artwork, width, glow = false, style }: Props) {
  const color = shelfStyles[category].color;
  const round = category === 'muziek' ? false : categoryInfo(category).shape === 'circle';
  const height = category === 'muziek' || round ? width : Math.round(width * 1.5);
  const borderRadius = round ? width / 2 : Math.max(3, Math.round(width * 0.12));
  const detailed = width >= 56; // tiny thumbnails skip the fine details
  const glowColor = category === 'muziek' ? '#F06A35' : color; // music glows in the sphere's orange

  return (
    <View
      aria-hidden
      style={[{ width, height, borderRadius }, glow && { boxShadow: `0px 28px 56px -24px ${glowColor}` }, style]}>
      <View style={[styles.art, { borderRadius }]}>
        {category === 'muziek' ? (
          <View style={[styles.fill, styles.music]} />
        ) : (
          <Orb
            color={color}
            radius={borderRadius}
            seed={`${category}:${title}`}
            style={styles.fill}
          />
        )}
        {artwork ? (
          <Image source={{ uri: artwork }} contentFit="cover" transition={150} style={styles.fill} />
        ) : null}
        {/* Real album art on a round record gets a spindle hole, so it still reads as vinyl. */}
        {round && detailed && (artwork || category !== 'muziek') && <RecordDetails width={width} />}
        {category === 'boeken' && detailed && <View style={styles.spine} />}
      </View>
    </View>
  );
}

// Faint groove, label and spindle hole, so the circle reads as a vinyl record.
function RecordDetails({ width }: { width: number }) {
  return (
    <>
      <View style={[styles.centered, ring(width * 0.72), styles.groove]} />
      <View style={[styles.centered, ring(width * 0.3), styles.label]} />
      <View style={[styles.centered, ring(Math.max(4, width * 0.06)), styles.hole]} />
    </>
  );
}

function ring(size: number): ViewStyle {
  return { width: size, height: size, borderRadius: size / 2, marginLeft: -size / 2, marginTop: -size / 2 };
}

const styles = StyleSheet.create({
  art: {
    flex: 1,
    overflow: 'hidden',
  },
  fill: {
    ...StyleSheet.absoluteFill,
  },
  // Music is the soft blurred sphere instead of a flat colour.
  music: {
    backgroundColor: musicArt.paper,
    backgroundImage: musicArt.aura,
  },
  centered: {
    position: 'absolute',
    left: '50%',
    top: '50%',
  },
  groove: {
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
  },
  label: {
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
  hole: {
    backgroundColor: colors.paper,
  },
  // A subtle edge differentiates the spine without adding a gradient.
  spine: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: '8%',
    borderRightWidth: 1,
    borderRightColor: 'rgba(0, 0, 0, 0.12)',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
});
