import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { ActivityIndicator, Button, useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { LanguageProvider, useLanguage } from '@/hooks/use-language';
import { useSession } from '@/hooks/use-session';
import { useSupabaseAutoRefresh } from '@/hooks/use-supabase-auto-refresh';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <LanguageProvider>
      <RootLayoutContent />
    </LanguageProvider>
  );
}

function RootLayoutContent() {
  useSupabaseAutoRefresh();
  const { session, loading, error, retry } = useSession();
  const { t } = useLanguage();
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AnimatedSplashOverlay />
      {loading || error ? (
        <ThemedView style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 16 }}>
          {error ? <>
            <ThemedText accessibilityRole="alert">{t('session.restoreError')}</ThemedText>
            <Button title={t('common.tryAgain')} onPress={retry} />
          </> : <ActivityIndicator accessibilityLabel={t('session.restoring')} />}
        </ThemedView>
      ) : (
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Protected guard={!!session}>
            <Stack.Screen name="(app)" />
          </Stack.Protected>
          <Stack.Protected guard={!session}>
            <Stack.Screen name="login" />
          </Stack.Protected>
        </Stack>
      )}
    </ThemeProvider>
  );
}
