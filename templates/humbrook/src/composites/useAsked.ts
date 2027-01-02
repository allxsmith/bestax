import { useEffect, useRef, useState } from 'react';
import {
  NavigationType,
  useLocation,
  useNavigation,
  useNavigationType,
  useSearchParams,
} from 'react-router';

/** How long after a change the address follows, in milliseconds. */
const SETTLES = 250;

/**
 * What a page is asked for, such as the words and the filters of a search. It
 * changes at once. The address, for a reload and for Back, follows a moment
 * later, since the auth kit asks who is signed in each time it changes. Call
 * `settle` as a link on the page is pressed, so Back finds the page as it was.
 */
export function useAsked() {
  const { key, search, state } = useLocation();
  const isBack = useNavigationType() === NavigationType.Pop;
  const [, setParams] = useSearchParams();
  const [asked, setAsked] = useState(() => new URLSearchParams(search));

  // Asked for anew by a link, or come back to, rather than followed from here.
  const [shown, setShown] = useState(key);
  if (shown !== key) {
    setShown(key);
    const isOwn = Boolean((state as { isOwn?: boolean } | null)?.isOwn);
    if (!isOwn || isBack) setAsked(new URLSearchParams(search));
  }

  const wanted = asked.toString();
  const isSettled = wanted === new URLSearchParams(search).toString();
  // Nor while another page is opening, which following would call off.
  const isOpening = useNavigation().state !== 'idle';
  const followRef = useRef<number>(undefined);
  useEffect(() => {
    if (isSettled || isOpening) return;
    followRef.current = window.setTimeout(
      () => setParams(wanted, { replace: true, state: { isOwn: true } }),
      SETTLES
    );
    return () => clearTimeout(followRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSettled, isOpening, wanted]);

  /** Sets some of it, each to a value, to several or, if empty, to none. */
  const ask = (changes: Record<string, string | string[]>) =>
    setAsked(now => {
      const next = new URLSearchParams(now);
      for (const [name, value] of Object.entries(changes)) {
        next.delete(name);
        for (const one of [value].flat()) if (one) next.append(name, one);
      }
      return next;
    });

  const settle = () => {
    if (isSettled) return;
    // Following now would call off the page the link is opening.
    clearTimeout(followRef.current);
    const { pathname } = window.location;
    window.history.replaceState(
      window.history.state,
      '',
      wanted ? `${pathname}?${wanted}` : pathname
    );
  };

  return { asked, ask, settle };
}
