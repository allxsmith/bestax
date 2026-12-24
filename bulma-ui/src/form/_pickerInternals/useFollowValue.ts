import { useCallback, useEffect, useRef, type RefObject } from 'react';
import { getActiveElementInTree } from '../../helpers/shadowDom';
import { useLatestRef } from '../../helpers/useLatestRef';
import { startOfDay } from './dateUtils';

/** The dates of a value, by their days, so a new `Date` for a day is no change. */
const daysOf = (dates: readonly (Date | null)[]): string =>
  dates.map(d => (d ? startOfDay(d).getTime() : '')).join();

/**
 * Turns a picker's calendar to a value that changes from outside: one the
 * app sets after the picker mounts, or one a form reset puts back.
 *
 * The turn waits while the user is in the calendar, so the month doesn't move
 * under them, and happens as they leave it. They're in a popover's calendar
 * while it's open, and in an inline one while it has focus. A value they
 * pick or type meanwhile takes the waiting turn's place.
 *
 * Safari gives a clicked button no focus, so someone paging an inline
 * calendar there with a mouse isn't seen as being in it.
 *
 * @returns A function each commit of the picker's own calls first with the
 *   dates it commits, so their coming back as the value turns nothing. A
 *   commit that isn't the user's, such as a form reset, calls it with `null`.
 */
export function useFollowValue(params: {
  /** The dates of the value, with `null` for an empty end of a range. */
  dates: readonly (Date | null)[];
  /** Whether the calendar is inline rather than in a popover. */
  inline: boolean;
  /** Whether the popover is open. */
  open: boolean;
  /** The element around an inline calendar. */
  containerRef: RefObject<HTMLElement | null>;
  /** Turns the calendar to the value, which has a date in it. */
  turn: () => void;
}): (dates: readonly (Date | null)[] | null) => void {
  const { dates, inline, open, containerRef, turn } = params;
  const days = daysOf(dates);
  const hasDate = dates.some(d => d && !Number.isNaN(d.getTime()));
  const turnRef = useLatestRef(turn);
  const seenRef = useRef(days);
  const ownRef = useRef<string | null>(null);
  const waitingRef = useRef(false);

  useEffect(() => {
    if (seenRef.current === days) return;
    seenRef.current = days;
    // A commit matches one change of the value, so the app setting those same
    // dates again later counts as its own.
    const isOwn = ownRef.current === days;
    ownRef.current = null;
    waitingRef.current = !isOwn && hasDate;
  }, [days, hasDate]);

  // After the effect above, so a change and a close in one render turn once.
  useEffect(() => {
    if (!waitingRef.current) return;
    const container = containerRef.current;
    const isInside = inline
      ? !!container?.contains(getActiveElementInTree(container))
      : open;
    if (isInside) return;
    waitingRef.current = false;
    turnRef.current();
  }, [days, inline, open, containerRef, turnRef]);

  useEffect(() => {
    const container = containerRef.current;
    if (!inline || !container) return;
    const onFocusOut = (event: FocusEvent) => {
      if (!waitingRef.current) return;
      // Focus that leaves with the window comes back to the same element,
      // which the page still names as the focused one.
      const next = event.relatedTarget ?? getActiveElementInTree(container);
      if (container.contains(next as Node | null)) return;
      waitingRef.current = false;
      turnRef.current();
    };
    container.addEventListener('focusout', onFocusOut);
    return () => container.removeEventListener('focusout', onFocusOut);
  }, [inline, containerRef, turnRef]);

  return useCallback(own => {
    ownRef.current = own && daysOf(own);
    if (own) waitingRef.current = false;
  }, []);
}
