import { useLayoutEffect, useRef } from 'react';
import { NavigationType, useLocation, useNavigationType } from 'react-router';

/** Where the feed was at each page the visitor has been to, by its key. */
const places = new Map<string, number>();

const scrollerIn = (feed: HTMLElement | null) =>
  feed?.querySelector('.scroll-area-viewport');

/**
 * Keeps a conversation's place in its feed, for Back and Forward. The feed
 * stays put while a column opens beside it, which has an address of its own.
 */
export function useFeedPlace() {
  const ref = useRef<HTMLDivElement>(null);
  const { key } = useLocation();
  const isReturn = useNavigationType() === NavigationType.Pop;
  const hasOpenedRef = useRef(false);
  useLayoutEffect(() => {
    const scroller = scrollerIn(ref.current);
    if (!scroller) return;
    const place = places.get(key);
    // The feed opens at its end, unless the visitor is on their way back.
    if (!hasOpenedRef.current && isReturn && place !== undefined)
      scroller.scrollTo({ top: place, behavior: 'instant' });
    else places.set(key, scroller.scrollTop);
    hasOpenedRef.current = true;
  }, [key, isReturn]);
  return {
    ref,
    onScrollCapture: () => {
      const scroller = scrollerIn(ref.current);
      if (scroller) places.set(key, scroller.scrollTop);
    },
  };
}
