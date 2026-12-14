// The Spotify search screen. It is not on a tab right now (the tabs are vrienden, interesses
// and profiel); it is kept for when the interests search connects to the real Spotify API.
import { Image } from 'expo-image';
import { useState } from 'react';
import { ActivityIndicator, Button, FlatList, StyleSheet, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ExternalLink } from '@/components/external-link';
import { FavouriteButton } from '@/components/favourite-button';
import { SignOutButton } from '@/components/sign-out-button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useFavourites } from '@/hooks/use-favourites';
import { useSession } from '@/hooks/use-session';
import { useSpotify } from '@/hooks/use-spotify';
import { useTheme } from '@/hooks/use-theme';
import { parseSpotifyTrackId } from '@/utils/spotify-track';
import type { MusicRequest, SpotifyTrack } from '@/utils/spotify';

export default function HomeScreen() {
  const { session, loading, error, retry } = useSession();
  // Remount on account changes so input and saved tracks never carry over.
  if (loading) return <ThemedView style={styles.container}><ActivityIndicator accessibilityLabel="Loading account" /></ThemedView>;
  if (error) return <ThemedView style={styles.container}>
    <ThemedText accessibilityRole="alert">{error}</ThemedText>
    <Button title="Try again" onPress={retry} />
  </ThemedView>;
  if (!session) return null;
  return <FavouritesScreen key={session.user.id} userId={session.user.id} />;
}

function FavouritesScreen({ userId }: { userId: string }) {
  const favourites = useFavourites(userId);
  const theme = useTheme();
  const [view, setView] = useState<'search' | 'favourites'>('search');
  const [input, setInput] = useState('');
  const [query, setQuery] = useState(`year:${new Date().getFullYear()}`);
  const [page, setPage] = useState(0);
  const savedIds = Array.from(favourites.ids);
  const currentPage = view === 'favourites' ? Math.min(page, Math.max(0, Math.ceil(savedIds.length / 10) - 1)) : page;
  const visibleIds = savedIds.slice(currentPage * 10, currentPage * 10 + 10);
  const linkedId = parseSpotifyTrackId(query);
  const request: MusicRequest = view === 'favourites'
    ? { action: 'tracks', ids: visibleIds }
    : linkedId ? { action: 'tracks', ids: [linkedId] }
      : { action: 'search', query, offset: currentPage * 10 };
  const music = useSpotify(request);
  const tracks: SpotifyTrack[] = view === 'favourites'
    ? visibleIds.map<SpotifyTrack>((id) => music.tracks.find((item) => item.id === id) ?? {
      id, name: music.loading ? 'Loading song…' : 'Saved Spotify track', artists: id,
      album: music.loading ? '' : 'Song details unavailable', artwork: null, url: `https://open.spotify.com/track/${id}`,
    }) : music.tracks;
  const loading = music.loading || (view === 'favourites' && favourites.loading);
  const hasMore = view === 'favourites' ? (currentPage + 1) * 10 < savedIds.length : music.hasMore;

  function search() {
    if (!input.trim()) return;
    setView('search'); setPage(0);
    if (query === input.trim()) music.retry();
    setQuery(input.trim());
  }
  function refresh() {
    music.retry();
    favourites.retry();
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.content}>
        <ThemedText type="title">Music</ThemedText>
        <SignOutButton />
        <FlatList
          data={tracks}
          keyExtractor={(item) => item.id}
          extraData={favourites}
          keyboardShouldPersistTaps="handled"
          refreshing={loading}
          onRefresh={refresh}
          ListHeaderComponent={<ThemedView style={styles.feedback}>
            <TextInput
              accessibilityLabel="Search Spotify songs or artists"
              placeholder="Search songs, artists, or paste a song link"
              placeholderTextColor={theme.textSecondary}
              style={[styles.input, { color: theme.text, backgroundColor: theme.backgroundElement, borderColor: theme.textSecondary }]}
              value={input} onChangeText={setInput} maxLength={200}
              autoCapitalize="none" autoCorrect={false}
              returnKeyType="search" onSubmitEditing={search}
            />
            <Button title="Search Spotify" disabled={!input.trim()} onPress={search} />
            <ThemedView style={styles.controls}>
              <Button title="Discover" disabled={view === 'search'} onPress={() => { setView('search'); setPage(0); }} />
              <Button title={`Favourites (${savedIds.length})`} disabled={view === 'favourites'} onPress={() => { setView('favourites'); setPage(0); }} />
              <Button title="Refresh" disabled={loading} onPress={refresh} />
            </ThemedView>
            <ThemedText type="subtitle">{view === 'favourites' ? 'Your favourites' : input.trim() === query ? 'Search results' : 'Discover songs'}</ThemedText>
            <ThemedText themeColor="textSecondary">Music from Spotify · Tap a star to save or remove a song.</ThemedText>
            {music.error && <ThemedView style={styles.feedback}>
              <ThemedText accessibilityRole="alert">{music.error}</ThemedText>
              <Button title="Try music again" disabled={music.loading} onPress={music.retry} />
            </ThemedView>}
            {favourites.error && <ThemedView style={styles.feedback}>
              <ThemedText accessibilityRole="alert">{favourites.error}</ThemedText>
              <Button title="Reload favourites" disabled={favourites.pending.size > 0} onPress={favourites.retry} />
            </ThemedView>}
            {loading && <ActivityIndicator accessibilityLabel="Loading songs" />}
          </ThemedView>}
          renderItem={({ item }) => (
            <ThemedView type="backgroundElement" style={styles.row}>
              {item.artwork ? <Image source={{ uri: item.artwork }} style={styles.artwork}
                contentFit="contain" accessibilityLabel={`Album cover for ${item.album}`} recyclingKey={item.id} /> : null}
              <ThemedView type="backgroundElement" style={styles.track}>
                <ThemedText>{item.name}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">{item.artists}</ThemedText>
                {!!item.album && <ThemedText type="small" themeColor="textSecondary">{item.album}</ThemedText>}
                <ExternalLink href={item.url}><ThemedText type="link">Open in Spotify</ThemedText></ExternalLink>
              </ThemedView>
              <FavouriteButton trackId={item.id} trackName={item.name} favourites={favourites} />
            </ThemedView>
          )}
          ListEmptyComponent={!loading && !music.error && !(view === 'favourites' && favourites.error)
            ? <ThemedText>{view === 'favourites' ? 'No favourites yet. Find a song and tap its star.' : 'No songs found. Try another song or artist.'}</ThemedText> : undefined}
          ListFooterComponent={<ThemedView style={styles.controls}>
            {currentPage > 0 && <Button title="Previous songs" disabled={loading} onPress={() => setPage(currentPage - 1)} />}
            {hasMore && <Button title="More songs" disabled={loading} onPress={() => setPage(currentPage + 1)} />}
          </ThemedView>}
          contentContainerStyle={styles.list}
        />
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center' },
  content: {
    flex: 1,
    width: '100%',
    maxWidth: MaxContentWidth,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.six,
    paddingBottom: BottomTabInset + Spacing.three,
    gap: Spacing.four,
  },
  artwork: { width: 64, height: 64 },
  controls: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  list: { flexGrow: 1, gap: Spacing.three, paddingBottom: Spacing.three },
  row: { padding: Spacing.three, borderRadius: Spacing.three, flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  track: { flex: 1, gap: Spacing.two },
  feedback: { gap: Spacing.three },
  input: { borderWidth: 1, borderRadius: Spacing.two, padding: Spacing.three, minHeight: 48 },
});
