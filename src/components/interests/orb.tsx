import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { hashTitle } from '@/constants/moodboard';

type Props = {
  color: string;
  radius: number;
  seed?: string;
  style?: StyleProp<ViewStyle>;
};

/** A solid, seed-stable accent color for an avatar or artwork surface. */
export function Orb({ color, radius, seed, style }: Props) {
  return (
    <View
      aria-hidden
      style={[
        styles.surface,
        {
          borderRadius: radius,
          backgroundColor: randomColor(seed ?? color),
        },
        style,
      ]}
    />
  );
}

function randomColor(seed: string) {
  const random = seededRandom(seed);
  return hslToHex(random() * 360, 76 + random() * 18, 45 + random() * 14);
}

function seededRandom(seed: string) {
  let state = hashTitle(seed) || 1;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function hslToHex(hue: number, saturation: number, lightness: number) {
  const s = saturation / 100;
  const l = lightness / 100;
  const chroma = (1 - Math.abs(2 * l - 1)) * s;
  const hueSection = hue / 60;
  const x = chroma * (1 - Math.abs((hueSection % 2) - 1));
  const match = l - chroma / 2;
  let rgb: [number, number, number];

  if (hueSection < 1) rgb = [chroma, x, 0];
  else if (hueSection < 2) rgb = [x, chroma, 0];
  else if (hueSection < 3) rgb = [0, chroma, x];
  else if (hueSection < 4) rgb = [0, x, chroma];
  else if (hueSection < 5) rgb = [x, 0, chroma];
  else rgb = [chroma, 0, x];

  return `#${rgb.map((value) => Math.round((value + match) * 255).toString(16).padStart(2, '0')).join('')}`;
}

const styles = StyleSheet.create({
  surface: {
    overflow: 'hidden',
  },
});
