export const MAX_AVATAR_DATA_LENGTH = 512 * 1024;
export type ProfileAvatar = { mode: 'colors' } | { mode: 'photo'; uri: string };
export const DEFAULT_AVATAR: ProfileAvatar = { mode: 'colors' };

export function avatarStorageKey(userId: string) {
  return `profile-avatar:v1:${userId}`;
}

/** Store the image bytes, never a picker cache URI that can disappear after a restart. */
export function isProfileAvatar(value: unknown): value is ProfileAvatar {
  if (!value || typeof value !== 'object' || !('mode' in value)) return false;
  if (value.mode === 'colors') return true;
  return value.mode === 'photo' && 'uri' in value && typeof value.uri === 'string'
    && value.uri.length <= MAX_AVATAR_DATA_LENGTH
    && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(value.uri);
}

export function parseProfileAvatar(saved: string | null): ProfileAvatar {
  if (saved === null) return DEFAULT_AVATAR;
  const value: unknown = JSON.parse(saved);
  if (!isProfileAvatar(value)) throw new Error('Invalid saved profile photo');
  return value;
}
