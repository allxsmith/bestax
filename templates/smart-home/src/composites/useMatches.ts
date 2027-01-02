import { useCallback, useSyncExternalStore } from 'react';

/** Whether the window fits a media query, kept up as it turns or is resized. */
export function useMatches(query: string) {
  const listen = useCallback(
    (listener: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener('change', listener);
      return () => list.removeEventListener('change', listener);
    },
    [query]
  );
  return useSyncExternalStore(listen, () => window.matchMedia(query).matches);
}
