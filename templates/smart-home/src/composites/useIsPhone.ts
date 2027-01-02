import { useSyncExternalStore } from 'react';

const query = window.matchMedia('(max-width: 768px)');
const listen = (listener: () => void) => {
  query.addEventListener('change', listener);
  return () => query.removeEventListener('change', listener);
};

/** Whether the window is a phone's, for a chart that shows fewer labels there. */
export const useIsPhone = () =>
  useSyncExternalStore(listen, () => query.matches);
