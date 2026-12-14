import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { categoryInfo, type Interest } from '@/constants/categories';
import { colors } from '@/constants/moodboard';
import { MUSIC_MOODS, type MusicMood } from '@/constants/music-moods';
import { useLanguage } from '@/hooks/use-language';
import { avatarPalette } from '@/utils/avatar-gradient';
import { musicMoodOf } from '@/utils/music-gradient';

import { Avatar } from './avatar';
import { MoodText } from './mood-text';

const colorNames = {
  love: { nl: 'Roze', en: 'Pink' },
  melancholy: { nl: 'Blauw', en: 'Blue' },
  energy: { nl: 'Oranje', en: 'Orange' },
  calm: { nl: 'Groen', en: 'Green' },
  dark: { nl: 'Paars', en: 'Purple' },
  dreamy: { nl: 'Lila', en: 'Lilac' },
  neutral: { nl: 'Koraal', en: 'Coral' },
};

/** Each chapter adds its interests to the same palette used by the final avatar. */
export function ColorStory({ items, disabled, onUse, onBack, onStepChange }: {
  items: Interest[];
  disabled: boolean;
  onUse: () => void;
  onBack: () => void;
  onStepChange: () => void;
}) {
  const { language } = useLanguage();
  const nl = language === 'nl';
  const [step, setStep] = useState(0);
  const palette = avatarPalette(items);
  const empty = items.length === 0;
  const complete = empty || step >= palette.length;
  const active = palette[Math.min(step, palette.length - 1)];
  const keyOf = (item: Interest) => item.category === 'muziek' ? `muziek:${musicMoodOf(item)}` : item.category;
  const revealed = new Set(palette.slice(0, step + 1).map(({ key }) => key));
  const preview = complete ? items : items.filter((item) => revealed.has(keyOf(item)));
  const matching = items.filter((item) => keyOf(item) === active.key);
  const mood = active.key.startsWith('muziek:') ? active.key.slice(7) as MusicMood : null;
  const label = (key: string) => {
    if (key.startsWith('muziek:')) {
      const id = key.slice(7) as MusicMood;
      return `${colorNames[id][language]} · ${MUSIC_MOODS[id].label[language]}`;
    }
    return categoryInfo(key === 'boeken' ? 'boeken' : 'films').label[language];
  };

  return (
    <View style={styles.story}>
      <MoodText variant="caption" style={styles.center}>
        {empty ? (nl ? 'JOUW EERSTE PALET' : 'YOUR FIRST PALETTE') : complete
          ? (nl ? 'DIT ZIJN JOUW KLEUREN' : 'THESE ARE YOUR COLORS')
          : `${nl ? 'JOUW KLEUREN' : 'YOUR COLORS'} · ${step + 1} / ${palette.length}`}
      </MoodText>
      <View style={styles.progress} aria-hidden>
        {palette.map(({ key, color }, index) => <View key={key} style={[styles.segment, { backgroundColor: complete || index <= step ? color : colors.line }]} />)}
      </View>
      <View style={styles.avatar}><Avatar size={176} interests={preview} /></View>
      <View accessibilityLiveRegion="polite" style={styles.copy}>
        <MoodText variant="title" style={styles.center}>
          {empty ? (nl ? 'Hier begint jouw verhaal.' : 'Your story starts here.') : complete
            ? (nl ? 'Helemaal jouw mix.' : 'A mix that’s all you.') : label(active.key)}
        </MoodText>
        <MoodText variant="small" tone="soft" style={styles.center}>
          {empty
            ? (nl ? 'Dit is een startpalet. Voeg muziek, boeken en films toe en ontdek welke kleuren jouw interesses meebrengen.' : 'This is a starter palette. Add music, books and films to discover the colors of your interests.')
            : complete
              ? (nl ? 'Alle kleuren van je collectie komen samen. Je palet groeit mee wanneer je interesses veranderen.' : 'Every color in your collection comes together. Your palette grows as your interests change.')
              : mood
                ? (nl ? `Deze kleur staat voor ${MUSIC_MOODS[mood].label.nl.toLowerCase()} in je muziek. De sfeer komt uit je eigen keuze of uit de titel en je tekst.` : `This color represents ${MUSIC_MOODS[mood].label.en.toLowerCase()} in your music. The mood comes from your choice or from the title and your text.`)
                : active.key === 'boeken'
                  ? (nl ? 'Je boeken krijgen een eigen kleur. Elk boek in je collectie maakt deze kleur een groter deel van jouw mix.' : 'Your books get a color of their own. Each book in your collection gives this color a larger part of your mix.')
                  : (nl ? 'Deze kleur hoort bij jouw films en series. Alle verhalen die je bewaart, dragen bij aan je palet.' : 'This color belongs to your films and series. Every story you save contributes to your palette.')}
        </MoodText>
      </View>
      {!complete && <View style={styles.evidence}>
        <MoodText variant="label">{matching.length} {nl ? 'van jouw' : 'of your'} {items.length} · {Math.round(active.weight * 100)}%</MoodText>
        {matching.slice(0, 3).map((item) => <MoodText key={item.id} variant="small" tone="soft">{item.title}</MoodText>)}
        {matching.length > 3 && <MoodText variant="caption" tone="soft">+{matching.length - 3} {nl ? 'andere' : 'more'}</MoodText>}
      </View>}
      {complete && !empty && <View style={styles.evidence}>
        {palette.map(({ key, color, weight }) => <View key={key} style={styles.legend}>
          <View style={[styles.swatch, { backgroundColor: color }]} />
          <MoodText variant="small" style={styles.legendLabel}>{label(key)}</MoodText>
          <MoodText variant="caption">{Math.round(weight * 100)}%</MoodText>
        </View>)}
      </View>}
      <Pressable accessibilityRole="button" disabled={disabled}
        onPress={complete ? onUse : () => { setStep((current) => current + 1); onStepChange(); }}
        style={({ pressed }) => [styles.button, (pressed || disabled) && styles.dimmed]}>
        <MoodText variant="label" tone="inverse">{complete ? (nl ? 'Gebruik als profielfoto' : 'Use as profile picture')
          : step === palette.length - 1 ? (nl ? 'Bekijk jouw mix' : 'Reveal your mix') : (nl ? 'Voeg de volgende kleur toe' : 'Add the next color')}</MoodText>
      </Pressable>
      {complete && <MoodText variant="caption" tone="soft" style={styles.center}>{nl ? 'Bevestig daarna met Opslaan in je profiel.' : 'Then confirm with Save in your profile.'}</MoodText>}
      <Pressable accessibilityRole="button" onPress={() => { if (step > 0) { setStep((current) => current - 1); onStepChange(); } else onBack(); }} style={styles.back}>
        <MoodText variant="label">{nl ? 'Terug' : 'Back'}</MoodText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  story: { paddingHorizontal: 12, paddingBottom: 8, gap: 18 },
  center: { textAlign: 'center' },
  progress: { flexDirection: 'row', gap: 4 },
  segment: { flex: 1, height: 5, borderRadius: 3 },
  avatar: { alignItems: 'center', paddingVertical: 12 },
  copy: { gap: 10 },
  evidence: { backgroundColor: colors.glassStrong, borderRadius: 18, padding: 16, gap: 8 },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  legendLabel: { flex: 1 },
  swatch: { width: 20, height: 20, borderRadius: 10 },
  button: { minHeight: 52, padding: 14, borderRadius: 26, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  back: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  dimmed: { opacity: 0.5 },
});
