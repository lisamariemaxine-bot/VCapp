import { StyleSheet, Text, type TextProps } from 'react-native';

import { colors, font } from '@/constants/moodboard';

type Variant = 'display' | 'title' | 'heading' | 'body' | 'label' | 'item' | 'small' | 'caption';
type Tone = 'ink' | 'soft' | 'inverse' | 'danger';

export type MoodTextProps = TextProps & {
  variant?: Variant;
  tone?: Tone;
  /** Helvetica oblique, like the italic accents on the moodboard. */
  oblique?: boolean;
};

/** Text in the moodboard's Helvetica styles: big and light for titles, regular for reading. */
export function MoodText({ variant = 'body', tone = 'ink', oblique = false, style, ...rest }: MoodTextProps) {
  return (
    <Text style={[styles.base, styles[variant], tones[tone], oblique && styles.oblique, style]} {...rest} />
  );
}

const styles = StyleSheet.create({
  base: { fontFamily: font },
  display: { fontSize: 46, lineHeight: 48, fontWeight: 300, letterSpacing: -1.6 },
  title: { fontSize: 28, lineHeight: 32, fontWeight: 300, letterSpacing: -0.7 },
  heading: { fontSize: 20, lineHeight: 24, fontWeight: 600, letterSpacing: -0.3 },
  body: { fontSize: 16, lineHeight: 22, fontWeight: 400 },
  label: { fontSize: 15, lineHeight: 20, fontWeight: 500 },
  item: { fontSize: 14, lineHeight: 18, fontWeight: 500 },
  small: { fontSize: 13, lineHeight: 18, fontWeight: 400 },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: 500, letterSpacing: 0.2 },
  oblique: { fontStyle: 'italic' },
});

const tones = StyleSheet.create({
  ink: { color: colors.ink },
  soft: { color: colors.inkSoft },
  inverse: { color: '#FFFFFF' },
  danger: { color: colors.danger },
});
