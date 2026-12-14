import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { Pressable, StyleSheet } from 'react-native';

import { colors, radius } from '@/constants/moodboard';

import { MoodText } from './mood-text';

type Props = {
  /** An SF Symbol on iOS, a Material Symbol on Android and the web. */
  icon: SymbolViewProps['name'];
  /** What the button does, read out by screen readers. */
  label: string;
  /** Shown next to the icon; without it the button is a circle. */
  text?: string;
  onPress: () => void;
};

const SIZE = 44;

/** A white button with a symbol, like the + and … buttons on the collection cards. */
export function SymbolButton({ icon, label, text, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.button, text ? styles.pill : styles.round, pressed && styles.pressed]}>
      <SymbolView name={icon} size={text ? 18 : 22} tintColor={colors.ink} weight="medium" />
      {text ? <MoodText variant="label">{text}</MoodText> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    height: SIZE,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    boxShadow: '0px 8px 18px -10px rgba(17, 17, 17, 0.4)',
  },
  round: {
    width: SIZE,
  },
  pill: {
    paddingLeft: 12,
    paddingRight: 18,
  },
  pressed: {
    transform: [{ scale: 0.94 }],
  },
});
