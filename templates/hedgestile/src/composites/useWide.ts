import { useCallback, useSyncExternalStore } from 'react';

/** Whether the window is this wide, where a chart has room for more names. */
export const useWide = (from = 769) => {
  const query = `(min-width: ${from}px)`;
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    [query]
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches
  );
};
