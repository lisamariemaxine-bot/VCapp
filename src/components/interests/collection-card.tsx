import { useEffect, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import type { CategoryInfo, Interest } from '@/constants/categories';
import { colors, glassSheen, hashTitle, radius, shadow, shelfStyles } from '@/constants/moodboard';
import { useLanguage } from '@/hooks/use-language';

import { CoverArt } from './cover-art';
import { SearchLauncher } from './interest-search';
import { MoodText } from './mood-text';

const TOP_ROOM = 18; // room above the covers for their tilt and lift
const BUTTON_SIZE = 44;
const BUTTON_GAP = 8;

type Props = {
  category: CategoryInfo;
  /** Items in this category, newest first. */
  items: Interest[];
  /** Width inside the card's padding. */
  width: number;
  padding: number;
  /** The +: opens the search page in this category. */
  onSearch: () => void;
  onOpen: (item: Interest) => void;
  /** Shows every item of this category. Left out when that list is already on screen. */
  onShowAll?: () => void;
};

/**
 * One collection, like the library app on the moodboard: the newest covers stick out from behind
 * a frosted bar, and new items slide up behind it. The + on the bar opens the search page for this category.
 */
export function CollectionCard({
  category,
  items,
  width,
  padding,
  onSearch,
  onOpen,
  onShowAll,
}: Props) {
  const { language, t } = useLanguage();
  const theme = shelfStyles[category.id];
  const shelf = shelfLayout(category.shape === 'circle', width);
  const shown = items.slice(0, shelf.maxCovers);
  const offsets = fanOffsets(shown.length);
  const buttonCount = onShowAll ? 2 : 1;

  return (
    <View style={[styles.card, { padding }]}>
      <View style={{ height: shelf.stageHeight }}>
        {shown.length === 0
          ? fanOffsets(3).map((offset, index) => (
              <View
                key={index}
                aria-hidden
                style={[styles.ghost, coverFrame(shelf, width, offset), { transform: [{ rotate: `${GHOST_TILT[index]}deg` }] }]}
              />
            ))
          : shown.map((item, index) => (
              <ShelfCover
                key={item.id}
                item={item}
                shelf={shelf}
                left={coverFrame(shelf, width, offsets[index]).left}
                zIndex={shown.length - index}
                onPress={() => onOpen(item)}
              />
            ))}

        <View style={[styles.bar, { top: shelf.barTop, height: shelf.barHeight, backgroundColor: theme.tint }]}>
          <View
            style={[
              styles.buttons,
              { top: (shelf.barHeight - (buttonCount * BUTTON_SIZE + (buttonCount - 1) * BUTTON_GAP)) / 2 },
            ]}>
            <RoundButton label={t('collection.add', { category: category.label[language] })} onPress={onSearch}>
              <PlusGlyph />
            </RoundButton>
            {onShowAll && (
              <RoundButton label={t('collection.viewAll', { category: category.label[language] })} onPress={onShowAll}>
                <DotsGlyph />
              </RoundButton>
            )}
          </View>
        </View>
      </View>

      <View style={styles.caption}>
        <View style={styles.titleRow}>
          <MoodText variant="heading" accessibilityRole="header">
            {category.label[language]}
          </MoodText>
          <View style={styles.count}>
            <MoodText variant="caption">{items.length}</MoodText>
          </View>
        </View>
        <MoodText variant="small" tone="soft" numberOfLines={1} style={styles.summary}>
          {items.length === 0 ? category.emptyText[language] : items.map((item) => item.title).join(' · ')}
        </MoodText>
      </View>

      {/* Same as the +: opens the search page in this category. */}
      <SearchLauncher compact hint={category.searchHint[language]} onPress={onSearch} />
    </View>
  );
}

type Shelf = {
  round: boolean;
  coverWidth: number;
  coverHeight: number;
  /** Horizontal distance between neighbouring covers (they overlap). */
  step: number;
  maxCovers: number;
  barTop: number;
  barHeight: number;
  stageHeight: number;
};

// Sizes for the covers and the bar, scaled to the card width.
function shelfLayout(round: boolean, width: number): Shelf {
  const coverWidth = Math.round(clamp(width * (round ? 0.29 : 0.25), round ? 84 : 72, round ? 132 : 116));
  const coverHeight = round ? coverWidth : Math.round(coverWidth * 1.5);
  const step = Math.round(coverWidth * (round ? 0.56 : 0.62));
  const maxCovers = clamp(Math.floor((width * 0.86 - coverWidth) / step) + 1, 3, 7);
  const peek = Math.round(coverHeight * (round ? 0.58 : 0.46)); // the part above the bar
  const barHeight = width >= 560 ? 132 : 120;
  const barTop = TOP_ROOM + peek;
  return { round, coverWidth, coverHeight, step, maxCovers, barTop, barHeight, stageHeight: barTop + barHeight };
}

// Where each cover goes, in steps from the middle: the newest in the middle, older ones fanning outwards.
function fanOffsets(count: number): number[] {
  const middle = (count - 1) / 2;
  const slots = Array.from({ length: count }, (_, slot) => slot);
  slots.sort((a, b) => Math.abs(a - middle) - Math.abs(b - middle) || a - b);
  return slots.map((slot) => slot - middle);
}

function coverFrame(shelf: Shelf, width: number, offset: number) {
  return {
    left: Math.round(width / 2 + offset * shelf.step - shelf.coverWidth / 2),
    top: TOP_ROOM,
    width: shelf.coverWidth,
    height: shelf.coverHeight,
    borderRadius: shelf.round ? shelf.coverWidth / 2 : Math.max(3, Math.round(shelf.coverWidth * 0.12)),
  };
}

// A small fixed tilt and height per title, so the covers look placed by hand.
function scatter(title: string) {
  const seed = hashTitle(title);
  return { tilt: (seed % 13) - 6, lift: (Math.floor(seed / 13) % 5) * 3 - 6 };
}

const GHOST_TILT = [-3, 5, -6];

type CoverProps = { item: Interest; shelf: Shelf; left: number; zIndex: number; onPress: () => void };

// One cover behind the bar. A newly added cover rises up from behind the bar.
function ShelfCover({ item, shelf, left, zIndex, onPress }: CoverProps) {
  const { tilt, lift } = scatter(item.title);
  const rise = useRiseIn();
  return (
    <Animated.View style={[styles.cover, { left, top: TOP_ROOM + lift, zIndex }, rise]}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${item.title} van ${item.name}. Open details`}
        style={({ pressed }) => ({ transform: [{ rotate: `${tilt}deg` }, { scale: pressed ? 0.96 : 1 }] })}>
        <CoverArt category={item.category} title={item.title} artwork={item.artwork} width={shelf.coverWidth} style={styles.coverShadow} />
      </Pressable>
    </Animated.View>
  );
}

// Slides a cover up and fades it in when it first appears. This is a plain animated style rather
// than a Reanimated layout animation: on the web those misplace covers when the page scrolls.
function useRiseIn() {
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.set(withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) }));
  }, [progress]);
  return useAnimatedStyle(() => ({
    opacity: progress.get(),
    transform: [{ translateY: (1 - progress.get()) * 70 }],
  }));
}

type RoundButtonProps = { label: string; onPress: () => void; children: ReactNode };

function RoundButton({ label, onPress, children }: RoundButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.round, pressed && styles.pressed]}>
      {children}
    </Pressable>
  );
}

// A plus drawn with two bars; it turns into a cross while the search is open.
function PlusGlyph() {
  const color = { backgroundColor: colors.ink };
  return (
    <View style={styles.plus}>
      <View style={[styles.plusBar, color]} />
      <View style={[styles.plusBar, styles.plusBarUpright, color]} />
    </View>
  );
}

function DotsGlyph() {
  return (
    <View style={styles.dots}>
      <View style={styles.dot} />
      <View style={styles.dot} />
      <View style={styles.dot} />
    </View>
  );
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

const styles = StyleSheet.create({
  card: {
    gap: 14,
    borderRadius: radius.card,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.glassEdge,
    boxShadow: shadow.soft,
  },
  cover: {
    position: 'absolute',
  },
  coverShadow: {
    boxShadow: '0px 12px 24px -14px rgba(17, 17, 17, 0.5)',
  },
  ghost: {
    position: 'absolute',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: 'rgba(17, 17, 17, 0.18)',
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
  },
  // The frosted bar sits on top of the covers; taps on its empty parts go through to the covers.
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 50,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.6)',
    backgroundImage: glassSheen,
    boxShadow: shadow.soft,
    pointerEvents: 'box-none',
  },
  buttons: {
    position: 'absolute',
    right: 14,
    gap: BUTTON_GAP,
  },
  round: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    borderRadius: BUTTON_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    boxShadow: '0px 8px 18px -10px rgba(17, 17, 17, 0.4)',
  },
  pressed: {
    transform: [{ scale: 0.94 }],
  },
  plus: {
    width: 16,
    height: 16,
  },
  plusBar: {
    position: 'absolute',
    left: 0,
    top: 7,
    width: 16,
    height: 2,
    borderRadius: 1,
  },
  plusBarUpright: {
    transform: [{ rotate: '90deg' }],
  },
  dots: {
    flexDirection: 'row',
    gap: 3,
  },
  dot: {
    width: 4.5,
    height: 4.5,
    borderRadius: 2.25,
    backgroundColor: colors.ink,
  },
  caption: {
    alignItems: 'center',
    gap: 4,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  count: {
    minWidth: 24,
    height: 22,
    paddingHorizontal: 7,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(17, 17, 17, 0.06)',
  },
  summary: {
    textAlign: 'center',
  },
});
