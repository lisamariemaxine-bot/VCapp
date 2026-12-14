import { SymbolView } from 'expo-symbols';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Keyboard, Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/constants/moodboard';
import type { TranslationKey } from '@/constants/translations';
import { useAccount } from '@/hooks/use-account';
import { useLanguage } from '@/hooks/use-language';
import { prepareProfilePhoto } from '@/utils/prepare-profile-photo';
import type { ProfileAvatar } from '@/utils/profile-avatar';

import { Avatar } from './avatar';
import { ColorStory } from './color-story';
import { MoodText } from './mood-text';

type Props = {
  value: ProfileAvatar;
  onChange: (value: ProfileAvatar) => void;
  disabled: boolean;
  onBusyChange: (busy: boolean) => void;
};

export function ProfilePhotoPicker({ value, onChange, disabled, onBusyChange }: Props) {
  const { collection } = useAccount();
  const insets = useSafeAreaInsets();
  const pendingCamera = useRef<boolean | null>(null);
  const storyScroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const { t } = useLanguage();
  const [busy, setBusy] = useState(false);
  const [optionsVisible, setOptionsVisible] = useState(false);
  const [showColors, setShowColors] = useState(false);
  const [error, setError] = useState<TranslationKey | null>(null);
  const [settingsNeeded, setSettingsNeeded] = useState(false);
  const selecting = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  async function pick(camera: boolean) {
    if (selecting.current || disabled) return;
    selecting.current = true;
    setBusy(true);
    onBusyChange(true);
    setError(null);
    setSettingsNeeded(false);
    Keyboard.dismiss();
    try {
      if (camera && Platform.OS !== 'web') {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!mounted.current) return;
        if (!permission.granted) {
          setError('profile.cameraDenied');
          setSettingsNeeded(!permission.canAskAgain);
          return;
        }
      }
      const options: ImagePicker.ImagePickerOptions = {
        mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 1,
      };
      // The system photo picker grants access only to the selected image.
      const result = camera
        ? await ImagePicker.launchCameraAsync(options)
        : await ImagePicker.launchImageLibraryAsync(options);
      if (!mounted.current || result.canceled) return;
      const asset = result.assets[0];
      if (!asset) throw new Error('No photo selected');
      const photo = await prepareProfilePhoto(asset);
      if (mounted.current) { onChange(photo); setOptionsVisible(false); }
    } catch {
      if (mounted.current) setError(camera ? 'profile.cameraFailed' : 'profile.photoFailed');
    } finally {
      selecting.current = false;
      if (mounted.current) { setBusy(false); onBusyChange(false); }
    }
  }

  function choosePhoto(camera: boolean) {
    if (disabled || busy || pendingCamera.current !== null) return;
    setOptionsVisible(false);
    // iOS must finish dismissing our sheet before presenting the system picker.
    if (Platform.OS === 'ios') pendingCamera.current = camera;
    else void pick(camera);
  }

  function sheetDismissed() {
    const camera = pendingCamera.current;
    pendingCamera.current = null;
    if (camera !== null && mounted.current) void pick(camera);
  }

  const blocked = disabled || busy;
  return (
    <View style={styles.section}>
      <MoodText variant="label">{t('profile.changePhoto')}</MoodText>
      <View style={styles.preview}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('profile.editPhoto')}
          accessibilityState={{ expanded: optionsVisible, disabled: blocked }} disabled={blocked}
          onPress={() => { Keyboard.dismiss(); setShowColors(false); setOptionsVisible((visible) => !visible); }}
          style={({ pressed }) => [(blocked || pressed) && styles.dimmed]}>
          <Avatar size={112} interests={collection.items} photoUri={value.mode === 'photo' ? value.uri : undefined} />
          <View pointerEvents="none" style={styles.pencil}>
            <SymbolView aria-hidden name={{ ios: 'pencil', android: 'edit', web: 'edit' }} size={18} tintColor={colors.ink} />
          </View>
        </Pressable>
      </View>
      <Modal visible={optionsVisible} transparent animationType="slide"
        statusBarTranslucent navigationBarTranslucent
        onRequestClose={() => setOptionsVisible(false)} onDismiss={sheetDismissed}>
        <View style={styles.overlay}>
          <Pressable style={styles.backdrop} accessibilityRole="button"
            accessibilityLabel={t('profile.cancel')} onPress={() => setOptionsVisible(false)} />
          <View accessibilityViewIsModal style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) }]}>
            <View style={styles.handle} />
            <MoodText variant="label" style={styles.title}>{t('profile.editPhoto')}</MoodText>
            <ScrollView ref={storyScroll} key={showColors ? 'colors' : 'options'} bounces={false} contentContainerStyle={styles.sheetContent}>
              {showColors ? <ColorStory items={collection.items} disabled={blocked}
                onBack={() => setShowColors(false)}
                onStepChange={() => storyScroll.current?.scrollTo({ y: 0, animated: false })}
                onUse={() => { onChange({ mode: 'colors' }); setOptionsVisible(false); setError(null); setSettingsNeeded(false); }}
              /> : <>
              <Pressable accessibilityRole="button" disabled={blocked} onPress={() => choosePhoto(true)}
                style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
                <SymbolView aria-hidden name={{ ios: 'camera', android: 'photo_camera', web: 'photo_camera' }} size={24} tintColor={colors.ink} />
                <MoodText variant="item">{t('profile.takePhoto')}</MoodText>
              </Pressable>
              <Pressable accessibilityRole="button" disabled={blocked} onPress={() => choosePhoto(false)}
                style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
                <SymbolView aria-hidden name={{ ios: 'photo', android: 'image', web: 'image' }} size={24} tintColor={colors.ink} />
                <MoodText variant="item">{t('profile.cameraRoll')}</MoodText>
              </Pressable>
              <Pressable accessibilityRole="button" disabled={blocked}
                accessibilityState={{ selected: value.mode === 'colors', disabled: blocked }}
                onPress={() => setShowColors(true)}
                style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
                <SymbolView aria-hidden name={{ ios: 'paintpalette', android: 'palette', web: 'palette' }} size={24} tintColor={colors.ink} />
                <View style={styles.colorText}>
                  <MoodText variant="item">{t('profile.yourColors')}{value.mode === 'colors' ? ' ✓' : ''}</MoodText>
                  <MoodText variant="caption" tone="soft">{t('profile.colorsHint')}</MoodText>
                </View>
              </Pressable>
              <MoodText variant="caption" tone="soft" style={styles.localHint}>{t('profile.photoLocal')}</MoodText>
              <Pressable accessibilityRole="button" onPress={() => setOptionsVisible(false)}
                style={({ pressed }) => [styles.cancel, pressed && styles.pressed]}>
                <MoodText variant="item">{t('profile.cancel')}</MoodText>
              </Pressable>
              </>}
            </ScrollView>
          </View>
        </View>
      </Modal>
      {busy && <MoodText variant="small" accessibilityLiveRegion="polite">{t('profile.photoPreparing')}</MoodText>}
      {error && <MoodText variant="small" tone="danger" accessibilityRole="alert">{t(error)}</MoodText>}
      {settingsNeeded && Platform.OS !== 'web' && (
        <Pressable accessibilityRole="button" style={styles.option}
          onPress={() => void Linking.openSettings().catch(() => setError('profile.settingsFailed'))}>
          <MoodText variant="item">{t('profile.openSettings')}</MoodText>
        </Pressable>
      )}
    </View>
  );
}
const styles = StyleSheet.create({
  section: { gap: 12 },
  pencil: { position: 'absolute', right: -2, bottom: 0, width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.sheet, borderWidth: 2, borderColor: colors.paper },
  preview: { alignItems: 'center', paddingVertical: 8 },
  overlay: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: { backgroundColor: colors.sheet, borderTopLeftRadius: 28, borderTopRightRadius: 28, maxHeight: '85%', width: '100%', maxWidth: 600, alignSelf: 'center' },
  handle: { width: 36, height: 4, borderRadius: 2, backgroundColor: colors.line, alignSelf: 'center', marginTop: 10, marginBottom: 20 },
  title: { textAlign: 'center', paddingHorizontal: 24, paddingBottom: 18 },
  sheetContent: { paddingHorizontal: 12 },
  row: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 16, paddingVertical: 14, borderRadius: 12 },
  colorText: { flex: 1, gap: 4 },
  localHint: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 18 },
  cancel: { minHeight: 48, alignItems: 'center', justifyContent: 'center', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
  pressed: { backgroundColor: colors.glassStrong },
  option: { minHeight: 44, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.glassStrong, borderWidth: 1, borderColor: colors.line },
  dimmed: { opacity: 0.5 },
});
