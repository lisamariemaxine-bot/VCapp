import { Pressable, ScrollView, StyleSheet } from 'react-native';

import { CATEGORIES, type Category } from '@/constants/categories';
import { colors, radius } from '@/constants/moodboard';
import type { SearchScope } from '@/data/catalog';
import { useLanguage } from '@/hooks/use-language';

import { MoodText } from './mood-text';

type Props = {
  value: SearchScope;
  counts: Record<Category, number>;
  onChange: (next: SearchScope) => void;
  /** Page padding, so the row can scroll from screen edge to screen edge on small phones. */
  gutter: number;
};

/** Pill buttons to switch between all sections and one category. */
export function CategoryChips({ value, counts, onChange, gutter }: Props) {
  const { language, t } = useLanguage();
  const options = [
    { id: 'alles' as const, label: t('filter.all'), count: counts.muziek + counts.boeken + counts.films },
    ...CATEGORIES.map((category) => ({
      id: category.id,
      label: category.label[language],
      count: counts[category.id],
    })),
  ];

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityRole="tablist"
      style={{ marginHorizontal: -gutter }}
      contentContainerStyle={[styles.row, { paddingHorizontal: gutter }]}>
      {options.map((option) => {
        const selected = option.id === value;
        return (
          <Pressable
            key={option.id}
            onPress={() => onChange(option.id)}
            accessibilityRole="tab"
            aria-selected={selected}
            accessibilityLabel={t('filter.optionLabel', { label: option.label, count: option.count })}
            style={({ pressed }) => [styles.chip, selected && styles.chipSelected, pressed && styles.pressed]}>
            <MoodText variant="label" tone={selected ? 'inverse' : 'ink'}>
              {option.label}
            </MoodText>
            <MoodText variant="small" style={selected ? styles.countSelected : styles.count}>
              {option.count}
            </MoodText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    gap: 8,
  },
  chip: {
    minHeight: 44,
    paddingHorizontal: 18,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.glassEdge,
  },
  chipSelected: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  count: {
    color: colors.inkSoft,
  },
  countSelected: {
    color: 'rgba(255, 255, 255, 0.65)',
  },
  pressed: {
    transform: [{ scale: 0.97 }],
  },
});
