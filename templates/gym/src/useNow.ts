import { useEffect, useReducer } from 'react';

/**
 * The time now, for a component that has to keep up with it: it draws again
 * twice a minute, and when its tab is looked at again.
 */
export function useNow() {
  const [, tick] = useReducer((count: number) => count + 1, 0);
  useEffect(() => {
    const timer = setInterval(tick, 30_000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);
  return new Date();
}
