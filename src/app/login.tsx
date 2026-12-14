import { makeRedirectUri } from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { type ComponentRef, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useLanguage } from '@/hooks/use-language';
import { useTheme } from '@/hooks/use-theme';
import { supabase } from '@/utils/supabase';
import { createSessionFromUrl } from '@/utils/oauth';
import { colors, font } from '@/constants/moodboard';

// The web popup returns to this screen and hands its URL to the opening window.
WebBrowser.maybeCompleteAuthSession();

export default function LoginScreen() {
  const { t } = useLanguage();
  const theme = useTheme();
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

  const inputStyle = [styles.input, { color: theme.text, backgroundColor: theme.backgroundElement, borderColor: theme.textSecondary }];

  return (
    <ThemedView style={styles.fill}>
      <SafeAreaView style={styles.fill}>
        <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : Platform.OS === 'android' ? 'height' : undefined}>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : Platform.OS === 'android' ? 'on-drag' : 'none'}
            contentContainerStyle={styles.content}>
            <ThemedView style={styles.form}>
              <ThemedText type="title">{t('login.welcome')}</ThemedText>
              <ThemedText themeColor="textSecondary">{t('login.subtitle')}</ThemedText>
              <ThemedText>{t('login.email')}</ThemedText>
              <TextInput accessibilityLabel={t('login.email')} style={inputStyle} value={email} onChangeText={setEmail}
                autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email"
                editable={!pending} returnKeyType="next" onSubmitEditing={() => passwordInput.current?.focus()} />
              <ThemedText>{t('login.password')}</ThemedText>
              <TextInput ref={passwordInput} accessibilityLabel={t('login.password')} style={inputStyle} value={password}
                onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoCorrect={false}
                autoComplete="current-password" editable={!pending} returnKeyType="go"
                onSubmitEditing={() => void submit('login')} />
              {error && <ThemedText accessibilityRole="alert" accessibilityLiveRegion="polite">{error}</ThemedText>}
              {message && <ThemedText accessibilityLiveRegion="polite">{message}</ThemedText>}
              <LoginButton title={t(pending === 'login' ? 'login.loggingIn' : 'login.logIn')} disabled={!!pending} onPress={() => void submit('login')} />
              <LoginButton title={t(pending === 'signup' ? 'login.creatingAccount' : 'login.signUp')} disabled={!!pending} onPress={() => void submit('signup')} />
              <LoginButton title={t(pending === 'google' ? 'login.signingGoogle' : 'login.continueGoogle')}
                disabled={!!pending} onPress={() => void continueWithGoogle()} />
            </ThemedView>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ThemedView>
  );
}

// Like a plain Button, but with its text in Helvetica.
function LoginButton({ title, disabled, onPress }: { title: string; disabled: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      aria-disabled={disabled}
      style={({ pressed }) => [styles.button, disabled && styles.buttonDisabled, pressed && styles.buttonPressed]}>
      <ThemedText type="smallBold" style={styles.buttonText}>{title}</ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  button: { minHeight: 48, borderRadius: 999, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, backgroundColor: colors.ink },
  buttonDisabled: { opacity: 0.5 },
  buttonPressed: { opacity: 0.8 },
  buttonText: { color: '#FFFFFF', fontSize: 16 },
  content: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  form: { width: '100%', maxWidth: 420, alignSelf: 'center', gap: 16 },
  input: { borderWidth: 1, borderRadius: 12, padding: 14, minHeight: 48, fontSize: 16, fontFamily: font },
});
