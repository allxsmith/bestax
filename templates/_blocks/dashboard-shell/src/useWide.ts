import { useSyncExternalStore } from 'react';

// Bulma's desktop breakpoint, where a line's panels sit side by side, and
// its tablet one, where the bar's controls show whole.
const QUERIES = {
  desktop: '(min-width: 1024px)',
  tablet: '(min-width: 769px)',
};

/** Whether the window is at least as wide as a breakpoint, the desktop one unless told. */
export function useWide(breakpoint: keyof typeof QUERIES = 'desktop') {
  const query = QUERIES[breakpoint];
  return useSyncExternalStore(
    onChange => {
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    () => window.matchMedia(query).matches,
    () => true
  );
}
