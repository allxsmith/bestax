import { useSyncExternalStore } from 'react';

// Whether a query fits the window now. Bulma's tablet starts at 769px and its
// desktop at 1024px, where AppFrame's nav is a column too.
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

/** One pane at a time: the list, or what was picked from it. */
export const useNarrow = () => useMedia('(max-width: 768px)');
/** Room for the team's notes beside a conversation. */
export const useWide = () => useMedia('(min-width: 1024px)');
/** Room for every button's words over a conversation with its list beside it. */
export const useRoomy = () => useMedia('(min-width: 1216px)');
