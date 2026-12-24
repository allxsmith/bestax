import { useSyncExternalStore } from 'react';

// Whether the window is phone width, below Bulma's tablet breakpoint, so a
// table can keep fewer columns there.
const QUERY = '(max-width: 768px)';

const subscribe = (onChange: () => void) => {
  const list = window.matchMedia(QUERY);
  list.addEventListener('change', onChange);
  return () => list.removeEventListener('change', onChange);
};

export function useNarrow() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false
  );
}
