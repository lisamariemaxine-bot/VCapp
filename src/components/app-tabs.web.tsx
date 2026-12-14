import {
  Tabs,
  TabList,
  TabTrigger,
  TabSlot,
  TabTriggerSlotProps,
  TabListProps,
} from 'expo-router/ui';
import type { ComponentProps } from 'react';
import { Pressable, View, StyleSheet } from 'react-native';

import { MoodText } from '@/components/interests/mood-text';
import { colors, orb, radius, shadow } from '@/constants/moodboard';
import { MaxContentWidth } from '@/constants/theme';
import { useLanguage } from '@/hooks/use-language';

// Web navigation: a floating glass pill in the moodboard style.
export default function AppTabs() {
  const { t } = useLanguage();
  return (
    <Tabs>
      <TabSlot style={{ height: '100%' }} />
      <TabList asChild>
        <CustomTabList>
          <TabTrigger name="vrienden" href="/" asChild>
            <TabButton>{t('nav.friends')}</TabButton>
          </TabTrigger>
          <TabTrigger name="interesses" href="/interesses" asChild>
            <TabButton>{t('nav.interests')}</TabButton>
          </TabTrigger>
          <TabTrigger name="profiel" href="/profiel" asChild>
            <TabButton>{t('nav.profile')}</TabButton>
          </TabTrigger>
        </CustomTabList>
      </TabList>
    </Tabs>
  );
}

export function TabButton({ children, isFocused, ...props }: Omit<TabTriggerSlotProps, 'ref'> & Pick<ComponentProps<typeof Pressable>, 'ref'>) {
  return (
    <Pressable {...props} style={({ pressed }) => [styles.tab, isFocused && styles.tabActive, pressed && styles.pressed]}>
      <MoodText variant="label" tone={isFocused ? 'inverse' : 'ink'}>
        {children}
      </MoodText>
    </Pressable>
  );
}

export function CustomTabList(props: TabListProps) {
  return (
    <View {...props} style={styles.container}>
      <View style={styles.bar}>
        <View aria-hidden style={styles.mark} />
        {props.children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    width: '100%',
    padding: 12,
    alignItems: 'center',
    pointerEvents: 'box-none', // only the pill itself catches clicks
  },
  bar: {
    width: '100%',
    maxWidth: MaxContentWidth,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    padding: 4,
    paddingLeft: 8,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    borderWidth: 1,
    borderColor: colors.glassEdge,
    boxShadow: shadow.soft,
  },
  // The orb from the profile doubles as a small logo mark.
  mark: {
    width: 30,
    height: 30,
    borderRadius: 15,
    marginRight: 'auto',
    backgroundColor: orb.color,
  },
  tab: {
    minHeight: 40,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    justifyContent: 'center',
  },
  tabActive: {
    backgroundColor: colors.ink,
  },
  pressed: {
    opacity: 0.7,
  },
});
