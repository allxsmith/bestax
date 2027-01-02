import { useSyncExternalStore } from 'react';

/** Bulma's widths: a phone is under the tablet's. */
export const TABLET = 769;
export const DESKTOP = 1024;

/** Whether the page is narrower than `width` pixels. */
export function useIsUnder(width: number) {
  const query = `(max-width: ${width - 1}px)`;
  return useSyncExternalStore(
    onChange => {
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    () => window.matchMedia(query).matches
  );
}
