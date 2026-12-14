import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';

import { supabase } from '@/utils/supabase';

export function useSupabaseAutoRefresh() {
  useEffect(() => {
    // The browser client manages refresh through document visibility itself.
    if (Platform.OS === 'web') return;

    const updateRefresh = (state: string | null | undefined) => {
      if (state === 'active') {
        void supabase.auth.startAutoRefresh();
      } else {
        void supabase.auth.stopAutoRefresh();
      }
    };

    updateRefresh(AppState.currentState);
    const subscription = AppState.addEventListener('change', updateRefresh);
    return () => {
      subscription.remove();
      void supabase.auth.stopAutoRefresh();
    };
  }, []);
}
