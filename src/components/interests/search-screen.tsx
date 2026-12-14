import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Keyboard, Platform, ScrollView, StyleSheet, View } from 'react-native';

import { CATEGORY_IDS, type Category } from '@/constants/categories';
import type { SearchScope } from '@/data/catalog';
import { useAccount } from '@/hooks/use-account';
import { useLanguage } from '@/hooks/use-language';

import { CategoryChips } from './category-chips';
import { InterestSearch } from './interest-search';
import { Accent, MoodPage, PageHeader, usePageLayout } from './mood-page';
import { MoodText } from './mood-text';
import { SymbolButton } from './symbol-button';

/**
 * A page just for searching: pushed over the tabs from the search field on the interests tab,
 * or from a category tile on the profile (`?categorie=muziek`), which starts in that category.
 */
export function SearchScreen() {
  const { collection } = useAccount();
  const { t } = useLanguage();
  const page = usePageLayout(false);
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState(false);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  function revealSearch() {
    setEditing(true);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const shown = Keyboard.addListener('keyboardDidShow', () => {
      setEditing(true);
      scrollRef.current?.scrollTo({ y: 0, animated: false });
    });
    const hidden = Keyboard.addListener('keyboardDidHide', () => setEditing(false));
    return () => { shown.remove(); hidden.remove(); };
  }, []);
  const { categorie } = useLocalSearchParams<{ categorie?: string }>();
  const [scope, setScope] = useState<SearchScope>(() =>
    CATEGORY_IDS.includes(categorie as Category) ? (categorie as Category) : 'alles',
  );

  const savedIds = new Set(collection.items.map((item) => item.id));
  const counts: Record<Category, number> = { muziek: 0, boeken: 0, films: 0 };
  for (const item of collection.items) counts[item.category] += 1;

  const backButton = (
    <SymbolButton
      icon={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
      label={t('friends.back')}
      text={t('friends.back')}
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/interesses'))}
    />
  );

  return (
    <MoodPage tabBar={false} scrollRef={scrollRef}>
      <View onLayout={() => {
        if (editing) scrollRef.current?.scrollTo({ y: 0, animated: false });
      }}>
        {editing ? (
          <View style={styles.compactHeader}>
            {backButton}
            <MoodText variant="label" style={styles.compactTitle}>
              {t('search.titleTop')} {t('search.titleAccent')}
            </MoodText>
          </View>
        ) : <PageHeader
          leading={backButton}
          title={
            <>
              {t('search.titleTop')}{'\n'}
              <Accent>{t('search.titleAccent')}</Accent>
            </>
          }
          intro={t('search.intro')}
        />}
      </View>

      <View style={styles.search}>
        <InterestSearch
          onSearchFocus={revealSearch}
          query={query}
          onChangeQuery={setQuery}
          scope={scope}
          savedIds={savedIds}
          onAdd={collection.add}
        />
        <CategoryChips value={scope} counts={counts} onChange={setScope} gutter={page.gutter} />
      </View>
    </MoodPage>
  );
}

const styles = StyleSheet.create({
  compactHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  compactTitle: {
    flex: 1,
  },
  search: {
    gap: 16,
  },
});
