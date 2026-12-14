import { router, Stack, useRootNavigationState } from 'expo-router';
import { useEffect, useRef } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { MoodText } from '@/components/interests/mood-text';
import { colors, radius } from '@/constants/moodboard';
import { AccountProvider } from '@/hooks/use-account';
import { useLanguage } from '@/hooks/use-language';
import { useSession } from '@/hooks/use-session';

// The signed-in part of the app: the three tabs, with the settings pushed on top of them.
// Everything in here shares one account and one collection.
export default function AppLayout() {
  const { session, error, retry } = useSession();
  const { t } = useLanguage();
  const navigationState = useRootNavigationState();
  const openedForUser = useRef<string | null>(null);
  const userId = session?.user.id;

  // Once per app load/account: a reload always lands on the profile.
  // Later tab changes and profile saves must not trigger another redirect.
  useEffect(() => {
    if (!navigationState?.key || !userId || error || openedForUser.current === userId) return;
    openedForUser.current = userId;
    router.replace('/profiel');
  }, [navigationState?.key, userId, error]);

  if (error) {
    return (
      <View style={styles.center}>
        <MoodText accessibilityRole="alert">{t('session.restoreError')}</MoodText>
        <Pressable onPress={retry} accessibilityRole="button" style={styles.retry}>
          <MoodText variant="label" tone="inverse">
            {t('common.tryAgain')}
          </MoodText>
        </Pressable>
      </View>
    );
  }

  if (!session) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.ink} accessibilityLabel={t('app.loadingAccount')} />
      </View>
    );
  }

  // A different account gets a fresh provider, so one person's collection never shows up for another.
  return (
    <AccountProvider key={session.user.id} user={session.user}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="instellingen" />
        <Stack.Screen name="profiel-bewerken" />
        <Stack.Screen name="zoeken" />
        <Stack.Screen name="vriend/[id]" />
      </Stack>
    </AccountProvider>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    padding: 24,
    backgroundColor: colors.paper,
  },
  retry: {
    minHeight: 48,
    paddingHorizontal: 22,
    borderRadius: radius.pill,
    justifyContent: 'center',
    backgroundColor: colors.ink,
  },
});
