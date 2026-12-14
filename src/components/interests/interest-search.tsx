import { useState, type ComponentRef, type Ref } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type TextStyle,
} from 'react-native';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { MusicMood } from '@/constants/music-moods';
import { suggestMusicMood } from '@/utils/music-gradient';

import { CATEGORY_IDS, categoryInfo, type Category, type Interest } from '@/constants/categories';
import { colors, font, radius, shadow } from '@/constants/moodboard';
import { normalizeCatalogText, type SearchScope } from '@/data/catalog';
import { useCatalogSearch } from '@/hooks/use-catalog-search';
import { useLanguage } from '@/hooks/use-language';

import { CoverArt } from './cover-art';
import { MoodText } from './mood-text';
import { MusicMoodPicker } from './music-mood-picker';
import { StarPicker } from './star-rating';

const MAX_VISIBLE = 8;

// Browsers draw their own focus ring inside the pill, even with a zero outline width.
// The pill's dark border already shows focus. React Native's types leave out 'none'
// because only the web uses it.
const hideBrowserFocusRing = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as unknown as TextStyle) : null;

type Props = {
  query: string;
  onChangeQuery: (text: string) => void;
  scope: SearchScope;
  savedIds: Set<string>;
  onAdd: (item: Interest, comment: string, rating: number) => void;
  inputRef?: Ref<ComponentRef<typeof TextInput>>;
  autoFocus?: boolean;
  onSearchFocus?: () => void;
};

/**
 * Search field with instant results. Selecting a result requires a star rating and a comment before it is posted.
 * With scope 'alles' it searches every category; with one category it only searches that one.
 */
export function InterestSearch({ query, onChangeQuery, scope, savedIds, onAdd, inputRef, autoFocus, onSearchFocus }: Props) {
  const search = useCatalogSearch(query, scope);
  const insets = useSafeAreaInsets();
  const { language, t } = useLanguage();
  const [focused, setFocused] = useState(false);
  const [pendingItem, setPendingItem] = useState<Interest | null>(null);
  const [comment, setComment] = useState('');
  const [rating, setRating] = useState(0);
  const [musicMood, setMusicMood] = useState<MusicMood | null>(null);
  const chosenMood = musicMood ?? suggestMusicMood(pendingItem?.title, comment);
  const canPost = rating > 0 && comment.trim() !== '';
  const hint = scope === 'alles' ? t('search.allHint') : categoryInfo(scope).searchHint[language];
  const shown = search.results.slice(0, MAX_VISIBLE);
  const hiddenCount = search.results.length - shown.length;
  const typedTitle = query.trim();
  const customItems: Interest[] = typedTitle
    ? (scope === 'alles' ? CATEGORY_IDS : [scope])
        // Music only comes from Spotify: no self-typed titles there.
        .filter((category) => category !== 'muziek')
        .map((category) => customItem(typedTitle, category))
        .filter(
          (custom) =>
            !search.results.some(
              (result) =>
                result.category === custom.category &&
                normalizeCatalogText(result.title) === normalizeCatalogText(custom.title),
            ),
        )
    : [];

  function selectItem(item: Interest) {
    Keyboard.dismiss();
    setMusicMood(null);
    setPendingItem(item);
  }

  function cancelComment() {
    Keyboard.dismiss();
    setPendingItem(null);
    setComment('');
    setRating(0);
  }

  function postItem() {
    const trimmedComment = comment.trim();
    if (!pendingItem || !trimmedComment || rating < 1) return;
    onAdd(pendingItem.category === 'muziek' ? { ...pendingItem, musicMood: chosenMood } : pendingItem, trimmedComment, rating);
    cancelComment();
  }

  return (
    <View style={styles.wrap}>
      <View style={[styles.field, focused && styles.fieldFocused]}>
        <SearchIcon />
        <TextInput
          ref={inputRef}
          autoFocus={autoFocus}
          value={query}
          onChangeText={onChangeQuery}
          placeholder={hint}
          placeholderTextColor={colors.inkHint}
          accessibilityLabel={hint}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          onSubmitEditing={Keyboard.dismiss}
          onFocus={() => { setFocused(true); onSearchFocus?.(); }}
          onBlur={() => setFocused(false)}
          style={[styles.input, hideBrowserFocusRing]}
        />
        {query.length > 0 && (
          <Pressable
            onPress={() => onChangeQuery('')}
            accessibilityRole="button"
            accessibilityLabel={t('search.clear')}
            hitSlop={8}
            style={styles.clear}>
            <MoodText variant="title" tone="soft" style={styles.clearGlyph}>
              ×
            </MoodText>
          </Pressable>
        )}
      </View>

      {search.active && (
        <View style={styles.panel} accessibilityLiveRegion="polite">
          {search.searching ? (
            <MoodText tone="soft" style={styles.message}>
              {t('search.searching')}
            </MoodText>
          ) : search.failed ? null : shown.length === 0 ? (
            <MoodText tone="soft" style={styles.message}>
              {t('search.noResults', { query: query.trim() })}
            </MoodText>
          ) : (
            shown.map((item, index) => (
              <ResultRow
                key={item.id}
                item={item}
                saved={savedIds.has(item.id)}
                divider={index > 0}
                onAdd={selectItem}
              />
            ))
          )}
          {!search.searching && search.reason && (
            <View style={styles.message}>
              <MoodText accessibilityRole="alert">{search.reason}</MoodText>
              {!search.failed && <MoodText variant="small" tone="soft">{t('search.partial')}</MoodText>}
              <Pressable onPress={search.retry} accessibilityRole="button" style={styles.cancelButton}>
                <MoodText variant="label" style={{ padding: 12 }}>{t('search.retry')}</MoodText>
              </Pressable>
            </View>
          )}
          {!search.searching &&
            customItems.map((item, index) => (
              <ResultRow
                key={item.id}
                item={item}
                saved={savedIds.has(item.id)}
                divider={shown.length > 0 || index > 0}
                custom
                onAdd={selectItem}
              />
            ))}
          {hiddenCount > 0 && (
            <MoodText variant="small" tone="soft" style={styles.more}>
              {t('search.more', { count: hiddenCount })}
            </MoodText>
          )}
        </View>
      )}

      <Modal
        visible={pendingItem !== null}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={cancelComment}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : Platform.OS === 'android' ? 'height' : undefined}
          style={styles.commentBackdrop}>
          <View style={[styles.commentKeyboard, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 }]}>
            <Pressable
              style={StyleSheet.absoluteFill}
              onPress={cancelComment}
              accessibilityRole="button"
              accessibilityLabel={t('post.cancel')}
            />
            <View style={styles.commentSheet}>
              <ScrollView
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : Platform.OS === 'android' ? 'on-drag' : 'none'}
                contentContainerStyle={styles.commentContent}>
                <MoodText variant="heading">{t('post.title')}</MoodText>
                {pendingItem && (
                  <MoodText variant="label" tone="soft">
                    {pendingItem.title}
                  </MoodText>
                )}
                <MoodText>{t('post.ratingQuestion')}</MoodText>
                <StarPicker value={rating} onChange={setRating} />
                <MoodText>{t('post.why')}</MoodText>
                <TextInput
                  accessibilityLabel={t('post.commentLabel')}
                  value={comment}
                  onChangeText={setComment}
                  placeholder={t('post.commentPlaceholder')}
                  placeholderTextColor={colors.inkHint}
                  multiline
                  maxLength={500}
                  textAlignVertical="top"
                  style={styles.commentInput}
                />
                {pendingItem?.category === 'muziek' && (
                  <MusicMoodPicker value={chosenMood} onChange={setMusicMood} preview />
                )}
                {!canPost && (
                  <MoodText variant="small" tone="soft">
                    {t('post.ratingRequired')}
                  </MoodText>
                )}
                <View style={styles.commentActions}>
                  <Pressable
                    onPress={cancelComment}
                    accessibilityRole="button"
                    style={({ pressed }) => [styles.commentButton, styles.cancelButton, pressed && styles.rowPressed]}>
                    <MoodText variant="label">{t('post.cancel')}</MoodText>
                  </Pressable>
                  <Pressable
                    onPress={postItem}
                    disabled={!canPost}
                    accessibilityRole="button"
                    aria-disabled={!canPost}
                    style={({ pressed }) => [
                      styles.commentButton,
                      styles.publishButton,
                      !canPost && styles.publishButtonDisabled,
                      pressed && styles.rowPressed,
                    ]}>
                    <MoodText variant="label" tone="inverse">
                      {t('post.publish')}
                    </MoodText>
                  </Pressable>
                </View>
              </ScrollView>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

type RowProps = {
  item: Interest;
  saved: boolean;
  divider: boolean;
  custom?: boolean;
  onAdd: (item: Interest) => void;
};

// One result: only the title and the name, with a tiny colour preview of its placeholder.
function ResultRow({ item, saved, divider, custom = false, onAdd }: RowProps) {
  const { language, t } = useLanguage();
  return (
    <Pressable
      onPress={() => onAdd(item)}
      disabled={saved}
      accessibilityRole="button"
      aria-disabled={saved}
      accessibilityLabel={
        saved
          ? t('search.alreadySaved', { title: item.title })
          : custom
            ? t('search.addCustom', {
                title: item.title,
                category: categoryInfo(item.category).label[language],
              })
            : t('search.addCatalog', { title: item.title, name: item.name })
      }
      style={({ pressed }) => [styles.row, divider && styles.rowDivider, pressed && styles.rowPressed]}>
      <View style={styles.thumb}>
        <CoverArt category={item.category} title={item.title} artwork={item.artwork} width={item.category === 'muziek' ? 44 : 24} />
      </View>
      <View style={styles.rowText}>
        <MoodText numberOfLines={1}>{item.title}</MoodText>
        <MoodText variant="small" tone="soft" numberOfLines={1}>
          {item.name || t('search.customSubtitle')}
        </MoodText>
      </View>
      <View style={[styles.badge, saved && styles.badgeSaved]}>
        <MoodText variant="label" tone={saved ? 'inverse' : 'ink'} style={styles.badgeGlyph}>
          {saved ? '✓' : '+'}
        </MoodText>
      </View>
    </Pressable>
  );
}

function customItem(title: string, category: Category): Interest {
  return {
    id: `custom:${category}:${normalizeCatalogText(title)}`,
    category,
    title,
    name: '',
  };
}

// A magnifying glass drawn with two shapes, so no icon font is needed.
/**
 * Looks like the search field, but is a button: it opens the separate search page,
 * so the interests tab itself stays calm.
 */
export function SearchLauncher({
  onPress,
  hint,
  compact = false,
}: {
  onPress: () => void;
  /** The grey text inside; "search music, books, films & series" when left out. */
  hint?: string;
  /** A lower field, for inside a collection card. */
  compact?: boolean;
}) {
  const { t } = useLanguage();
  const text = hint ?? t('search.allHint');
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="search"
      accessibilityLabel={hint ? text : t('search.open')}
      style={({ pressed }) => [styles.field, compact && styles.fieldCompact, pressed && styles.fieldFocused]}>
      <SearchIcon />
      <MoodText tone="soft" variant={compact ? 'small' : 'body'} numberOfLines={1} style={styles.launcherText}>
        {text}
      </MoodText>
    </Pressable>
  );
}

function SearchIcon() {
  return (
    <View aria-hidden style={styles.icon}>
      <View style={styles.iconRing} />
      <View style={styles.iconHandle} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 10,
  },
  field: {
    minHeight: 56,
    borderRadius: radius.pill,
    paddingLeft: 20,
    paddingRight: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.glassStrong,
    borderWidth: 1,
    borderColor: colors.glassEdge,
    boxShadow: shadow.soft,
  },
  fieldFocused: {
    borderColor: colors.ink,
  },
  fieldCompact: {
    minHeight: 44,
    paddingLeft: 16,
    gap: 10,
    boxShadow: 'none',
  },
  launcherText: {
    flex: 1,
    color: colors.inkHint,
  },
  input: {
    flex: 1,
    minHeight: 54,
    fontFamily: font,
    fontSize: 16,
    color: colors.ink,
  },
  clear: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearGlyph: {
    lineHeight: 30,
  },
  panel: {
    borderRadius: 28,
    paddingVertical: 6,
    backgroundColor: colors.glassStrong,
    borderWidth: 1,
    borderColor: colors.glassEdge,
    boxShadow: shadow.soft,
    overflow: 'hidden',
  },
  message: {
    gap: 4,
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  more: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12,
  },
  row: {
    minHeight: 64,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  rowDivider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
  },
  rowPressed: {
    backgroundColor: 'rgba(17, 17, 17, 0.04)',
  },
  thumb: {
    width: 44,
    alignItems: 'center',
  },
  rowText: {
    flex: 1,
    gap: 1,
  },
  badge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.line,
  },
  badgeSaved: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  badgeGlyph: {
    fontSize: 18,
    lineHeight: 20,
  },
  icon: {
    width: 18,
    height: 18,
  },
  iconRing: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: 13,
    height: 13,
    borderRadius: 7,
    borderWidth: 1.6,
    borderColor: colors.ink,
  },
  iconHandle: {
    position: 'absolute',
    left: 10.5,
    top: 13,
    width: 7,
    height: 1.6,
    borderRadius: 1,
    backgroundColor: colors.ink,
    transform: [{ rotate: '45deg' }],
  },
  commentBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(17, 17, 17, 0.36)',
  },
  commentKeyboard: {
    flex: 1,
    minHeight: 0,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  commentSheet: {
    width: '100%',
    maxWidth: 480,
    maxHeight: '100%',
    flexShrink: 1,
    overflow: 'hidden',
    borderRadius: 28,
    backgroundColor: colors.sheet,
    boxShadow: shadow.lifted,
  },
  commentContent: {
    gap: 12,
    padding: 24,
  },
  commentInput: {
    minHeight: 120,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.glassEdge,
    backgroundColor: colors.glassStrong,
    color: colors.ink,
    fontFamily: font,
    fontSize: 16,
  },
  commentActions: {
    flexDirection: 'row',
    gap: 10,
  },
  commentButton: {
    flex: 1,
    minHeight: 52,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: {
    borderWidth: 1,
    borderColor: colors.line,
  },
  publishButton: {
    backgroundColor: colors.ink,
  },
  publishButtonDisabled: {
    opacity: 0.4,
  },
});
