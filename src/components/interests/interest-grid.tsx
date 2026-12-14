import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import type { Interest } from '@/constants/categories';
import { colors, radius, shadow } from '@/constants/moodboard';

import { CoverArt } from './cover-art';
import { MoodText } from './mood-text';

/** Horizontal space between tiles; the profile screen uses it to size the tiles. */
export const TILE_GAP = 14;

type Props = {
  items: Interest[];
  tileWidth: number;
  padding: number;
  onOpen: (item: Interest) => void;
};

/** Everything in one category on a frosted card, with the title and name under each placeholder. */
export function InterestGrid({ items, tileWidth, padding, onOpen }: Props) {
  return (
    <View style={[styles.card, { padding }]}>
      {items.map((item) => (
        <InterestTile key={item.id} item={item} width={tileWidth} onPress={() => onOpen(item)} />
      ))}
    </View>
  );
}

type TileProps = { item: Interest; width: number; onPress: () => void };

function InterestTile({ item, width, onPress }: TileProps) {
  return (
    <Animated.View entering={FadeIn.duration(260)} style={{ width }}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${item.title} van ${item.name}. Open details`}
        style={({ pressed }) => [styles.tile, pressed && styles.pressed]}>
        <CoverArt category={item.category} title={item.title} artwork={item.artwork} width={width} />
        <View style={styles.tileText}>
          <MoodText variant="item" numberOfLines={2}>
            {item.title}
          </MoodText>
          <MoodText variant="small" tone="soft" numberOfLines={1}>
            {item.name}
          </MoodText>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: TILE_GAP,
    rowGap: 22,
    borderRadius: radius.card,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.glassEdge,
    boxShadow: shadow.soft,
  },
  tile: {
    gap: 10,
  },
  tileText: {
    gap: 2,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.97 }],
  },
});
