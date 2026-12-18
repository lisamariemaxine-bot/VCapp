import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, TextInput, View, type TextStyle } from 'react-native';

import { categoryInfo, type Interest } from '@/constants/categories';
import { colors, font, radius, shadow } from '@/constants/moodboard';
import type { Language } from '@/constants/translations';
import { useLanguage } from '@/hooks/use-language';

import type { AvatarInterests } from '@/utils/avatar-gradient';
import type { MusicMood } from '@/constants/music-moods';
import { musicMoodOf } from '@/utils/music-gradient';
import { MusicMoodPicker } from './music-mood-picker';

import { Avatar } from './avatar';
import { CoverArt } from './cover-art';
import { MoodText } from './mood-text';
import { StarRating } from './star-rating';

const hideBrowserFocusRing = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as unknown as TextStyle) : null;

type Props = {
  item: Interest;
  /** Who is signed in: their own comments are shown as "Jij". */
  viewerId: string;
  onReply: (text: string) => void;
  /** Left out for someone else's post: then there is no delete button. */
  onDelete?: () => void;
  /** Shown above the post when it isn't yours, like in the friends feed. Tap it to open their profile. */
  author?: { name: string; handle: string; interests: AvatarInterests; onPress?: () => void };
  /** Inside the post window the card drops its own frame, because the window already is one. */
  bare?: boolean;
  onChangeMood?: (mood: MusicMood) => void;
};

/** One review on the profile: what it is, the stars, when it was posted, and the comments under it. */
export function PostCard({ item, viewerId, onReply, onDelete, author, bare = false, onChangeMood }: Props) {
  const { language, t } = useLanguage();
  const [editingMood, setEditingMood] = useState(false);
  const [replying, setReplying] = useState(false);
  const [draft, setDraft] = useState('');
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const info = categoryInfo(item.category);
  const replies = item.replies ?? [];

  function send() {
    if (!draft.trim()) return;
    onReply(draft);
    setDraft('');
    setReplying(false);
  }

  return (
    <View style={[styles.post, bare && styles.bare]}>
      {author ? (
        <Pressable
          onPress={author.onPress}
          disabled={!author.onPress}
          accessibilityRole={author.onPress ? 'link' : undefined}
          accessibilityLabel={author.onPress ? t('friends.openProfile', { name: author.name }) : undefined}
          style={({ pressed }) => [styles.author, pressed && styles.pressed]}>
          <Avatar size={36} interests={author.interests} />
          <View style={styles.authorText}>
            <MoodText variant="item">{author.name}</MoodText>
            <MoodText variant="caption" tone="soft">
              @{author.handle}
            </MoodText>
          </View>
        </Pressable>
      ) : null}
      <View style={styles.top}>
        <MoodText variant="label" tone="soft">
          {info.label[language]}
        </MoodText>
        {item.postedAt ? (
          <MoodText variant="caption" tone="soft">
            {t('post.postedOn', { date: formatDateTime(item.postedAt, language) })}
          </MoodText>
        ) : null}
      </View>
      {!bare && <View style={styles.albumHeader}>
        <CoverArt category="muziek" title={item.title} artwork={item.artwork} width={88} />
        <View style={styles.albumText}><MoodText variant="title">{item.title}</MoodText><MoodText variant="small" tone="soft">{item.name}</MoodText></View>
      </View>}
      {bare && <MoodText variant="title">{item.title}</MoodText>}
      {bare && item.name ? (
        <MoodText variant="small" tone="soft">
          {info.role[language]} · {item.name}
        </MoodText>
      ) : null}
      {item.rating ? <StarRating value={item.rating} /> : null}
      <MoodText variant="small">{item.comment ?? t('profile.legacyComment')}</MoodText>

      {item.category === 'muziek' && onChangeMood && (
        <View style={styles.moodControls}>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: editingMood }}
            onPress={() => setEditingMood((value) => !value)} style={styles.moodEdit}>
            <MoodText variant="caption">{t('music.changeMood')}</MoodText>
          </Pressable>
          {editingMood && <MusicMoodPicker value={musicMoodOf(item)} onChange={(mood) => { onChangeMood(mood); setEditingMood(false); }} />}
        </View>
      )}
      {replies.length > 0 && (
        <View style={styles.replies}>
          {replies.map((reply) => (
            <View key={reply.id} style={styles.reply}>
              <View style={styles.replyHead}>
                <MoodText variant="item">
                  {reply.authorId === viewerId ? t('replies.you') : reply.authorName}
                </MoodText>
                <MoodText variant="caption" tone="soft">
                  {formatDateTime(reply.postedAt, language)}
                </MoodText>
              </View>
              <MoodText variant="small">{reply.text}</MoodText>
            </View>
          ))}
        </View>
      )}

      {confirmingDelete ? (
        <View style={styles.confirm}>
          <MoodText variant="small">{t('post.deleteConfirm')}</MoodText>
          <View style={styles.footer}>
            <Pressable
              onPress={() => setConfirmingDelete(false)}
              accessibilityRole="button"
              style={({ pressed }) => [styles.footerButton, pressed && styles.pressed]}>
              <MoodText variant="label">{t('post.cancel')}</MoodText>
            </Pressable>
            <Pressable
              onPress={onDelete}
              accessibilityRole="button"
              accessibilityLabel={t('post.deleteLabel', { title: item.title })}
              style={({ pressed }) => [styles.footerButton, styles.deleteButton, pressed && styles.pressed]}>
              <MoodText variant="label" tone="danger">
                {t('post.deleteYes')}
              </MoodText>
            </Pressable>
          </View>
        </View>
      ) : replying ? (
        <View style={styles.composer}>
          <TextInput
            autoFocus
            value={draft}
            onChangeText={setDraft}
            placeholder={t('replies.placeholder')}
            placeholderTextColor={colors.inkHint}
            accessibilityLabel={t('replies.inputLabel', { title: item.title })}
            multiline
            maxLength={300}
            style={[styles.input, hideBrowserFocusRing]}
          />
          <Pressable
            onPress={send}
            disabled={!draft.trim()}
            accessibilityRole="button"
            aria-disabled={!draft.trim()}
            style={({ pressed }) => [styles.send, !draft.trim() && styles.disabled, pressed && styles.pressed]}>
            <MoodText variant="label" tone="inverse">
              {t('replies.send')}
            </MoodText>
          </Pressable>
        </View>
      ) : (
        <View style={styles.footer}>
          <IconButton
            icon={{ ios: 'bubble.left', android: 'chat_bubble', web: 'chat_bubble' }}
            label={t('replies.inputLabel', { title: item.title })}
            count={replies.length}
            onPress={() => setReplying(true)}
          />
          {item.url ? (
            <Pressable
              onPress={() => item.url && Linking.openURL(item.url).catch(() => {})}
              accessibilityRole="link"
              accessibilityLabel={t('post.openSpotifyLabel', { title: item.title })}
              hitSlop={6}
              style={({ pressed }) => [styles.iconButton, styles.iconButtonCount, pressed && styles.pressed]}>
              <SymbolView
                name={{ ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }}
                size={14}
                tintColor={colors.inkSoft}
                weight="medium"
              />
              <MoodText variant="caption" tone="soft">
                {t('post.openSpotify')}
              </MoodText>
            </Pressable>
          ) : null}
          {onDelete ? (
            <IconButton
              icon={{ ios: 'trash', android: 'delete', web: 'delete' }}
              label={t('post.deleteLabel', { title: item.title })}
              danger
              onPress={() => setConfirmingDelete(true)}
            />
          ) : null}
        </View>
      )}
    </View>
  );
}

type IconButtonProps = {
  icon: SymbolViewProps['name'];
  label: string;
  onPress: () => void;
  /** Shown next to the icon when above 0, like the number of comments. */
  count?: number;
  danger?: boolean;
};

// A small round icon button. It looks small, but still catches a 44pt tap.
function IconButton({ icon, label, onPress, count = 0, danger = false }: IconButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      style={({ pressed }) => [styles.iconButton, count > 0 && styles.iconButtonCount, pressed && styles.pressed]}>
      <SymbolView name={icon} size={16} tintColor={danger ? colors.danger : colors.inkSoft} weight="medium" />
      {count > 0 ? (
        <MoodText variant="caption" tone="soft">
          {count}
        </MoodText>
      ) : null}
    </Pressable>
  );
}

// "29 nov. 2026, 14:32" in Dutch, "29 Nov 2026, 14:32" in English.
function formatDateTime(iso: string, language: Language) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString(language === 'nl' ? 'nl-NL' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const styles = StyleSheet.create({
  albumHeader: { flexDirection: 'row', gap: 16, alignItems: 'center', marginVertical: 8 },
  albumText: { flex: 1, gap: 5 },
  moodControls: { gap: 8 },
  moodEdit: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  post: {
    gap: 8,
    padding: 18,
    borderRadius: 24,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.glassEdge,
    boxShadow: shadow.soft,
  },
  author: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 4,
    alignSelf: 'flex-start',
  },
  authorText: {
    gap: 0,
  },
  top: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: 12,
  },
  replies: {
    gap: 10,
    marginTop: 4,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
  },
  reply: {
    gap: 2,
  },
  replyHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  bare: {
    padding: 0,
    borderWidth: 0,
    backgroundColor: 'transparent',
    boxShadow: 'none',
  },
  footer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  iconButton: {
    height: 32,
    minWidth: 32,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
  },
  iconButtonCount: {
    paddingHorizontal: 10,
  },
  footerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
  },
  deleteButton: {
    borderColor: 'transparent',
    backgroundColor: colors.dangerSoft,
  },
  confirm: {
    gap: 6,
    marginTop: 4,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    marginTop: 4,
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.glassEdge,
    backgroundColor: colors.glassStrong,
    color: colors.ink,
    fontFamily: font,
    fontSize: 16,
  },
  send: {
    minHeight: 44,
    paddingHorizontal: 18,
    borderRadius: radius.pill,
    justifyContent: 'center',
    backgroundColor: colors.ink,
  },
  disabled: {
    opacity: 0.4,
  },
  pressed: {
    opacity: 0.7,
  },
});
