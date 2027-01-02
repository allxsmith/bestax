import { useSyncExternalStore } from 'react';

/** Under this many pixels every building gets its own piece of street. */
export const PHONE = 769;

/** Whether the page is narrower than `width` pixels. */
export function useIsUnder(width: number) {
  const query = `(max-width: ${width - 0.02}px)`;
  return useSyncExternalStore(
    onChange => {
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    () => window.matchMedia(query).matches
  );
}
