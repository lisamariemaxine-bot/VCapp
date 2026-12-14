import { SymbolView } from 'expo-symbols';
import { Fragment, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  useWindowDimensions,
  View,
  type TextStyle,
} from 'react-native';

import { colors, font, radius, shadow } from '@/constants/moodboard';
import { profileOf, useAccount } from '@/hooks/use-account';
import { useLanguage } from '@/hooks/use-language';

import { Accent, MoodPage, PageHeader, usePageLayout } from './mood-page';
import { MoodText } from './mood-text';
import { openPerson, PersonCard, PersonRow } from './people';
import { PostCard } from './post-card';

// "Misschien ken je" sits between the posts, after this many.
const SUGGESTIONS_AFTER = 2;

const hideBrowserFocusRing = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as unknown as TextStyle) : null;

/** The friends tab: search for friends, people you may know, and what the people you follow posted. */
export function FriendsScreen() {
  const { user, friends } = useAccount();
  const profile = profileOf(user);
  const { t } = useLanguage();
  const [query, setQuery] = useState('');
  const searching = query.trim() !== '';
  const results = friends.search(query);
  const me = { id: user.id, name: profile.fullName ?? profile.email ?? '?' };
  const { columnWidth } = usePageLayout();
  const { width } = useWindowDimensions();
  // The row runs to the very edges of the screen, so cards are never cut off by the page column
  // while scrolling. At rest the first card still lines up with everything else.
  const bleed = Math.max(0, (width - columnWidth) / 2);
  const suggestionRow =
    friends.suggestions.length > 0 ? (
      <View style={styles.suggestions}>
        <MoodText variant="label" tone="soft">
          {t('friends.suggestions')}
        </MoodText>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.carousel, { paddingHorizontal: bleed }]}
          style={[styles.carouselFrame, { marginHorizontal: -bleed }]}>
          {friends.suggestions.map((person) => (
            <PersonCard key={person.id} person={person} />
          ))}
        </ScrollView>
      </View>
    ) : null;

  return (
    <MoodPage>
      <PageHeader
        eyebrow={t('friends.eyebrow')}
        title={
          <>
            {t('friends.titleStart')}{'\n'}
            <Accent>{t('friends.titleAccent')}</Accent>
            {'\n'}{t('friends.titleEnd')}
          </>
        }
      />

      <View style={styles.searchField}>
        <SymbolView
          name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }}
          size={18}
          tintColor={colors.inkSoft}
        />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={t('friends.searchPlaceholder')}
          placeholderTextColor={colors.inkHint}
          accessibilityLabel={t('friends.searchLabel')}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          style={[styles.searchInput, hideBrowserFocusRing]}
        />
        {searching ? (
          <Pressable
            onPress={() => setQuery('')}
            accessibilityRole="button"
            accessibilityLabel={t('search.clear')}
            hitSlop={10}>
            <SymbolView
              name={{ ios: 'xmark.circle.fill', android: 'cancel', web: 'cancel' }}
              size={18}
              tintColor={colors.inkSoft}
            />
          </Pressable>
        ) : null}
      </View>

      {searching ? (
        <View style={styles.card}>
          {results.length === 0 ? (
            <MoodText tone="soft">{t('friends.noResults', { query: query.trim() })}</MoodText>
          ) : (
            results.map((person) => <PersonRow key={person.id} person={person} />)
          )}
        </View>
      ) : (
        <View style={styles.section}>
          <MoodText variant="heading">{t('friends.feed')}</MoodText>
          {friends.feed.length === 0 ? (
            <View style={styles.card}>
              <MoodText tone="soft">{t('friends.empty')}</MoodText>
            </View>
          ) : null}
          {friends.feed.map(({ person, item }, index) => (
            <Fragment key={item.id}>
              {index === SUGGESTIONS_AFTER ? suggestionRow : null}
              <PostCard
                item={item}
                viewerId={user.id}
                author={{
                  name: person.name,
                  handle: person.handle,
                  interests: person.avatarInterests,
                  onPress: () => openPerson(person),
                }}
                onReply={(text) => friends.addReply(item.id, me, text)}
              />
            </Fragment>
          ))}
          {/* With only a few posts, the row comes after the last one. */}
          {SUGGESTIONS_AFTER >= friends.feed.length ? suggestionRow : null}
        </View>
      )}
    </MoodPage>
  );
}

const styles = StyleSheet.create({
  searchField: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 52,
    paddingHorizontal: 18,
    borderRadius: radius.pill,
    backgroundColor: colors.glassStrong,
    borderWidth: 1,
    borderColor: colors.glassEdge,
    boxShadow: shadow.soft,
  },
  searchInput: {
    flex: 1,
    minHeight: 48,
    color: colors.ink,
    fontFamily: font,
    fontSize: 16,
  },
  section: {
    gap: 12,
  },
  suggestions: {
    gap: 4,
    marginVertical: 4,
  },
  // Lets the cards' shadows show instead of being clipped at the scroll edge.
  // Room above and below, so the cards' shadows aren't clipped either.
  carouselFrame: {
    marginVertical: -12,
  },
  carousel: {
    gap: 10,
    paddingVertical: 12,
  },
  card: {
    gap: 14,
    padding: 18,
    borderRadius: radius.card,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.glassEdge,
    boxShadow: shadow.soft,
  },
});
