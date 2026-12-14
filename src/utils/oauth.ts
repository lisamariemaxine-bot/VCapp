import { supabase } from '@/utils/supabase';

/** Supabase's implicit OAuth flow returns tokens in the URL fragment. */
export async function createSessionFromUrl(url: string) {
  const redirect = new URL(url);
  const fragment = new URLSearchParams(redirect.hash.slice(1));
  const getParam = (name: string) => fragment.get(name) ?? redirect.searchParams.get(name);

  if (getParam('error') || getParam('error_code')) {
    throw new Error(getParam('error_description') ?? 'Google did not authorize this sign-in. Please try again.');
  }

  const accessToken = getParam('access_token');
  const refreshToken = getParam('refresh_token');
  if (!accessToken || !refreshToken) {
    throw new Error('The sign-in response was missing session tokens. Please try again.');
  }

  const { data, error } = await supabase.auth.setSession({
    access_token: accessToken,
    refresh_token: refreshToken,
  });
  if (error) throw error;
  if (!data.session) throw new Error('Unable to create your session. Please try again.');
  return data.session;
}
