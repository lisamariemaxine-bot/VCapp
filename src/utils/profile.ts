import type { User } from '@supabase/supabase-js';

export const PROFILE_NAME_LIMIT = 60;
export const PROFILE_BIO_LIMIT = 160;

/** An explicit empty bio stays empty instead of restoring the generated description. */
export function profileOf(user: User) {
  const metadata: Record<string, unknown> = user.user_metadata ?? {};
  const fullName = textOf(metadata.display_name) ?? textOf(metadata.full_name) ?? textOf(metadata.name);
  return {
    fullName,
    firstName: fullName?.split(/\s+/)[0],
    email: user.email,
    bio: typeof metadata.bio === 'string' ? metadata.bio.trim() : undefined,
  };
}

export function profileUpdate(name: string, bio: string) {
  const fullName = name.trim();
  if (!fullName || fullName.length > PROFILE_NAME_LIMIT) throw new Error('name');
  if (bio.length > PROFILE_BIO_LIMIT) throw new Error('bio');
  // Keep the chosen name separate so a later Google sign-in cannot replace it.
  return { display_name: fullName, full_name: fullName, bio: bio.trim() };
}

function textOf(value: unknown) {
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined;
}
