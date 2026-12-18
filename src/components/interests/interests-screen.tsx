import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { colors } from '@/constants/moodboard';
import { MUSIC_MOODS, type MusicMood } from '@/constants/music-moods';
import { profileOf, useAccount } from '@/hooks/use-account';
import { useLanguage } from '@/hooks/use-language';
import { musicMoodOf } from '@/utils/music-gradient';
import { MusicGrid } from './music-grid';
import { SearchLauncher } from './interest-search';
import { MoodPage, PageHeader, usePageLayout } from './mood-page';
import { MoodText } from './mood-text';
import { PostWindow } from './post-media';
import { SymbolButton } from './symbol-button';

export function InterestsScreen() {
  const { user, collection } = useAccount();
  const { language, t } = useLanguage();
  const nl = language === 'nl';
  const { columnWidth } = usePageLayout();
  const [filter, setFilter] = useState<'all' | 'favorites' | MusicMood>('all');
  const [openId, setOpenId] = useState<string | null>(null);
  const items = collection.items.filter((item) => filter === 'all' || (filter === 'favorites' ? (item.rating ?? 0) >= 4 : musicMoodOf(item) === filter));
  const moods = [...new Set(collection.items.map(musicMoodOf))];
  const author = { id: user.id, name: profileOf(user).fullName ?? '?' };
  return <MoodPage overlay={<PostWindow item={collection.items.find((item) => item.id === openId) ?? null} viewerId={user.id}
    onClose={() => setOpenId(null)} onReply={(item, text) => collection.addReply(item.id, author, text)}
    onDelete={(item) => { setOpenId(null); collection.remove(item.id); }} onChangeMood={(item, mood) => collection.setMusicMood(item.id, mood)} />}>
    <PageHeader eyebrow={nl ? 'Jouw collectie' : 'Your collection'} title={nl ? 'muziek.' : 'library.'}
      intro={`${collection.items.length} ${nl ? 'nummers. Helemaal jouw smaak.' : 'tracks. Entirely your taste.'}`}
      accessory={<SymbolButton icon={{ ios: 'plus', android: 'add', web: 'add' }} label={nl ? 'Muziek toevoegen' : 'Add music'} onPress={() => router.push('/zoeken')} />} />
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
      {([{ id: 'all', label: nl ? 'Alles' : 'All' }, { id: 'favorites', label: nl ? 'Favorieten' : 'Favorites' }, ...moods.map((id) => ({ id, label: MUSIC_MOODS[id].label[language] }))] as const).map(({ id, label }) => <Pressable key={id} accessibilityRole="button" accessibilityState={{ selected: filter === id }} onPress={() => setFilter(id as typeof filter)} style={[styles.pill, filter === id && styles.active]}>
        <MoodText variant="small" tone={filter === id ? 'inverse' : 'ink'}>{label}</MoodText>
      </Pressable>)}
    </ScrollView>
    <SearchLauncher onPress={() => router.push('/zoeken')} />
    {collection.problem && <MoodText tone="danger" accessibilityRole="alert">{t(collection.problem === 'load' ? 'collection.loadError' : 'collection.saveError')}</MoodText>}
    {!collection.loaded ? <ActivityIndicator color={colors.ink} /> : items.length ? <MusicGrid items={items} width={columnWidth} onOpen={(item) => setOpenId(item.id)} /> : <View style={styles.empty}>
      <MoodText variant="title">{nl ? 'Ruimte voor je volgende favoriet.' : 'Room for your next favorite.'}</MoodText>
      <MoodText tone="soft">{nl ? 'Zoek een nummer of ontdek iets nieuws bij Recommended.' : 'Search for a track or discover something new in Recommended.'}</MoodText>
      <Pressable accessibilityRole="button" onPress={() => router.push('/recommended')} style={[styles.pill, styles.active]}><MoodText tone="inverse">Recommended ↗</MoodText></Pressable>
    </View>}
  </MoodPage>;
}
const styles = StyleSheet.create({ filters: { gap: 8 }, pill: { minHeight: 44, paddingHorizontal: 18, borderRadius: 24, backgroundColor: colors.glassStrong, alignItems: 'center', justifyContent: 'center' }, active: { backgroundColor: colors.ink }, empty: { gap: 18, paddingVertical: 24, alignItems: 'flex-start' } });
