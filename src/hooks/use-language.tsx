import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { translate, type Language, type TranslationKey, type TranslationValues } from '@/constants/translations';

const LANGUAGE_STORAGE_KEY = 'app:language:v1';

type LanguageContextValue = {
  language: Language;
  problem: 'load' | 'save' | null;
  setLanguage: (language: Language) => void;
  t: (key: TranslationKey, values?: TranslationValues) => string;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>('en');
  const [problem, setProblem] = useState<LanguageContextValue['problem']>(null);
  const [ready, setReady] = useState(false);
  const changedByUser = useRef(false);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(LANGUAGE_STORAGE_KEY)
      .then((stored) => {
        if (active && !changedByUser.current && (stored === 'en' || stored === 'nl')) {
          setLanguageState(stored);
        }
      })
      .catch(() => {
        if (active) setProblem('load');
      })
      .finally(() => {
        if (active) setReady(true);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!ready || !changedByUser.current) return;
    AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, language)
      .then(() => setProblem(null))
      .catch(() => setProblem('save'));
  }, [language, ready]);

  const setLanguage = useCallback((next: Language) => {
    changedByUser.current = true;
    setLanguageState(next);
  }, []);
  const t = useCallback(
    (key: TranslationKey, values?: TranslationValues) => translate(language, key, values),
    [language],
  );
  const value = useMemo(
    () => ({ language, problem, setLanguage, t }),
    [language, problem, setLanguage, t],
  );

  return <LanguageContext value={value}>{children}</LanguageContext>;
}

export function useLanguage() {
  const value = use(LanguageContext);
  if (!value) throw new Error('useLanguage needs a LanguageProvider above it');
  return value;
}
