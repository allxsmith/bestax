import { useSyncExternalStore } from 'react';

/**
 * How much room there is: a phone shows one thing at a time, a tablet opens
 * the replies over the conversation, and a wide window sets them side by side.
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
