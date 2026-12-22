import { useSyncExternalStore } from 'react';

// Bulma's desktop breakpoint, where a line's panels sit side by side, its
// tablet one, where the bar's controls show whole, and the width from which a
// phone has room for a panel's heading on one line, as dashboard-shell.css has
// it.
const QUERIES = {
  desktop: '(min-width: 1024px)',
  tablet: '(min-width: 769px)',
  phone: '(min-width: 375px)',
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
