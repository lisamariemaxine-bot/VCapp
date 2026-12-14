import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useRef, useState } from 'react';

import { avatarStorageKey, DEFAULT_AVATAR, isProfileAvatar, parseProfileAvatar, type ProfileAvatar } from '@/utils/profile-avatar';

/** AccountProvider remounts this hook when the account changes. */
export function useProfileAvatar(userId: string) {
  const [value, setValue] = useState<ProfileAvatar>(DEFAULT_AVATAR);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const alive = useRef(true);
  const saving = useRef(false);
  const key = avatarStorageKey(userId);

  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(key).then((saved) => {
      const restored = parseProfileAvatar(saved);
      if (active) { setValue(restored); setLoadError(false); }
    }).catch(() => {
      if (active) setLoadError(true);
    }).finally(() => {
      if (active) setLoaded(true);
    });
    return () => { active = false; };
  }, [key, attempt]);

  async function save(next: ProfileAvatar) {
    if (!loaded || loadError || saving.current || !isProfileAvatar(next)) throw new Error('Profile photo is not ready');
    saving.current = true;
    try {
      await AsyncStorage.setItem(key, JSON.stringify(next));
      if (alive.current) setValue(next);
    } finally { saving.current = false; }
  }

  return { value, loaded, loadError, save, retry: () => { setLoaded(false); setAttempt((previous) => previous + 1); } };
}
