import { useSyncExternalStore } from 'react';

// Whether the window is wide enough for the nav column, a chat and the side
// panel side by side, about 1440px. Narrower, opening the panel folds the
// column to its rail.
const QUERY = '(min-width: 1440px)';

const subscribe = (onChange: () => void) => {
  const list = window.matchMedia(QUERY);
  list.addEventListener('change', onChange);
  return () => list.removeEventListener('change', onChange);
};

export function useWide() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false
  );
}
