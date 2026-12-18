import { makeRedirectUri } from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { type ComponentRef, useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Avatar } from '@/components/interests/avatar';
import { MoodPage, PageHeader } from '@/components/interests/mood-page';
import { MoodText } from '@/components/interests/mood-text';
import { useLanguage } from '@/hooks/use-language';
import { supabase } from '@/utils/supabase';
import { createSessionFromUrl } from '@/utils/oauth';
import { colors, font, radius, shadow } from '@/constants/moodboard';

// The web popup returns to this screen and hands its URL to the opening window.
WebBrowser.maybeCompleteAuthSession();

export default function LoginScreen() {
  const { t, language } = useLanguage();
  const passwordInput = useRef<ComponentRef<typeof TextInput>>(null);
  const submitting = useRef(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pending, setPending] = useState<'login' | 'signup' | 'google' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function submit(action: 'login' | 'signup') {
    if (submitting.current) return;
    setError(null);
    setMessage(null);
    if (!email.trim() || !password) {
      setError(t('login.credentialsRequired'));
      return;
    }
    submitting.current = true;
    setPending(action);
    try {
      const credentials = { email: email.trim(), password };
      const { data, error: authError } = action === 'login'
        ? await supabase.auth.signInWithPassword(credentials)
        : await supabase.auth.signUp(credentials);
      if (authError) throw authError;
      setPassword('');
      if (action === 'signup' && !data.session) {
        setMessage(t('login.confirmEmail'));
      }
    } catch (cause) {
      const detail = cause instanceof Error ? cause.message : t('login.connectionError');
      setError(`${t(action === 'login' ? 'login.loginFailed' : 'login.signupFailed')}: ${detail}`);
    } finally {
      submitting.current = false;
      setPending(null);
    }
  }

  async function continueWithGoogle() {
    if (submitting.current) return;
    submitting.current = true;
    setPending('google');
    setError(null);
    setMessage(null);
    try {
      const redirectTo = makeRedirectUri({ scheme: 'myapp', path: 'login' });
      const { data, error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo, skipBrowserRedirect: true },
      });
      if (oauthError) throw oauthError;
      if (!data.url) throw new Error(t('login.googleStartError'));

      const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
      if (result.type === 'success') {
        // onAuthStateChange in the root layout shows the app after this succeeds.
        await createSessionFromUrl(result.url);
      } else if (result.type === 'cancel' || result.type === 'dismiss') {
        setMessage(t('login.googleCancelled'));
      } else {
        setError(t('login.googleOpenError'));
      }
    } catch (cause) {
      const detail = cause instanceof Error ? cause.message : t('login.connectionError');
      setError(`${t('login.googleLoginFailed')}: ${detail}`);
    } finally {
      submitting.current = false;
      setPending(null);
    }
  }

  return (
    <MoodPage tabBar={false}>
      <View style={styles.content}>
        <PageHeader
          eyebrow="VCapp"
          title={t('login.welcome')}
          intro={t('login.subtitle')}
          accessory={<Avatar size={72} interests={[{ category: 'muziek', musicMood: 'love' }, { category: 'muziek', musicMood: 'dreamy' }]} />}
        />
        <View style={styles.categories}>
          {[language === 'nl' ? 'muziek' : 'music', language === 'nl' ? 'ontdekken' : 'discover', language === 'nl' ? 'jouw collectie' : 'your collection'].map((label) => (
            <View key={label} style={styles.chip}><MoodText variant="caption">{label}</MoodText></View>
          ))}
        </View>
        <View style={styles.form}>
          <View style={styles.field}>
            <MoodText variant="label">{t('login.email')}</MoodText>
            <TextInput accessibilityLabel={t('login.email')} style={styles.input} value={email} onChangeText={setEmail}
              autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email"
              selectionColor={colors.ink} editable={!pending} returnKeyType="next"
              onSubmitEditing={() => passwordInput.current?.focus()} />
          </View>
          <View style={styles.field}>
            <MoodText variant="label">{t('login.password')}</MoodText>
            <TextInput ref={passwordInput} accessibilityLabel={t('login.password')} style={styles.input} value={password}
              onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoCorrect={false}
              selectionColor={colors.ink} autoComplete="current-password" editable={!pending} returnKeyType="go"
              onSubmitEditing={() => void submit('login')} />
          </View>
          {error && <View style={[styles.notice, styles.error]}>
            <MoodText variant="small" tone="danger" accessibilityRole="alert" accessibilityLiveRegion="polite">{error}</MoodText>
          </View>}
          {message && <View style={styles.notice}>
            <MoodText variant="small" accessibilityLiveRegion="polite">{message}</MoodText>
          </View>}
          <LoginButton title={t(pending === 'login' ? 'login.loggingIn' : 'login.logIn')}
            disabled={!!pending} onPress={() => void submit('login')} />
          <LoginButton variant="secondary" title={t(pending === 'signup' ? 'login.creatingAccount' : 'login.signUp')}
            disabled={!!pending} onPress={() => void submit('signup')} />
          <View style={styles.divider}>
            <View style={styles.line} />
            <MoodText variant="caption" tone="soft">{t('login.or')}</MoodText>
            <View style={styles.line} />
          </View>
          <LoginButton variant="secondary" title={t(pending === 'google' ? 'login.signingGoogle' : 'login.continueGoogle')}
            disabled={!!pending} onPress={() => void continueWithGoogle()} />
        </View>
      </View>
    </MoodPage>
  );
}

function LoginButton({ title, disabled, onPress, variant = 'primary' }: {
  title: string;
  disabled: boolean;
  onPress: () => void;
  variant?: 'primary' | 'secondary';
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={({ pressed }) => [styles.button, variant === 'secondary' && styles.secondaryButton,
        disabled && styles.buttonDisabled, pressed && styles.buttonPressed]}>
      <MoodText variant="label" tone={variant === 'primary' ? 'inverse' : 'ink'} style={styles.buttonText}>{title}</MoodText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { width: '100%', maxWidth: 480, alignSelf: 'center', gap: 22, paddingTop: 16 },
  categories: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill, backgroundColor: colors.glass,
    borderWidth: 1, borderColor: colors.glassEdge },
  form: { gap: 16, padding: 22, borderRadius: radius.card, backgroundColor: colors.glass,
    borderWidth: 1, borderColor: colors.glassEdge, boxShadow: shadow.soft },
  field: { gap: 8 },
  input: { borderWidth: 1, borderColor: colors.line, borderRadius: 18, padding: 14, minHeight: 52,
    fontSize: 16, fontFamily: font, color: colors.ink, backgroundColor: colors.glassStrong },
  button: { minHeight: 52, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 18, paddingVertical: 14, backgroundColor: colors.ink },
  secondaryButton: { backgroundColor: colors.glassStrong, borderWidth: 1, borderColor: colors.line },
  buttonDisabled: { opacity: 0.5 },
  buttonPressed: { opacity: 0.75 },
  buttonText: { textAlign: 'center' },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 2 },
  line: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: colors.line },
  notice: { padding: 14, borderRadius: 18, backgroundColor: colors.glassStrong },
  error: { backgroundColor: colors.dangerSoft },
});
