import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import type { useFavourites } from '@/hooks/use-favourites';

type Props = {
  trackId: string;
  trackName: string;
  favourites: ReturnType<typeof useFavourites>;
};

// Share one useFavourites instance across the track list.
export function FavouriteButton({ trackId, trackName, favourites }: Props) {
  const id = String(trackId);
  const saved = favourites.ids.has(id);
  const busy = favourites.pending.has(id);
  const disabled = !favourites.ready || busy;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${saved ? 'Remove' : 'Add'} ${trackName} ${saved ? 'from' : 'to'} favourites`}
      accessibilityState={{ selected: saved, disabled, busy }}
      disabled={disabled}
      onPress={() => { void favourites.toggle(id); }}
      style={({ pressed }) => [styles.button, { opacity: disabled || pressed ? 0.5 : 1 }]}
    >
      {busy ? <ActivityIndicator /> : <ThemedText style={styles.star}>{saved ? '★' : '☆'}</ThemedText>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  star: { fontSize: 30, lineHeight: 36 },
});
