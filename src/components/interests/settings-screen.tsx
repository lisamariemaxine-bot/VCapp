import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { SignOutButton } from '@/components/sign-out-button';
import { colors, radius, shadow } from '@/constants/moodboard';
import { profileOf, useAccount } from '@/hooks/use-account';
import { useLanguage } from '@/hooks/use-language';

import { Avatar } from './avatar';
import { Accent, MoodPage, PageHeader } from './mood-page';
import { MoodText } from './mood-text';
import { SymbolButton } from './symbol-button';

/** The settings, opened with the gear on the profile: who is logged in, and logging out. */
export function SettingsScreen() {
  const { user, collection, avatar } = useAccount();
  const profile = profileOf(user);
  const { language, problem, setLanguage, t } = useLanguage();
  const method = user.app_metadata?.provider === 'google'
    ? 'Google'
    : user.app_metadata?.provider === 'email'
      ? t('settings.emailMethod')
      : undefined;

  return (
    <MoodPage tabBar={false}>
      <PageHeader
        leading={
          <SymbolButton
            icon={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
            label={t('settings.back')}
            text={t('nav.profile')}
            onPress={backToProfile}
          />
        }
        title={
          <>
            {t('settings.titleTop')}{'\n'}
            <Accent>{t('settings.titleAccent')}</Accent>
          </>
        }
      />

      <View style={styles.section}>
        <MoodText variant="label" tone="soft">
          {t('settings.account')}
        </MoodText>
        <View style={styles.card}>
          <View style={styles.account}>
            <Avatar size={56} interests={collection.items} photoUri={avatar.value.mode === 'photo' ? avatar.value.uri : undefined} />
            <View style={styles.accountText}>
              <MoodText variant="heading">
                {profile.fullName ?? profile.email ?? t('settings.yourAccount')}
              </MoodText>
              {profile.fullName && profile.email ? <MoodText tone="soft">{profile.email}</MoodText> : null}
              {method ? (
                <MoodText variant="small" tone="soft">
                  {t('settings.loggedInWith')} {method}
                </MoodText>
              ) : null}
            </View>
          </View>
          <SignOutButton />
        </View>
      </View>

      <View style={styles.section}>
        <MoodText variant="label" tone="soft">
          {t('settings.language')}
        </MoodText>
        <MoodText tone="soft">{t('settings.languageDescription')}</MoodText>
        <View style={styles.languageOptions}>
          {(['en', 'nl'] as const).map((option) => {
            const selected = language === option;
            return (
              <Pressable
                key={option}
                onPress={() => setLanguage(option)}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={[styles.languageOption, selected && styles.languageOptionSelected]}>
                <MoodText variant="label" tone={selected ? 'inverse' : 'ink'}>
                  {option === 'en' ? t('settings.english') : t('settings.dutch')}
                </MoodText>
              </Pressable>
            );
          })}
        </View>
        {problem && (
          <MoodText variant="small" tone="danger" accessibilityRole="alert">
            {t(problem === 'load' ? 'settings.languageLoadError' : 'settings.languageSaveError')}
          </MoodText>
        )}
      </View>
    </MoodPage>
  );
}

// Back to the profile. When the settings were opened straight from a link (on the web), there is
// nothing to go back to, so the profile takes their place instead.
function backToProfile() {
  if (router.canGoBack()) router.back();
  else router.replace('/profiel');
}

const styles = StyleSheet.create({
  section: {
    gap: 10,
  },
  card: {
    gap: 20,
    padding: 20,
    borderRadius: radius.card,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.glassEdge,
    boxShadow: shadow.soft,
  },
  account: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  accountText: {
    flex: 1,
    gap: 2,
  },
  languageOptions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  languageOption: {
    minHeight: 46,
    paddingHorizontal: 20,
    borderRadius: radius.pill,
    justifyContent: 'center',
    backgroundColor: colors.glassStrong,
    borderWidth: 1,
    borderColor: colors.glassEdge,
  },
  languageOptionSelected: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
});
