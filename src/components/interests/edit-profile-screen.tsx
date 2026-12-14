import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { colors, font } from '@/constants/moodboard';
import type { TranslationKey } from '@/constants/translations';
import { profileOf, useAccount } from '@/hooks/use-account';
import { useLanguage } from '@/hooks/use-language';
import { describePassion } from '@/utils/passion';
import { PROFILE_BIO_LIMIT, PROFILE_NAME_LIMIT, profileUpdate } from '@/utils/profile';
import { supabase } from '@/utils/supabase';

import type { ProfileAvatar } from '@/utils/profile-avatar';
import { ProfilePhotoPicker } from './profile-photo-picker';

import { MoodPage } from './mood-page';
import { MoodText } from './mood-text';

export function EditProfileScreen() {
  const { avatar } = useAccount();
  const { t } = useLanguage();
  if (!avatar.loaded || avatar.loadError) return (
    <MoodPage tabBar={false}>
      <MoodText variant="heading">{t('profile.edit')}</MoodText>
      <MoodText accessibilityRole={avatar.loadError ? 'alert' : undefined}>
        {t(avatar.loadError ? 'profile.photoLoadFailed' : 'profile.photoLoading')}
      </MoodText>
      {avatar.loadError && <Pressable accessibilityRole="button" style={styles.button} onPress={avatar.retry}>
        <MoodText>{t('common.tryAgain')}</MoodText>
      </Pressable>}
      <Pressable accessibilityRole="button" style={styles.button} onPress={() => router.canGoBack() ? router.back() : router.replace('/profiel')}>
        <MoodText>{t('profile.cancel')}</MoodText>
      </Pressable>
    </MoodPage>
  );
  return <EditProfileForm />;
}

function EditProfileForm() {
  const { user, collection, avatar } = useAccount();
  const { language, t } = useLanguage();
  const profile = profileOf(user);
  const [name, setName] = useState(profile.fullName ?? '');
  const [bio, setBio] = useState(profile.bio ?? '');
  const [pending, setPending] = useState(false);
  const [picking, setPicking] = useState(false);
  const [draftAvatar, setDraftAvatar] = useState<ProfileAvatar>(avatar.value);
  const originalFields = useRef({ name: profile.fullName ?? '', bio: profile.bio ?? '' });
  const blocked = pending || picking;
  const [error, setError] = useState<TranslationKey | null>(null);
  const submitting = useRef(false);
  const mounted = useRef(true);
  const bioEdited = useRef(false);

  // Prefill the current generated bio once the collection has loaded, without replacing typing.
  useEffect(() => {
    if (profile.bio === undefined && collection.loaded && !bioEdited.current) {
      const suggestedBio = `${t('profile.passion')} ${describePassion(collection.items, language)}`.slice(0, PROFILE_BIO_LIMIT);
      setBio(suggestedBio);
      originalFields.current.bio = suggestedBio;
      bioEdited.current = true;
    }
  }, [profile.bio, collection.loaded, collection.items, language, t]);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  function close() {
    Keyboard.dismiss();
    if (router.canGoBack()) router.back();
    else router.replace('/profiel');
  }

  async function save() {
    if (submitting.current || picking) return;
    let update;
    try {
      if (name !== originalFields.current.name || bio !== originalFields.current.bio) update = profileUpdate(name, bio);
    } catch (cause) {
      setError(cause instanceof Error && cause.message === 'bio' ? 'profile.bioInvalid' : 'profile.nameInvalid');
      return;
    }
    submitting.current = true;
    setPending(true);
    setError(null);
    Keyboard.dismiss();
    try {
      if (update) {
        const { data, error: saveError } = await supabase.auth.updateUser({ data: update });
        if (saveError) throw saveError;
        if (!data.user) throw new Error('Missing updated user');
        originalFields.current = { name, bio };
      }
      try {
        await avatar.save(draftAvatar);
      } catch {
        if (mounted.current) setError(update ? 'profile.photoSavePartial' : 'profile.photoSaveFailed');
        return;
      }
      // USER_UPDATED refreshes the shared account through useSession.
      if (mounted.current) close();
    } catch (cause) {
      const status = cause && typeof cause === 'object' && 'status' in cause ? cause.status : undefined;
      if (mounted.current) setError(status === 401 || status === 403 ? 'profile.saveSession'
        : status === 429 ? 'profile.saveRateLimit'
          : typeof status === 'number' && status >= 500 ? 'profile.saveServer' : 'profile.saveFailed');
    } finally {
      submitting.current = false;
      if (mounted.current) setPending(false);
    }
  }

  return (
    <MoodPage tabBar={false}>
      <MoodText variant="heading" accessibilityRole="header">{t('profile.edit')}</MoodText>
      <ProfilePhotoPicker value={draftAvatar} onChange={setDraftAvatar} disabled={pending} onBusyChange={setPicking} />
      <View style={styles.field}>
        <MoodText variant="label">{t('profile.name')}</MoodText>
        <TextInput
          accessibilityLabel={t('profile.name')}
          value={name}
          onChangeText={(value) => { setName(value); setError(null); }}
          editable={!blocked}
          maxLength={PROFILE_NAME_LIMIT}
          autoCapitalize="words"
          autoCorrect={false}
          returnKeyType="done"
          onSubmitEditing={Keyboard.dismiss}
          style={styles.input}
        />
        <MoodText variant="caption" tone="soft">{name.length}/{PROFILE_NAME_LIMIT}</MoodText>
      </View>
      <View style={styles.field}>
        <MoodText variant="label">{t('profile.bio')}</MoodText>
        <TextInput
          accessibilityLabel={t('profile.bio')}
          value={bio}
          onChangeText={(value) => { bioEdited.current = true; setBio(value); setError(null); }}
          editable={!blocked}
          maxLength={PROFILE_BIO_LIMIT}
          multiline
          textAlignVertical="top"
          placeholder={t('profile.bioHint')}
          placeholderTextColor={colors.inkHint}
          style={[styles.input, styles.bio]}
        />
        <MoodText variant="caption" tone="soft">{bio.length}/{PROFILE_BIO_LIMIT}</MoodText>
      </View>
      {error && <MoodText tone="danger" accessibilityRole="alert">{t(error)}</MoodText>}
      <View style={styles.actions}>
        <Pressable accessibilityRole="button" disabled={blocked} onPress={close}
          style={({ pressed }) => [styles.button, styles.cancel, (blocked || pressed) && styles.dimmed]}>
          <MoodText variant="label">{t('profile.cancel')}</MoodText>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityState={{ disabled: blocked, busy: blocked }}
          disabled={blocked} onPress={() => void save()}
          style={({ pressed }) => [styles.button, styles.save, (blocked || pressed) && styles.dimmed]}>
          <MoodText variant="label" tone="inverse">{t(pending ? 'profile.saving' : 'profile.save')}</MoodText>
        </Pressable>
      </View>
    </MoodPage>
  );
}

const styles = StyleSheet.create({
  field: { gap: 8 },
  input: { minHeight: 48, padding: 14, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.glassStrong, color: colors.ink, fontFamily: font, fontSize: 16 },
  bio: { minHeight: 112, maxHeight: 160 },
  actions: { flexDirection: 'row', gap: 12 },
  button: { flex: 1, minHeight: 48, padding: 12, alignItems: 'center', justifyContent: 'center', borderRadius: 14 },
  cancel: { backgroundColor: colors.glassStrong, borderWidth: 1, borderColor: colors.line },
  save: { backgroundColor: colors.ink },
  dimmed: { opacity: 0.5 },
});
