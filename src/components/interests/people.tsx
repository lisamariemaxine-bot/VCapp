import { router } from 'expo-router';
import { Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, radius, shadow } from '@/constants/moodboard';
import type { Person } from '@/data/fake-people';
import { useAccount } from '@/hooks/use-account';
import { useLanguage } from '@/hooks/use-language';

import { Avatar } from './avatar';
import { MoodText } from './mood-text';

export function openPerson(person: Person) {
  router.push({ pathname: '/vriend/[id]', params: { id: person.id } });
}

/** A black "Volgen" pill, or a light "Volgend" one once you follow them. */
export function FollowButton({ person, compact = false }: { person: Person; compact?: boolean }) {
  const { friends } = useAccount();
  const { t } = useLanguage();
  const following = friends.isFollowing(person.id);
  return (
    <Pressable
      onPress={() => friends.toggleFollow(person.id)}
      accessibilityRole="button"
      aria-pressed={following}
      accessibilityLabel={t(following ? 'friends.unfollowLabel' : 'friends.followLabel', { name: person.name })}
      // The compact button looks small but still catches a 44pt tap.
      hitSlop={compact ? 6 : undefined}
      style={({ pressed }) => [
        styles.follow,
        compact && styles.followCompact,
        following && styles.followActive,
        pressed && styles.pressed,
      ]}>
      <MoodText variant={compact ? 'item' : 'label'} tone={following ? 'ink' : 'inverse'}>
        {t(following ? 'friends.following' : 'friends.follow')}
      </MoodText>
    </Pressable>
  );
}

/** One person in a list: photo, name and @username open their profile; the button follows them. */
export function PersonRow({ person, onOpen }: { person: Person; onOpen?: () => void }) {
  const { t } = useLanguage();
  return (
    <View style={styles.row}>
      <Pressable
        onPress={() => {
          onOpen?.();
          openPerson(person);
        }}
        accessibilityRole="link"
        accessibilityLabel={t('friends.openProfile', { name: person.name })}
        style={({ pressed }) => [styles.rowMain, pressed && styles.pressed]}>
        <Avatar size={48} interests={person.avatarInterests} />
        <View style={styles.rowText}>
          <MoodText variant="label" numberOfLines={1}>
            {person.name}
          </MoodText>
          <MoodText variant="small" tone="soft" numberOfLines={1}>
            @{person.handle}
            {person.followsYou ? ` · ${t('friends.followsYou')}` : ''}
          </MoodText>
        </View>
      </Pressable>
      <FollowButton person={person} />
    </View>
  );
}

/** A thin card for the "Misschien ken je" row in the feed: photo, name, @username and a small follow button. */
export function PersonCard({ person }: { person: Person }) {
  const { t } = useLanguage();
  return (
    <View style={styles.card}>
      <Pressable
        onPress={() => openPerson(person)}
        accessibilityRole="link"
        accessibilityLabel={t('friends.openProfile', { name: person.name })}
        style={({ pressed }) => [styles.cardMain, pressed && styles.pressed]}>
        <Avatar size={40} interests={person.avatarInterests} />
        <View style={styles.cardText}>
          <MoodText variant="item" numberOfLines={1}>
            {person.name}
          </MoodText>
          <MoodText variant="caption" tone="soft" numberOfLines={1}>
            {person.followsYou ? t('friends.followsYou') : `@${person.handle}`}
          </MoodText>
        </View>
      </Pressable>
      <FollowButton person={person} compact />
    </View>
  );
}

type SheetProps = {
  title: string | null;
  people: Person[];
  onClose: () => void;
};

/** A window with a list of people, like your followers. Closed when `title` is null. */
export function PeopleSheet({ title, people, onClose }: SheetProps) {
  const { t } = useLanguage();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const wide = width >= 640;
  return (
    <Modal visible={title !== null} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={[styles.backdrop, wide ? styles.backdropCentered : { paddingBottom: insets.bottom + 12 }]}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={t('people.close')}
        />
        {title !== null && (
          <View
            role="dialog"
            aria-label={title}
            accessibilityViewIsModal
            style={[styles.sheet, wide && styles.sheetWide, { maxHeight: height - insets.top - 40 }]}>
            <ScrollView contentContainerStyle={styles.sheetContent}>
              <MoodText variant="title" accessibilityRole="header">
                {title}
              </MoodText>
              {people.length === 0 ? (
                <MoodText tone="soft">{t('people.empty')}</MoodText>
              ) : (
                people.map((person) => <PersonRow key={person.id} person={person} onOpen={onClose} />)
              )}
              <Pressable
                onPress={onClose}
                accessibilityRole="button"
                style={({ pressed }) => [styles.close, pressed && styles.pressed]}>
                <MoodText variant="label" tone="inverse">
                  {t('people.close')}
                </MoodText>
              </Pressable>
            </ScrollView>
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rowMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 48,
  },
  rowText: {
    flex: 1,
  },
  card: {
    width: 250,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingLeft: 10,
    paddingRight: 12,
    borderRadius: radius.pill,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.glassEdge,
    boxShadow: shadow.soft,
  },
  cardMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  cardText: {
    flex: 1,
  },
  follow: {
    minHeight: 40,
    minWidth: 92,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.ink,
    borderWidth: 1,
    borderColor: colors.ink,
  },
  followCompact: {
    minHeight: 32,
    minWidth: 76,
    paddingHorizontal: 12,
  },
  followActive: {
    backgroundColor: 'transparent',
    borderColor: 'rgba(17, 17, 17, 0.2)',
  },
  pressed: {
    opacity: 0.7,
  },
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: 12,
    backgroundColor: 'rgba(228, 228, 225, 0.78)',
  },
  backdropCentered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  sheet: {
    borderRadius: 36,
    backgroundColor: colors.sheet,
    boxShadow: shadow.lifted,
    overflow: 'hidden',
  },
  sheetWide: {
    width: 460,
  },
  sheetContent: {
    gap: 16,
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 20,
  },
  close: {
    minHeight: 52,
    marginTop: 6,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.ink,
  },
});
