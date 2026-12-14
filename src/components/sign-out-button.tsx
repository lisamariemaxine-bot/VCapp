import { useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { MoodText } from '@/components/interests/mood-text';
import { colors, radius } from '@/constants/moodboard';
import { useLanguage } from '@/hooks/use-language';
import { supabase } from '@/utils/supabase';

export function SignOutButton() {
  const { t } = useLanguage();
  const submitting = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signOut() {
    if (submitting.current) return;
    submitting.current = true;
    setPending(true);
    setError(null);
    try {
      const { error: signOutError } = await supabase.auth.signOut({ scope: 'local' });
      if (signOutError) throw signOutError;
    } catch {
      setError(t('signout.error'));
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  return (
    <View style={styles.wrap}>
      <Pressable
        onPress={() => void signOut()}
        disabled={pending}
        accessibilityRole="button"
        aria-disabled={pending}
        style={({ pressed }) => [styles.button, (pressed || pending) && styles.dimmed]}>
        <MoodText variant="label">{t(pending ? 'signout.signingOut' : 'signout.signOut')}</MoodText>
      </Pressable>
      {error && (
        <MoodText variant="small" tone="danger" accessibilityRole="alert">
          {error}
        </MoodText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 8,
    alignItems: 'flex-start',
  },
  button: {
    minHeight: 48,
    paddingHorizontal: 22,
    borderRadius: radius.pill,
    justifyContent: 'center',
    backgroundColor: colors.glassStrong,
    borderWidth: 1,
    borderColor: colors.line,
  },
  dimmed: {
    opacity: 0.6,
  },
});
