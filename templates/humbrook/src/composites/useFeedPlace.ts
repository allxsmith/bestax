import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { NavigationType, useLocation, useNavigationType } from 'react-router';

/**
 * Where the feed was at each page the visitor has been to, by its key, and
 * which of its calls that are over showed their words.
 */
const places = new Map<string, { top: number; open: Set<string> }>();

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
  const [openCalls] = useState(() =>
    isReturn ? [...(places.get(key)?.open ?? [])] : []
  );
  const openRef = useRef(new Set(openCalls));
  const onCallToggle = useCallback((id: string, isOpen: boolean) => {
    if (isOpen) openRef.current.add(id);
    else openRef.current.delete(id);
  }, []);
  useLayoutEffect(() => {
    const scroller = scrollerIn(ref.current);
    if (!scroller) return;
    const place = places.get(key);
    // The feed opens at its end, unless the visitor is on their way back.
    if (!hasOpenedRef.current && isReturn && place !== undefined)
      scroller.scrollTo({ top: place.top, behavior: 'instant' });
    // Even on a return, so that what is folded before any scroll is kept.
    places.set(key, { top: scroller.scrollTop, open: openRef.current });
    hasOpenedRef.current = true;
  }, [key, isReturn]);
  return {
    openCalls,
    onCallToggle,
    box: {
      ref,
      onScrollCapture: () => {
        const scroller = scrollerIn(ref.current);
        if (scroller)
          places.set(key, { top: scroller.scrollTop, open: openRef.current });
      },
    },
  };
}
