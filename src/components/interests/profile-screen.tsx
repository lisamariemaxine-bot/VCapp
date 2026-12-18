import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { type Interest } from '@/constants/categories';
import { colors } from '@/constants/moodboard';
import { profileOf, useAccount } from '@/hooks/use-account';
import { useLanguage } from '@/hooks/use-language';
import { describePassion } from '@/utils/passion';
import { avatarGradient } from '@/utils/avatar-gradient';

import { Avatar } from './avatar';
import { ColorFlow } from './color-flow';
import { PeopleSheet } from './people';
import { MoodPage, PageHeader, usePageLayout } from './mood-page';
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
  const { width: screenWidth } = useWindowDimensions();
  const [mediaOnly, setMediaOnly] = useState(true);
  const [openId, setOpenId] = useState<string | null>(null);
  // Looked up fresh every render, so a new comment shows up in the open window right away.
  const openItem = collection.items.find((item) => item.id === openId) ?? null;
  const author = { id: user.id, name: profile.fullName ?? profile.email ?? '?' };
  const total = collection.items.length;
  const musicBanner = avatarGradient(collection.items.filter((item) => item.category === 'muziek'));
  const avatarSize = wide ? 128 : 96;
  const avatarOverlap = avatarSize / 2 + 4;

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
          <View>
            <View style={[styles.banner, {
              height: wide ? 210 : 160,
              width: screenWidth,
              marginHorizontal: -(screenWidth - columnWidth) / 2,
            }]}>
              <ColorFlow
                paper={musicBanner.backgroundColor}
                aura={musicBanner.backgroundImage}
                flow={[]}
                borderRadius={0}
                animateBase
                motionScale={0.6}
                speed={9}
              />
            </View>
            <View style={[styles.profileSummary, { marginTop: -avatarOverlap }]}>
              <Pressable accessibilityRole="button" accessibilityLabel={t('profile.changePhoto')}
                style={styles.profilePhoto}
                onPress={() => router.push('/profiel-bewerken')}>
                <Avatar size={avatarSize} interests={collection.items} photoUri={avatar.value.mode === 'photo' ? avatar.value.uri : undefined} />
              </Pressable>
              <View style={[styles.follows, { paddingTop: avatarOverlap + 8 }]}>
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

      <View style={styles.musicActions}>
        <Pressable accessibilityRole="button" onPress={() => router.push('/zoeken')} style={styles.editButton}>
          <MoodText variant="label">{language === 'nl' ? '+ Muziek toevoegen' : '+ Add music'}</MoodText>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => router.push('/recommended')} style={styles.editButton}>
          <MoodText variant="label">Recommended ↗</MoodText>
        </Pressable>
      </View>
      <MoodText variant="display">{language === 'nl' ? 'mijn muziek.' : 'my music.'}</MoodText>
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

const styles = StyleSheet.create({
  editButton: { alignSelf: 'flex-start', minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 24, paddingHorizontal: 10, paddingVertical: 5, backgroundColor: colors.glassStrong, borderWidth: 1, borderColor: colors.line },
  banner: { overflow: 'hidden' },
  profilePhoto: { padding: 4, borderRadius: 999, backgroundColor: colors.paper, flexShrink: 0 },
  profileSummary: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingHorizontal: 8 },
  follows: { flex: 1, flexDirection: 'row', gap: 8 },
  follow: { flex: 1, minWidth: 0, alignItems: 'center', justifyContent: 'center', gap: 2, minHeight: 44 },
  followPressed: { opacity: 0.6 },
  musicActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  postsHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
  posts: { alignSelf: 'stretch', gap: 12, marginTop: 4 },
});
