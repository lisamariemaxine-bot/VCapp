import { router } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';

import { CATEGORIES, type Category, type Interest } from '@/constants/categories';
import { colors } from '@/constants/moodboard';
import type { SearchScope } from '@/data/catalog';
import { profileOf, useAccount } from '@/hooks/use-account';
import { useLanguage } from '@/hooks/use-language';

import { CategoryChips } from './category-chips';
import { CollectionCard } from './collection-card';
import { InterestDetail } from './interest-detail';
import { InterestGrid, TILE_GAP } from './interest-grid';
import { SearchLauncher } from './interest-search';
import { Accent, MoodPage, PageHeader, usePageLayout } from './mood-page';
import { MoodText } from './mood-text';

/** The interests tab: a button to the search page, category switcher, and one collection card per category. */
export function InterestsScreen() {
  const { user, collection } = useAccount();
  const { firstName } = profileOf(user);
  const { t } = useLanguage();
  // 'alles' shows the three collection cards; a category shows that card plus everything in it.
  const [view, setView] = useState<SearchScope>('alles');
  const [selected, setSelected] = useState<Interest | null>(null);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const columnRef = useRef<ComponentRef<typeof View>>(null);
  const cardsRef = useRef<ComponentRef<typeof View>>(null);
  const page = usePageLayout();

  const cardPadding = page.wide ? 28 : 16;
  const innerWidth = page.columnWidth - cardPadding * 2;
  const tileWidth = tileSize(innerWidth, page.wide ? 132 : 92);

  const counts: Record<Category, number> = { muziek: 0, boeken: 0, films: 0 };
  for (const item of collection.items) counts[item.category] += 1;
  const total = collection.items.length;
  const sections = view === 'alles' ? CATEGORIES : CATEGORIES.filter((category) => category.id === view);

  function changeView(next: SearchScope) {
    setView(next);
  }

  // Every search, from the big field or a card's +, happens on its own page.
  function openSearch(category?: Category) {
    router.push(category ? { pathname: '/zoeken', params: { categorie: category } } : '/zoeken');
  }

  // The … button: show everything in that category, starting at its card.
  function showAll(category: Category) {
    changeView(category);
    const cards = cardsRef.current;
    const column = columnRef.current;
    if (!cards || !column) return;
    cards.measureLayout(column, (_left, top) => {
      scrollRef.current?.scrollTo({ y: scrollTarget(top, page.top, page.covered), animated: true });
    });
  }

  function removeItem(item: Interest) {
    collection.remove(item.id);
    setSelected(null);
  }

  return (
    <MoodPage
      scrollRef={scrollRef}
      columnRef={columnRef}
      overlay={<InterestDetail item={selected} onClose={() => setSelected(null)} onRemove={removeItem} />}>
      <PageHeader
        eyebrow={firstName ? t('interests.greeting', { name: firstName }) : t('interests.eyebrow')}
        title={
          <>
            {t('interests.titleTop')}{'\n'}
            <Accent>{t('interests.titleAccent')}</Accent>
          </>
        }
        intro={
          total === 0
            ? t('interests.emptyIntro')
            : t(total === 1 ? 'interests.countOne' : 'interests.countMany', { count: total })
        }
      />

      <CategoryChips value={view} counts={counts} onChange={changeView} gutter={page.gutter} />

      {/* Opens the separate search page, which looks through every category at once. */}
      <SearchLauncher onPress={() => openSearch()} />

      {collection.problem && (
        <View style={styles.notice} accessibilityRole="alert">
          <MoodText variant="small">
            {t(collection.problem === 'load' ? 'collection.loadError' : 'collection.saveError')}
          </MoodText>
        </View>
      )}

      {collection.loaded ? (
        <View ref={cardsRef} style={styles.cards}>
          {sections.map((category) => {
            const items = collection.items.filter((item) => item.category === category.id);
            return (
              <View key={category.id} style={styles.cards}>
                <CollectionCard
                  category={category}
                  items={items}
                  width={innerWidth}
                  padding={cardPadding}
                  onSearch={() => openSearch(category.id)}
                  onOpen={setSelected}
                  onShowAll={view === 'alles' ? () => showAll(category.id) : undefined}
                />
                {view !== 'alles' && items.length > 0 && (
                  <InterestGrid items={items} tileWidth={tileWidth} padding={cardPadding} onOpen={setSelected} />
                )}
              </View>
            );
          })}
        </View>
      ) : (
        <ActivityIndicator color={colors.ink} accessibilityLabel={t('collection.loading')} style={styles.loader} />
      )}
    </MoodPage>
  );
}

// Scroll position that puts a spot in the column just below the web tab bar or the status bar.
function scrollTarget(columnY: number, pageTop: number, covered: number) {
  return Math.max(0, pageTop + columnY - covered);
}

// As many tiles per row as fit (at least `minimum` wide each), sharing the leftover space.
function tileSize(available: number, minimum: number) {
  const columns = Math.max(2, Math.floor((available + TILE_GAP) / (minimum + TILE_GAP)));
  return Math.max(40, Math.floor((available - TILE_GAP * (columns - 1)) / columns));
}

const styles = StyleSheet.create({
  cards: {
    gap: 22,
  },
  notice: {
    padding: 14,
    borderRadius: 20,
    backgroundColor: colors.dangerSoft,
  },
  loader: {
    marginTop: 40,
  },
});
