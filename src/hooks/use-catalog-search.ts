import { useEffect, useState } from 'react';

import { useLanguage } from '@/hooks/use-language';
import { explainSearchError } from '@/utils/search-error';

import type { Interest } from '@/constants/categories';
import { searchCatalog, type SearchScope } from '@/data/catalog';

type Answer = { key: string; results: Interest[]; failed: boolean; reason?: string };

// Wait this long after the last keystroke before asking Spotify, so typing "frank ocean"
// is one search instead of eleven.
const DEBOUNCE_MS = 300;

/**
 * Search while the user types.
 *
 * Every answer remembers which search it belongs to, and older requests are cancelled,
 * so a slow answer can never replace the results of a newer search.
 */
export function useCatalogSearch(query: string, scope: SearchScope) {
  const { language } = useLanguage();
  const [attempt, setAttempt] = useState(0);
  const text = query.trim();
  const key = `${scope}|${text}|${attempt}|${language}`;
  const [answer, setAnswer] = useState<Answer | null>(null);

  useEffect(() => {
    if (!text) return;
    const controller = new AbortController();
    let deadline: ReturnType<typeof setTimeout> | undefined;
    const timer = setTimeout(() => {
      let partialReason: string | undefined;
      deadline = setTimeout(() => {
        setAnswer({ key, results: [], failed: true, reason: explainSearchError('timeout', language) });
        controller.abort();
      }, 25000);
      searchCatalog(text, scope, controller.signal, (error) => {
        partialReason = explainSearchError(error, language);
      }).then(
        (results) => {
          clearTimeout(deadline);
          if (!controller.signal.aborted) setAnswer({ key, results, failed: false, reason: partialReason });
        },
        (error: unknown) => {
          clearTimeout(deadline);
          if (controller.signal.aborted) return;
          const reason = explainSearchError(error, language);
          setAnswer({ key, results: [], failed: true, reason });
        },
      );
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      clearTimeout(deadline);
      controller.abort();
    };
  }, [key, scope, text, language]);

  const current = text && answer?.key === key ? answer : null;
  return {
    active: text.length > 0,
    searching: text.length > 0 && current === null,
    failed: current?.failed ?? false,
    /** Why the search failed, as the music service explained it. */
    reason: current?.reason,
    results: current?.results ?? [],
    retry: () => setAttempt((value) => value + 1),
  };
}
