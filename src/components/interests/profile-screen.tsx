import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { CATEGORIES, type Category, type Interest } from '@/constants/categories';
import { bookArt, colors, filmArt, musicArt, radius, shadow } from '@/constants/moodboard';
import { profileOf, useAccount } from '@/hooks/use-account';
import { useLanguage } from '@/hooks/use-language';
import { describePassion } from '@/utils/passion';

import { Avatar } from './avatar';
import { PeopleSheet } from './people';
import { MoodPage, PageHeader, usePageLayout } from './mood-page';
import { ColorFlow } from './color-flow';
import { MoodText } from './mood-text';
import { PostCard } from './post-card';
import { GridToggle, MediaGrid, PostWindow } from './post-media';
import { SymbolButton } from './symbol-button';

/** The profile tab: photo, name, followers, how much is in each collection, and the settings. */
export function ProfileScreen() {
  const { user, collection, friends, avatar } = useAccount();
  const [peopleList, setPeopleList] = useState<'followers' | 'following' | null>(null);
  const profile = profileOf(user);
  const { language, t } = useLanguage();
  const { wide, columnWidth } = usePageLayout();
  const [mediaOnly, setMediaOnly] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  // Looked up fresh every render, so a new comment shows up in the open window right away.
  const openItem = collection.items.find((item) => item.id === openId) ?? null;
  const author = { id: user.id, name: profile.fullName ?? profile.email ?? '?' };
  const counts: Record<Category, number> = { muziek: 0, boeken: 0, films: 0 };
  for (const item of collection.items) counts[item.category] += 1;
  const total = collection.items.length;

  return (
    <MoodPage
      overlay={
        <>
        <PeopleSheet
          title={
            peopleList === 'followers'
              ? t('profile.followersTitle')
              : peopleList === 'following'
                ? t('profile.followingTitle')
                : null
          }
          people={peopleList === 'followers' ? friends.followers : friends.following}
          onClose={() => setPeopleList(null)}
        />
        <PostWindow
          item={openItem}
          viewerId={user.id}
          onChangeMood={(item, mood) => collection.setMusicMood(item.id, mood)}
          onClose={() => setOpenId(null)}
          onReply={(item, text) => collection.addReply(item.id, author, text)}
          onDelete={(item) => {
            setOpenId(null);
            collection.remove(item.id);
          }}
        />
        </>
      }>
      <PageHeader
        compactText
        beforeTitle={
          <View style={styles.profileSummary}>
            <Pressable accessibilityRole="button" accessibilityLabel={t('profile.changePhoto')}
              onPress={() => router.push('/profiel-bewerken')}>
              <Avatar size={wide ? 128 : 96} interests={collection.items} photoUri={avatar.value.mode === 'photo' ? avatar.value.uri : undefined} />
            </Pressable>
            <View style={styles.follows}>
              <FollowCount
                count={friends.followers.length}
                label={t(friends.followers.length === 1 ? 'profile.follower' : 'profile.followers')}
                onPress={() => setPeopleList('followers')}
              />
              <FollowCount
                count={friends.following.length}
                label={t('profile.following')}
                onPress={() => setPeopleList('following')}
              />
              <View style={styles.follow}>
                <MoodText variant="body">{collection.loaded ? total : '–'}</MoodText>
                <MoodText variant="small" tone="soft">{t('profile.postCount')}</MoodText>
              </View>
            </View>
          </View>
        }
        eyebrow={profile.fullName ? t('profile.eyebrow') : undefined}
        accessory={
          <SymbolButton
            icon={{ ios: 'gearshape', android: 'settings', web: 'settings' }}
            label={t('profile.settings')}
            onPress={() => router.push('/instellingen')}
          />
        }
        intro={profile.bio ?? (collection.loaded ? `${t('profile.passion')} ${describePassion(collection.items, language)}` : undefined)}
        title={profile.fullName ?? t('profile.eyebrow')}
      />

      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/profiel-bewerken')}
        hitSlop={8}
        style={({ pressed }) => [styles.editButton, pressed && styles.followPressed]}>
        <MoodText variant="caption">{t('profile.edit')}</MoodText>
      </Pressable>

      <View style={styles.stats}>
        {CATEGORIES.map((category) => (
          <StatTile
            key={category.id}
            label={category.label[language]}
            count={collection.loaded ? counts[category.id] : null}
            tall={wide}
            art={{ muziek: musicArt, boeken: bookArt, films: filmArt }[category.id]}
            // Different speeds, so the three tiles never flow in step.
            speed={{ muziek: 4, boeken: 5.4, films: 4.7 }[category.id]}
            onPress={() => router.push({ pathname: '/zoeken', params: { categorie: category.id } })}
          />
        ))}
      </View>
      <MoodText tone="soft">
        {collection.loaded
          ? t(total === 1 ? 'profile.totalOne' : 'profile.totalMany', { count: total })
          : t('collection.loading')}
      </MoodText>
      <View style={styles.posts}>
        <View style={styles.postsHeader}>
          <MoodText variant="heading">{t('profile.posts')}</MoodText>
          {collection.items.length > 0 && (
            <GridToggle active={mediaOnly} onPress={() => setMediaOnly((current) => !current)} />
          )}
        </View>
        {collection.items.length === 0 ? (
          <MoodText tone="soft">{t('profile.postsEmpty')}</MoodText>
        ) : mediaOnly ? (
          <MediaGrid items={collection.items} width={columnWidth} onOpen={(item: Interest) => setOpenId(item.id)} />
        ) : (
          collection.items.map((item) => (
            <PostCard
              key={item.id}
              item={item}
              viewerId={user.id}
              onChangeMood={(mood) => collection.setMusicMood(item.id, mood)}
              onReply={(text) => collection.addReply(item.id, author, text)}
              onDelete={() => collection.remove(item.id)}
            />
          ))
        )}
      </View>
    </MoodPage>
  );
}

function FollowCount({ count, label, onPress }: { count: number; label: string; onPress: () => void }) {
  const { t } = useLanguage();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${count} ${label}. ${t('profile.showList', { label })}`}
      style={({ pressed }) => [styles.follow, pressed && styles.followPressed]}>
      <MoodText variant="body">{count}</MoodText>
      <MoodText variant="small" tone="soft">
        {label}
      </MoodText>
    </Pressable>
  );
}

type StatProps = {
  label: string;
  count: number | null;
  tall: boolean;
  /** The category's gradient artwork; `ink` overrides the count's colour where the gradient is dark. */
  art: { paper: string; aura: string; flow: readonly string[]; ink?: string };
  /** Seconds for one sway of the flowing colours. */
  speed: number;
  /** Opens the search page in this category. */
  onPress: () => void;
};

// The name stays outside the tile: on a phone "films & series" wraps onto two lines.
function StatTile({ label, count, tall, art, speed, onPress }: StatProps) {
  const { t } = useLanguage();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={t('profile.searchCategory', { count: count ?? 0, category: label })}
      style={({ pressed }) => [styles.stat, pressed && styles.statPressed]}>
      <View style={[styles.tile, tall && styles.tileTall]}>
        <ColorFlow paper={art.paper} aura={art.aura} flow={art.flow} borderRadius={radius.card - 4} speed={speed} />
        <MoodText variant="display" style={[styles.tileCount, art.ink ? { color: art.ink } : null]}>
          {count ?? '–'}
        </MoodText>
      </View>
      <MoodText variant="label">{label}</MoodText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  editButton: { alignSelf: 'flex-start', minHeight: 28, alignItems: 'center', justifyContent: 'center', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5, backgroundColor: colors.glassStrong, borderWidth: 1, borderColor: colors.line },
  profileSummary: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  follows: { flex: 1, flexDirection: 'row', gap: 8 },
  follow: { flex: 1, minWidth: 0, alignItems: 'center', justifyContent: 'center', gap: 2, minHeight: 44 },
  followPressed: { opacity: 0.6 },
  stats: { flexDirection: 'row', gap: 12 },
  postsHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
  posts: { alignSelf: 'stretch', gap: 12, marginTop: 4 },
  stat: { flex: 1, gap: 10 },
  statPressed: { opacity: 0.85, transform: [{ scale: 0.97 }] },
  tile: { minHeight: 136, padding: 14, justifyContent: 'flex-end', borderRadius: radius.card - 4, overflow: 'hidden', boxShadow: shadow.soft },
  tileTall: { minHeight: 180, padding: 20 },
  tileCount: { lineHeight: 50 },
});
