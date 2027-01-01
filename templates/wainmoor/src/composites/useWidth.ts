import { useSyncExternalStore } from 'react';

/**
 * How much room there is: a wide window has the board's figures beside it, a
 * tablet the hours alone, and a phone the hours with nothing written in them.
 */
export type Width = 'phone' | 'tablet' | 'wide';

const PHONE = '(max-width: 768px)';
const WIDE = '(min-width: 1024px)';

const subscribe = (onChange: () => void) => {
  const lists = [PHONE, WIDE].map(query => window.matchMedia(query));
  lists.forEach(list => list.addEventListener('change', onChange));
  return () =>
    lists.forEach(list => list.removeEventListener('change', onChange));
};

const read = (): Width =>
  window.matchMedia(PHONE).matches
    ? 'phone'
    : window.matchMedia(WIDE).matches
      ? 'wide'
      : 'tablet';

export const useWidth = (): Width => useSyncExternalStore(subscribe, read);
