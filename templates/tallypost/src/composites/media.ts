import { useSyncExternalStore } from 'react';

// Whether a query fits the window now. AppFrame's nav is a column from Bulma's
// desktop, 1024px, and a drawer below it.
function useMedia(query: string) {
  return useSyncExternalStore(
    onChange => {
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    () => window.matchMedia(query).matches,
    () => false
  );
}

/**
 * One pane at a time, the list or what was picked from it, under a bar with
 * the menu's button. It's every width at which the nav is a drawer.
 */
export const useNarrow = () => useMedia('(max-width: 1023px)');
/** Room for every button's words over a conversation with its list beside it. */
export const useRoomy = () => useMedia('(min-width: 1216px)');
