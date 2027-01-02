import { useCallback, useState, useSyncExternalStore } from 'react';

const query = window.matchMedia('(max-width: 768px)');
const listen = (listener: () => void) => {
  query.addEventListener('change', listener);
  return () => query.removeEventListener('change', listener);
};

/** Whether the window is a phone's, for a chart that shows fewer labels there. */
export const useIsPhone = () =>
  useSyncExternalStore(listen, () => query.matches);

/** An element's own width, for a drawing whose words keep one size at any width. */
export function useWidth() {
  const [width, setWidth] = useState(0);
  const ref = useCallback((element: HTMLElement | null) => {
    if (!element) return;
    const observer = new ResizeObserver(([{ contentRect }]) =>
      setWidth(Math.round(contentRect.width))
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}
