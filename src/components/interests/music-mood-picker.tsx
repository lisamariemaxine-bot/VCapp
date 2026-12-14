import { Pressable, StyleSheet, View } from 'react-native';

import { MUSIC_MOOD_IDS, MUSIC_MOODS, type MusicMood } from '@/constants/music-moods';
import { colors } from '@/constants/moodboard';
import { useLanguage } from '@/hooks/use-language';
import { MusicColorFlow } from './music-color-flow';
import { MoodText } from './mood-text';

type Props = { value: MusicMood; onChange: (mood: MusicMood) => void; preview?: boolean };
export function MusicMoodPicker({ value, onChange, preview = false }: Props) {
  const { language, t } = useLanguage();
  return (
    <View style={styles.wrap}>
      <MoodText variant="label">{t('music.mood')}</MoodText>
      <MoodText variant="small" tone="soft">{t('music.moodHint')}</MoodText>
      <View style={styles.choices} accessibilityRole="radiogroup">
        {MUSIC_MOOD_IDS.map((mood) => (
          <Pressable key={mood} onPress={() => onChange(mood)} accessibilityRole="radio"
            accessibilityState={{ checked: mood === value }}
            accessibilityLabel={MUSIC_MOODS[mood].label[language]}
            style={({ pressed }) => [styles.choice, mood === value && styles.selected, pressed && styles.pressed]}>
            <View aria-hidden style={[styles.dot, { backgroundColor: MUSIC_MOODS[mood].dominant }]} />
            <MoodText variant="small">{MUSIC_MOODS[mood].label[language]}</MoodText>
          </Pressable>
        ))}
      </View>
      {preview && <View aria-hidden style={styles.preview}><MusicColorFlow item={{ category: 'muziek', musicMood: value }} borderRadius={16} /></View>}
    </View>
  );
}
const styles = StyleSheet.create({
  wrap: { gap: 8 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  choice: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, borderRadius: 16, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.glassStrong },
  selected: { borderColor: colors.ink, borderWidth: 2, paddingHorizontal: 9 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  pressed: { opacity: 0.6 },
  preview: { height: 52, borderRadius: 16 },
});
