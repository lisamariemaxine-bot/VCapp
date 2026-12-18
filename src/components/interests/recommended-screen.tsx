import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import type { Interest } from '@/constants/categories';
import { colors } from '@/constants/moodboard';
import { MUSIC_MOODS, type MusicMood } from '@/constants/music-moods';
import { useAccount } from '@/hooks/use-account';
import { useCatalogSearch } from '@/hooks/use-catalog-search';
import { useLanguage } from '@/hooks/use-language';
import { discoverySeed, DISCOVERY_QUERIES, unseenMusic } from '@/utils/recommendations';
import { Avatar } from './avatar';
import { CoverArt } from './cover-art';
import { InterestSearch } from './interest-search';
import { MoodPage, PageHeader, usePageLayout } from './mood-page';
import { MoodText } from './mood-text';
import { MusicGrid } from './music-grid';

export function RecommendedScreen() {
  const { collection, avatar } = useAccount();
  const { language, t } = useLanguage();
  const nl = language === 'nl';
  const { columnWidth } = usePageLayout();
  const [filter, setFilter] = useState<'you' | MusicMood>('you');
  const [selected, setSelected] = useState<Interest | null>(null);
  const [linkError, setLinkError] = useState(false);
  const artist = discoverySeed(collection.items);
  const query = filter === 'you' && artist ? `artist:"${artist.replace(/["\\]/g, '')}"` : DISCOVERY_QUERIES[filter === 'you' ? 'neutral' : filter];
  const search = useCatalogSearch(collection.loaded ? query : '', 'muziek');
  const results = unseenMusic(search.results, collection.items);
  const [featured, ...others] = results;
  const reason = filter === 'you' && artist
    ? (nl ? `Meer van ${artist}, op basis van jouw collectie.` : `More from ${artist}, based on your collection.`)
    : (nl ? 'Een selectie via Spotify-zoekresultaten, passend bij deze sfeer.' : 'A selection from Spotify search results for this mood.');
  return <MoodPage overlay={selected ? <InterestSearch key={selected.id} previewItem={selected} onClosePreview={() => setSelected(null)} query="" onChangeQuery={() => {}} scope="muziek" savedIds={new Set(collection.items.map((item) => item.id))} onAdd={collection.add} /> : undefined}>
    <PageHeader eyebrow="Recommended" title={nl ? 'voor jou.' : 'for you.'}
      intro={nl ? 'Je volgende favoriete nummer begint hier.' : 'Your next favorite track starts here.'}
      accessory={<Pressable accessibilityRole="button" accessibilityLabel={t('nav.profile')} onPress={() => router.push('/profiel')}><Avatar size={44} interests={collection.items} photoUri={avatar.value.mode === 'photo' ? avatar.value.uri : undefined} /></Pressable>} />
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
      {(['you', 'energy', 'calm', 'dreamy', 'love', 'dark', 'melancholy'] as const).map((id) => <Pressable key={id} accessibilityRole="button" accessibilityState={{ selected: filter === id }} onPress={() => { setFilter(id); setLinkError(false); }} style={[styles.pill, filter === id && styles.active]}>
        <MoodText variant="small" tone={filter === id ? 'inverse' : 'ink'}>{id === 'you' ? (nl ? 'Voor jou' : 'For you') : MUSIC_MOODS[id].label[language]}</MoodText>
      </Pressable>)}
    </ScrollView>
    <MoodText variant="small" tone="soft">{reason}</MoodText>
    {search.searching || !collection.loaded ? <View style={styles.state}><ActivityIndicator color={colors.ink} /><MoodText tone="soft">{nl ? 'Nieuwe muziek zoeken…' : 'Finding new music…'}</MoodText></View>
      : search.failed ? <View style={styles.state}><MoodText accessibilityRole="alert">{search.reason ?? t('search.retry')}</MoodText><Pressable accessibilityRole="button" onPress={search.retry} style={styles.pill}><MoodText>{t('search.retry')}</MoodText></Pressable></View>
      : featured ? <>
        <View style={styles.featured}>
          <Pressable accessibilityRole="button" accessibilityLabel={`${featured.title}. ${nl ? 'Toevoegen aan muziek' : 'Add to music'}`} onPress={() => setSelected(featured)}>
            <CoverArt category="muziek" title={featured.title} artwork={featured.artwork} width={Math.min(columnWidth, 420)} />
          </Pressable>
          <View style={styles.featureCopy}><MoodText variant="caption" tone="soft">{nl ? 'UITGELICHT VOOR JOU' : 'IN THE SPOTLIGHT'}</MoodText><MoodText variant="title">{featured.title}</MoodText><MoodText tone="soft">{featured.name}</MoodText></View>
          <View style={styles.actions}>
            <Pressable accessibilityRole="button" style={[styles.pill, styles.active]} onPress={() => setSelected(featured)}><MoodText tone="inverse">{nl ? '+ Mijn muziek' : '+ My music'}</MoodText></Pressable>
            {featured.url && <Pressable accessibilityRole="link" style={styles.pill} onPress={() => { setLinkError(false); void Linking.openURL(featured.url!).catch(() => setLinkError(true)); }}><MoodText>Spotify ↗</MoodText></Pressable>}
          </View>
          {linkError && <MoodText tone="danger" accessibilityRole="alert">{nl ? 'Spotify openen is niet gelukt. Probeer opnieuw.' : 'Could not open Spotify. Try again.'}</MoodText>}
        </View>
        <MoodText variant="heading">{nl ? 'Verder ontdekken' : 'Keep exploring'}</MoodText>
        <MusicGrid items={others} width={columnWidth} onOpen={setSelected} />
      </> : <View style={styles.state}><MoodText variant="title">{nl ? 'Tijd voor een andere sfeer.' : 'Try a different mood.'}</MoodText><MoodText tone="soft">{nl ? 'Geen nieuwe nummers gevonden in deze selectie. Kies een andere sfeer of zoek zelf.' : 'No new tracks in this selection. Choose another mood or search for music.'}</MoodText><Pressable accessibilityRole="button" style={styles.pill} onPress={() => router.push('/zoeken')}><MoodText>{nl ? 'Muziek zoeken ↗' : 'Search music ↗'}</MoodText></Pressable></View>}
    {collection.problem && <MoodText tone="danger" accessibilityRole="alert">{t(collection.problem === 'save' ? 'collection.saveError' : 'collection.loadError')}</MoodText>}
  </MoodPage>;
}
const styles = StyleSheet.create({
  filters: { gap: 8 }, pill: { minHeight: 44, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 28, backgroundColor: colors.glassStrong, alignItems: 'center', justifyContent: 'center' }, active: { backgroundColor: colors.ink },
  state: { gap: 18, paddingVertical: 40, alignItems: 'flex-start' }, featured: { gap: 16, alignItems: 'flex-start' }, featureCopy: { gap: 5 }, actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
