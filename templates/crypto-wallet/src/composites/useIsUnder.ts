import { useSyncExternalStore } from 'react';

/** Under this many pixels the purse goes above a page, not beside it. */
export const NARROW = 900;

/** Under this many the purse is a page of its own. */
export const PHONE = 640;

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
