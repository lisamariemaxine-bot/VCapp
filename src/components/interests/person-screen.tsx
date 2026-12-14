import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { findPerson } from '@/data/fake-people';
import { profileOf, useAccount } from '@/hooks/use-account';
import { useLanguage } from '@/hooks/use-language';

import { Avatar } from './avatar';
import { Accent, MoodPage, PageHeader, usePageLayout } from './mood-page';
import { MoodText } from './mood-text';
import { FollowButton } from './people';
import { PostCard } from './post-card';
import { SymbolButton } from './symbol-button';

/** Someone else's profile: who they are, follow or unfollow them, and their posts. */
export function PersonScreen({ id }: { id: string }) {
  const { user, friends } = useAccount();
  const profile = profileOf(user);
  const { language, t } = useLanguage();
  const { wide } = usePageLayout(false);
  const person = findPerson(id);
  const me = { id: user.id, name: profile.fullName ?? profile.email ?? '?' };

  const back = (
    <SymbolButton
      icon={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
      label={t('friends.back')}
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
    />
  );

  if (!person) {
    return (
      <MoodPage tabBar={false}>
        <PageHeader leading={back} title={t('friends.notFound')} />
      </MoodPage>
    );
  }

  const [firstName, ...otherNames] = person.name.split(/\s+/);
  // Following them adds you to their followers.
  const followerCount = person.followerCount + (friends.isFollowing(person.id) ? 1 : 0);
  const posts = friends.postsOf(person);

  return (
    <MoodPage tabBar={false}>
      <PageHeader
        leading={back}
        accessory={<Avatar size={wide ? 96 : 72} interests={person.avatarInterests} />}
        eyebrow={`@${person.handle}`}
        title={
          <>
            {firstName}
            {otherNames.length > 0 && (
              <>
                {' '}
                <Accent>{otherNames.join(' ')}</Accent>
              </>
            )}
          </>
        }
        intro={person.bio[language]}
      />

      <View style={styles.follows}>
        <Count count={followerCount} label={t(followerCount === 1 ? 'profile.follower' : 'profile.followers')} />
        <Count count={person.followingCount} label={t('profile.following')} />
        <View style={styles.followButton}>
          <FollowButton person={person} />
        </View>
      </View>
      {person.followsYou ? (
        <MoodText variant="small" tone="soft">
          {t('friends.followsYou')}
        </MoodText>
      ) : null}

      <View style={styles.posts}>
        <MoodText variant="heading">{t('friends.posts')}</MoodText>
        {posts.length === 0 ? (
          <MoodText tone="soft">{t('friends.postsEmpty')}</MoodText>
        ) : (
          posts.map((item) => (
            <PostCard
              key={item.id}
              item={item}
              viewerId={user.id}
              onReply={(text) => friends.addReply(item.id, me, text)}
            />
          ))
        )}
      </View>
    </MoodPage>
  );
}

function Count({ count, label }: { count: number; label: string }) {
  return (
    <View>
      <MoodText variant="body">{count}</MoodText>
      <MoodText variant="small" tone="soft">
        {label}
      </MoodText>
    </View>
  );
}

const styles = StyleSheet.create({
  follows: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 28,
  },
  followButton: {
    marginLeft: 'auto',
  },
  posts: {
    gap: 12,
    marginTop: 4,
  },
});
