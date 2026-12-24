import { useCallback, useEffect, useRef, type RefObject } from 'react';
import { getActiveElementInTree, isEventInside } from '../../helpers/shadowDom';
import { useLatestRef } from '../../helpers/useLatestRef';
import { startOfDay } from './dateUtils';

type Dates = readonly (Date | null)[];

/** The dates by their days, so a new `Date` for a day is no change. */
const daysOf = (dates: Dates): string =>
  dates.map(d => (d ? startOfDay(d).getTime() : '')).join();

const isDate = (d: Date | null): d is Date => !!d && !Number.isNaN(d.getTime());

/**
 * Turns a picker's calendar to a value that changes from outside: one the
 * app sets after the picker mounts, or one a form reset puts back. It turns
 * to the first date the value didn't have before, so taking a date away
 * turns nothing.
 *
 * The turn waits while the user is in the calendar, so the month doesn't move
 * under them, and happens once they've left. They're in a popover's calendar
 * while it's open, and in an inline one while it has focus. A value they
 * pick or type meanwhile takes the waiting turn's place.
 *
 * Safari gives a clicked button no focus, so someone paging an inline
 * calendar there with a mouse isn't seen as being in it.
 *
 * @returns `noteOwn`, which each commit of the picker's own calls first with
 *   the dates it commits, so their coming back as the value turns nothing,
 *   and `noteReset`, which a form reset calls after its commit, since that
 *   one isn't the user's.
 */
export function useFollowValue(params: {
  /** The dates of the value, with `null` for an empty end of a range. */
  dates: Dates;
  /** Whether the calendar is inline rather than in a popover. */
  inline: boolean;
  /** Whether the popover is open. */
  open: boolean;
  /** The element around an inline calendar. */
  containerRef: RefObject<HTMLElement | null>;
  /** Turns the calendar to one of the value's dates. */
  turnTo: (date: Date) => void;
}): { noteOwn: (dates: Dates) => void; noteReset: () => void } {
  const { dates, inline, open, containerRef, turnTo } = params;
  const days = daysOf(dates);
  const latest = useLatestRef({ dates, turnTo });
  const seenRef = useRef(days);
  // What the user committed and the value hasn't shown yet, oldest first: an
  // app can answer late, after they've picked again.
  const ownRef = useRef<string[]>([]);
  const isResetRef = useRef(false);
  const waitingRef = useRef<Date | null>(null);

  const settle = useCallback(() => {
    // A pick the app hasn't taken by now may be one it turned down, so the
    // app setting that date later counts as its own.
    ownRef.current = [];
    const date = waitingRef.current;
    waitingRef.current = null;
    if (date) latest.current.turnTo(date);
  }, [latest]);

  useEffect(() => {
    const before = seenRef.current;
    if (before === days) return;
    seenRef.current = days;
    const isReset = isResetRef.current;
    isResetRef.current = false;
    const own = ownRef.current.indexOf(days);
    ownRef.current = own < 0 ? [] : ownRef.current.slice(own + 1);
    if (own >= 0) {
      waitingRef.current = null;
      return;
    }
    const now = latest.current.dates.filter(isDate);
    const had = isReset ? [] : before.split(',');
    const stillHas = (date: Date | null) =>
      !!date && days.split(',').includes(daysOf([date]));
    waitingRef.current =
      now.find(d => !had.includes(daysOf([d]))) ??
      (stillHas(waitingRef.current) ? waitingRef.current : null);
  }, [days, latest]);

  // After the effect above, so a change and a close in one render turn once.
  useEffect(() => {
    const container = containerRef.current;
    const isInside = inline
      ? !!container?.contains(getActiveElementInTree(container))
      : open;
    if (waitingRef.current && !isInside) settle();
  }, [days, inline, open, containerRef, settle]);

  // A popover that closes ends the user's turn at it.
  useEffect(() => {
    if (!inline && !open) ownRef.current = [];
  }, [inline, open]);

  // Inline, focus moving or a press elsewhere on the page can mean the user
  // left. A blur alone doesn't show it: a browser can send one as the focused
  // day leaves the page, before the calendar focuses the next, or as the
  // focused button is disabled. So a task later, with the calendar's own
  // focus handling done, it looks at where focus is, and a blur from a part
  // that's gone or disabled waits for a press or focus elsewhere.
  useEffect(() => {
    const container = containerRef.current;
    if (!inline || !container) return;
    // Focus moving within a shadow root is heard only there.
    const root = container.getRootNode();
    const page = container.ownerDocument;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const look = (event: Event) => {
      if (!waitingRef.current && !ownRef.current.length) return;
      if (event.type !== 'focusout' && isEventInside(event, container)) return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        const lost =
          event.type === 'focusout' &&
          event.target instanceof Element &&
          (!event.target.isConnected || event.target.matches(':disabled'));
        if (lost) return;
        if (!container.contains(getActiveElementInTree(container))) settle();
      });
    };
    root.addEventListener('focusout', look, true);
    root.addEventListener('focusin', look, true);
    page.addEventListener('pointerdown', look, true);
    return () => {
      clearTimeout(timer);
      root.removeEventListener('focusout', look, true);
      root.removeEventListener('focusin', look, true);
      page.removeEventListener('pointerdown', look, true);
    };
  }, [inline, containerRef, settle]);

  const noteOwn = useCallback((own: Dates) => {
    isResetRef.current = false;
    waitingRef.current = null;
    // The days the value has, or will once the app answers, change nothing.
    const committed = daysOf(own);
    const pending = ownRef.current;
    const last = pending[pending.length - 1] ?? seenRef.current;
    if (committed !== last) pending.push(committed);
  }, []);
  const noteReset = useCallback(() => {
    isResetRef.current = true;
    ownRef.current = [];
  }, []);
  return { noteOwn, noteReset };
}
