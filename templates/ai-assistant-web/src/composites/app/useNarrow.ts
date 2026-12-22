import { useSyncExternalStore } from 'react';

// Whether the window is narrower than Bulma's desktop breakpoint, where the
// settings' links move from a column into a panel that slides in.
const QUERY = '(max-width: 1023px)';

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
