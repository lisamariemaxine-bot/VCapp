import type { Session } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';

import { supabase } from '@/utils/supabase';

export function useSession() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    let authChanged = false;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      authChanged = true;
      setSession(nextSession);
      setLoading(false);
      setError(null);
    });

    void supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active || authChanged) return;
      if (sessionError) throw sessionError;
      setSession(data.session);
      setLoading(false);
    }).catch(() => {
      if (!active || authChanged) return;
      setError('Unable to restore your session. Please try again.');
      setLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [attempt]);

  return { session, loading, error, retry: () => {
    setLoading(true);
    setError(null);
    setAttempt((value) => value + 1);
  } };
}
