import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { focusIfLost } from '../blocks/lost-focus';

type Place = () => HTMLElement | null;

/**
 * Makes a change that takes away the button that was pressed, and hands the
 * focus on to `place` if it went with it.
 */
export function useHandOn() {
  // Set with the change, so the effect comes once the page shows it.
  const [asked, setAsked] = useState<{ place: Place } | null>(null);
  useEffect(() => {
    if (asked) focusIfLost(asked.place());
  }, [asked]);
  return (change: () => void, place: Place) => {
    change();
    setAsked({ place });
  };
}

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
