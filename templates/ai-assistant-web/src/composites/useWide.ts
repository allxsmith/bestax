import { useCallback, useSyncExternalStore } from 'react';

/** Whether a media query matches, kept up to date as the window changes. */
function useQuery(query: string) {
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
    () => window.matchMedia(query).matches,
    () => false
  );
}

/**
 * Whether the window is wide enough for the nav column, a chat and the side
 * panel side by side, about 1440px. Narrower, opening the panel folds the
 * column to its rail.
 */
export const useWide = () => useQuery('(min-width: 1440px)');

/** Whether the nav is a drawer over the page, below Bulma's desktop breakpoint. */
export const useDrawer = () => useQuery('(max-width: 1023px)');

/** Whether the window is narrower than Bulma's tablet breakpoint. */
export const usePhone = () => useQuery('(max-width: 768px)');
