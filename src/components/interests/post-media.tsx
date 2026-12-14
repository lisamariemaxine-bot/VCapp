import { SymbolView } from 'expo-symbols';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { MusicMood } from '@/constants/music-moods';

import type { Interest } from '@/constants/categories';
import { colors, radius, shadow } from '@/constants/moodboard';
import { useLanguage } from '@/hooks/use-language';

import { CoverArt } from './cover-art';
import { MoodText } from './mood-text';
import { PostCard } from './post-card';

const GAP = 14;
const PADDING = 16;

/** Show the destination view: a bubble for text, a grid for media. */
export function GridToggle({ active, onPress }: { active: boolean; onPress: () => void }) {
  const { t } = useLanguage();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      aria-pressed={active}
      accessibilityLabel={t(active ? 'posts.showText' : 'posts.showMedia')}
      style={({ pressed }) => [styles.toggle, active && styles.toggleActive, pressed && styles.pressed]}>
      {active ? (
        <SymbolView
          aria-hidden
          name={{ ios: 'bubble.left', android: 'chat_bubble_outline', web: 'chat_bubble_outline' }}
          size={21}
          tintColor="#FFFFFF"
        />
      ) : (
        <View aria-hidden style={styles.gridIcon}>
          {[0, 1, 2, 3].map((square) => (
            <View key={square} style={styles.square} />
          ))}
        </View>
      )}
    </Pressable>
  );
}

type GridProps = {
  items: Interest[];
  /** Width of the page column the grid fills. */
  width: number;
  onOpen: (item: Interest) => void;
};

/** Only the physical media: records as circles, books and films as covers. No titles, no text. */
export function MediaGrid({ items, width, onOpen }: GridProps) {
  const { t } = useLanguage();
  const columns = width >= 600 ? 5 : 3;
  const tile = Math.floor((width - PADDING * 2 - GAP * (columns - 1)) / columns);
  return (
    <View style={styles.grid}>
      {items.map((item) => (
        <Pressable
          key={item.id}
          onPress={() => onOpen(item)}
          accessibilityRole="button"
          accessibilityLabel={t('posts.open', { title: item.title })}
          style={({ pressed }) => [styles.cell, { width: tile }, pressed && styles.pressed]}>
          <CoverArt category={item.category} title={item.title} artwork={item.artwork} width={tile} />
        </Pressable>
      ))}
    </View>
  );
}

type WindowProps = {
  /** The post to show, or null when the window is closed. */
  item: Interest | null;
  viewerId: string;
  onClose: () => void;
  onReply: (item: Interest, text: string) => void;
  onDelete?: (item: Interest) => void;
  onChangeMood?: (item: Interest, mood: MusicMood) => void;
};

/** Opens when you tap a piece of media: the big cover with your post, stars, date and comments. */
export function PostWindow({ item, viewerId, onClose, onReply, onDelete, onChangeMood }: WindowProps) {
  const { t } = useLanguage();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const wide = width >= 640;

  return (
    <Modal visible={item !== null} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : Platform.OS === 'android' ? 'height' : undefined}
        style={[styles.backdrop, wide ? styles.backdropCentered : { paddingBottom: insets.bottom + 12 }]}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={t('post.close')}
        />
        {item && (
          <View
            role="dialog"
            aria-label={item.title}
            accessibilityViewIsModal
            style={[styles.sheet, wide && styles.sheetWide, { maxHeight: height - insets.top - 40 }]}>
            <ScrollView
              contentContainerStyle={styles.sheetContent}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : Platform.OS === 'android' ? 'on-drag' : 'none'}>
              <CoverArt
                category={item.category}
                title={item.title}
                artwork={item.artwork}
                width={item.category === 'muziek' ? 160 : 128}
                style={styles.cover}
              />
              <PostCard
                bare
                onChangeMood={onChangeMood ? (mood) => onChangeMood(item, mood) : undefined}
                item={item}
                viewerId={viewerId}
                onReply={(text) => onReply(item, text)}
                onDelete={onDelete ? () => onDelete(item) : undefined}
              />
              <Pressable
                onPress={onClose}
                accessibilityRole="button"
                style={({ pressed }) => [styles.close, pressed && styles.pressed]}>
                <MoodText variant="label" tone="inverse">
                  {t('post.close')}
                </MoodText>
              </Pressable>
            </ScrollView>
          </View>
        )}
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  toggle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    boxShadow: '0px 8px 18px -10px rgba(17, 17, 17, 0.4)',
  },
  toggleActive: {
    backgroundColor: colors.ink,
  },
  gridIcon: {
    width: 18,
    height: 18,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 3,
  },
  square: {
    width: 7.5,
    height: 7.5,
    borderRadius: 2,
    backgroundColor: colors.ink,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: GAP,
    padding: PADDING,
    borderRadius: radius.card,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.glassEdge,
    boxShadow: shadow.soft,
  },
  cell: {
    borderRadius: 18,
    overflow: 'hidden',
    alignItems: 'center',
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.96 }],
  },
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: 12,
    backgroundColor: 'rgba(228, 228, 225, 0.78)',
  },
  backdropCentered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  sheet: {
    flexShrink: 1,
    borderRadius: 36,
    backgroundColor: colors.sheet,
    boxShadow: shadow.lifted,
    overflow: 'hidden',
  },
  sheetWide: {
    width: 460,
  },
  sheetContent: {
    gap: 14,
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: 20,
  },
  cover: {
    alignSelf: 'center',
    marginBottom: 10,
  },
  close: {
    minHeight: 52,
    marginTop: 6,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.ink,
  },
});
