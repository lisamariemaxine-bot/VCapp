import { Pressable, StyleSheet, View } from 'react-native';
import type { Interest } from '@/constants/categories';
import { useLanguage } from '@/hooks/use-language';
import { CoverArt } from './cover-art';
import { MoodText } from './mood-text';

/** Staggered album columns keep each cover square and preserve its original artwork. */
export function MusicGrid({ items, width, onOpen }: { items: Interest[]; width: number; onOpen: (item: Interest) => void }) {
  const { language } = useLanguage();
  const count = width >= 600 ? 3 : 2;
  const tile = Math.max(80, (width - (count - 1) * 12) / count);
  return <View style={styles.grid}>
    {Array.from({ length: count }, (_, column) => <View key={column} style={[styles.column, { width: tile, paddingTop: column % 2 ? 28 : 0 }]}>
      {items.filter((_, index) => index % count === column).map((item) => <Pressable key={item.id} accessibilityRole="button"
        accessibilityLabel={`${item.title} · ${item.name}. ${language === 'nl' ? 'Bekijk muziek' : 'View music'}`}
        onPress={() => onOpen(item)} style={({ pressed }) => [styles.tile, pressed && { opacity: 0.7 }]}>
        <CoverArt category="muziek" title={item.title} artwork={item.artwork} width={tile} />
        <View style={styles.text}>
          <MoodText variant="item" numberOfLines={1}>{item.title}</MoodText>
          <MoodText variant="caption" tone="soft" numberOfLines={1}>{item.name}</MoodText>
        </View>
      </Pressable>)}
    </View>)}
  </View>;
}
const styles = StyleSheet.create({ grid: { flexDirection: 'row', gap: 12 }, column: { gap: 22 }, tile: { gap: 9 }, text: { gap: 3, paddingHorizontal: 3 } });
