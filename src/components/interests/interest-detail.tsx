import { useState } from 'react';
import { Modal, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { categoryInfo, type Interest } from '@/constants/categories';
import { colors, radius, shadow } from '@/constants/moodboard';
import { useLanguage } from '@/hooks/use-language';

import { CoverArt } from './cover-art';
import { MoodText } from './mood-text';

type Props = {
  /** The item to show, or null when the window is closed. */
  item: Interest | null;
  onClose: () => void;
  onRemove: (item: Interest) => void;
};

/** Simple detail window: big placeholder, title, name and category, plus a remove button. */
export function InterestDetail({ item, onClose, onRemove }: Props) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { language, t } = useLanguage();
  const wide = width >= 640;

  // Keep showing the last item while the window fades out after closing.
  const [lastItem, setLastItem] = useState(item);
  if (item && item !== lastItem) setLastItem(item);
  const shown = item ?? lastItem;
  const info = shown ? categoryInfo(shown.category) : null;

  return (
    <Modal visible={item !== null} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={[styles.backdrop, wide ? styles.backdropCentered : { paddingBottom: insets.bottom + 12 }]}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={t('detail.close')}
        />
        {shown && info && (
          <View
            role="dialog"
            aria-label={shown.title}
            accessibilityViewIsModal
            style={[styles.sheet, wide && styles.sheetWide]}>
            <CoverArt
              category={shown.category}
              title={shown.title}
              artwork={shown.artwork}
              width={info.shape === 'circle' ? 176 : 144}
              glow
              style={styles.cover}
            />
            <View style={styles.pill}>
              <MoodText variant="caption" tone="soft">
                {info.label[language]}
              </MoodText>
            </View>
            <MoodText variant="title" style={styles.title}>
              {shown.title}
            </MoodText>
            <MoodText tone="soft" style={styles.center}>
              {shown.name ? (
                <>
                  {info.role[language]} · <MoodText>{shown.name}</MoodText>
                </>
              ) : (
                t('detail.custom')
              )}
            </MoodText>

            <View style={styles.actions}>
              <Pressable
                onPress={() => onRemove(shown)}
                accessibilityRole="button"
                accessibilityLabel={t('detail.removeLabel', { title: shown.title })}
                style={({ pressed }) => [styles.button, styles.removeButton, pressed && styles.pressed]}>
                <MoodText variant="label" tone="danger">
                  {t('detail.remove')}
                </MoodText>
              </Pressable>
              <Pressable
                onPress={onClose}
                accessibilityRole="button"
                style={({ pressed }) => [styles.button, styles.closeButton, pressed && styles.pressed]}>
                <MoodText variant="label" tone="inverse">
                  {t('detail.close')}
                </MoodText>
              </Pressable>
            </View>
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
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
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 24,
    paddingTop: 36,
    paddingBottom: 20,
    borderRadius: 36,
    backgroundColor: colors.sheet,
    boxShadow: shadow.lifted,
  },
  sheetWide: {
    width: 420,
  },
  cover: {
    marginBottom: 18,
  },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(17, 17, 17, 0.06)',
  },
  title: {
    textAlign: 'center',
    marginTop: 4,
  },
  center: {
    textAlign: 'center',
  },
  actions: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
  },
  button: {
    flex: 1,
    minHeight: 52,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeButton: {
    backgroundColor: colors.dangerSoft,
  },
  closeButton: {
    backgroundColor: colors.ink,
  },
  pressed: {
    opacity: 0.8,
  },
});
