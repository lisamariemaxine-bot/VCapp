import { Tabs, TabList, TabTrigger, TabSlot, type TabTriggerSlotProps } from 'expo-router/ui';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/constants/moodboard';
import { useLanguage } from '@/hooks/use-language';
import { MoodText } from './interests/mood-text';

export default function MusicTabs() {
  const { language } = useLanguage();
  const insets = useSafeAreaInsets();
  return <Tabs style={styles.root}>
    <TabSlot style={styles.root} />
    <TabList style={[styles.bar, { bottom: Math.max(insets.bottom, 14) }]}>
      <TabTrigger name="recommended" href="/recommended" asChild><TabButton label="Recommended" icon={{ ios: 'sparkles', android: 'auto_awesome', web: 'auto_awesome' }} /></TabTrigger>
      <TabTrigger name="interesses" href="/interesses" asChild><TabButton label={language === 'nl' ? 'Muziek' : 'Library'} icon={{ ios: 'square.stack', android: 'library_music', web: 'library_music' }} /></TabTrigger>
      <TabTrigger name="feed" href="/" asChild><TabButton label="Feed" icon={{ ios: 'person.2', android: 'group', web: 'group' }} /></TabTrigger>
      <TabTrigger name="profiel" href="/profiel" asChild><TabButton label={language === 'nl' ? 'Profiel' : 'Profile'} icon={{ ios: 'person.crop.circle', android: 'account_circle', web: 'account_circle' }} /></TabTrigger>
    </TabList>
  </Tabs>;
}
function TabButton({ label, icon, isFocused, ...props }: Omit<TabTriggerSlotProps, 'ref'> & Pick<ComponentProps<typeof Pressable>, 'ref'> & { label: string; icon: SymbolViewProps['name'] }) {
  return <Pressable {...props} accessibilityLabel={label} style={({ pressed }) => [styles.tab, isFocused && styles.selected, pressed && { opacity: 0.7 }]}>
    <View aria-hidden><SymbolView name={icon} size={22} tintColor={isFocused ? colors.paper : colors.ink} /></View>
    <MoodText variant="caption" numberOfLines={1} style={styles.label} tone={isFocused ? 'inverse' : 'ink'}>{label}</MoodText>
  </Pressable>;
}
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.paper },
  bar: { position: 'absolute', alignSelf: 'center', width: '94%', maxWidth: 480, flexDirection: 'row', padding: 5, gap: 2, borderRadius: 34, backgroundColor: '#29292DEE', borderWidth: 1, borderColor: colors.glassEdge },
  tab: { flex: 1, minHeight: 55, borderRadius: 28, alignItems: 'center', justifyContent: 'center', gap: 3 },
  label: { fontSize: 10, letterSpacing: -0.3 },
  selected: { backgroundColor: colors.ink },
});
