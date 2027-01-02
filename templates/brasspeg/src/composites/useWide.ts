import { useSyncExternalStore } from 'react';

/** Wide enough for the list and the open item side by side. */
const WIDE = '(min-width: 1024px)';

const subscribe = (onChange: () => void) => {
  const query = window.matchMedia(WIDE);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};

export const useWide = () =>
  useSyncExternalStore(subscribe, () => window.matchMedia(WIDE).matches);
