import { useSyncExternalStore } from 'react';

const PHONE = window.matchMedia('(max-width: 768px)');

const subscribe = (onChange: () => void) => {
  PHONE.addEventListener('change', onChange);
  return () => PHONE.removeEventListener('change', onChange);
};

/** Whether the window is a phone's, where charts write fewer times. */
export const useIsPhone = () =>
  useSyncExternalStore(subscribe, () => PHONE.matches);
