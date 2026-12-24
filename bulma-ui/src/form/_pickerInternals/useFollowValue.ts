import { useCallback, useEffect, useRef, type RefObject } from 'react';
import { getActiveElementInTree, isEventInside } from '../../helpers/shadowDom';
import { useLatestRef } from '../../helpers/useLatestRef';
import { startOfDay } from './dateUtils';

type Dates = readonly (Date | null)[];

const isDate = (d: Date | null): d is Date => !!d && !Number.isNaN(d.getTime());

/** A turn that waits: the date to turn to, and its place in the value. */
interface Turn {
  date: Date;
  place: number;
}

/**
 * Turns a picker's calendar to a value that changes from outside: one the
 * app sets after the picker mounts, or one a form reset puts back. It turns
 * to the first date the value didn't have before, so taking a date away
 * turns nothing. Dates are compared by their periods, so a new `Date` for
 * the same day, week or month is no change.
 *
 * The turn waits while the user is in the calendar, so the month doesn't move
 * under them, and happens once they've left. They're in a popover's calendar
 * while it's open, and in an inline one while it has focus. A date they pick
 * or type meanwhile takes the waiting turn's place.
 *
 * Safari gives a clicked button no focus, so someone paging an inline
 * calendar there with a mouse isn't seen as being in it.
 */
export function useFollowValue(params: {
  /** The dates of the value, with `null` for an empty end of a range. */
  dates: Dates;
  /**
   * Whether the dates are a range's two ends, each compared with that end
   * before, rather than a list, where a date counts wherever it was.
   */
  isRange?: boolean;
  /** The first day of what a pick of a day takes. A day itself by default. */
  unitOf?: (d: Date) => Date;
  /** Whether the calendar is inline rather than in a popover. */
  inline: boolean;
  /** Whether the popover is open. */
  open: boolean;
  /** The element around an inline calendar. */
  containerRef: RefObject<HTMLElement | null>;
  /** Turns the calendar to one of the value's dates, by its place in it. */
  turnTo: (date: Date, place: number) => void;
}): {
  /**
   * Each commit of the picker's own calls this first with the dates it
   * commits, so their coming back as the value turns nothing.
   */
  noteOwn: (dates: Dates) => void;
  /** A first pick of a range, which commits nothing yet. */
  noteStart: () => void;
  /**
   * A form reset calls this after its commit, which isn't the user's, with
   * the dates as the caller gave them.
   */
  noteReset: (dates: Dates) => void;
} {
  const {
    dates,
    isRange = false,
    unitOf = startOfDay,
    inline,
    open,
    containerRef,
    turnTo,
  } = params;
  const keyOf = (d: Date | null | undefined) =>
    d ? unitOf(d).getTime() : null;
  const isSame = (a: Dates, b: Dates) =>
    a.length === b.length &&
    a.every((d, i) => Object.is(keyOf(d), keyOf(b[i])));
  /** The first date of `now` that `before` doesn't have. */
  const firstNew = (before: Dates, now: Dates): Turn | null => {
    const place = now.findIndex(
      (d, i) =>
        isDate(d) &&
        (isRange
          ? keyOf(before[i]) !== keyOf(d)
          : !before.some(b => keyOf(b) === keyOf(d)))
    );
    const date = now[place];
    return date ? { date, place } : null;
  };
  const latestRef = useLatestRef({ dates, inline, isSame, firstNew, turnTo });
  const seenRef = useRef(dates);
  // What the user committed and the value hasn't shown yet, oldest first: an
  // app can answer late, after they've picked again.
  const ownRef = useRef<Dates[]>([]);
  const resetRef = useRef<Dates | null>(null);
  const waitingRef = useRef<Turn | null>(null);
  // The value before the change a turn waits for, so that of several changes
  // the user hasn't been shown, the first new date is still the one.
  const beforeRef = useRef(dates);

  const settle = useCallback(() => {
    // A pick the app hasn't taken by now may be one it turned down, so the
    // app setting that date later counts as its own.
    ownRef.current = [];
    const turn = waitingRef.current;
    waitingRef.current = null;
    if (turn) latestRef.current.turnTo(turn.date, turn.place);
  }, [latestRef]);

  // By time, since a list or a date written inline is a new one each render.
  const times = dates.map(d => d?.getTime() ?? '').join();
  useEffect(() => {
    const { dates: now, isSame, firstNew } = latestRef.current;
    const seen = seenRef.current;
    seenRef.current = now;
    if (isSame(seen, now)) return;
    const reset = resetRef.current;
    resetRef.current = null;
    const own = ownRef.current.findIndex(d => isSame(d, now));
    ownRef.current = own < 0 ? [] : ownRef.current.slice(own + 1);
    if (reset) {
      waitingRef.current = firstNew([], reset);
      beforeRef.current = seen;
      return;
    }
    const isWaiting = !!waitingRef.current;
    if (own >= 0 && !isWaiting) return;
    if (!isWaiting) beforeRef.current = seen;
    waitingRef.current = firstNew(beforeRef.current, now);
  }, [times, latestRef]);

  // After the effect above, so a change and a close in one render turn once.
  useEffect(() => {
    const container = containerRef.current;
    const isInside = inline
      ? !!container?.contains(getActiveElementInTree(container))
      : open;
    if (waitingRef.current && !isInside) settle();
  }, [times, inline, open, containerRef, settle]);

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

  const noteOwn = useCallback(
    (own: Dates) => {
      const { isSame, firstNew } = latestRef.current;
      resetRef.current = null;
      const pending = ownRef.current;
      const last = pending[pending.length - 1] ?? seenRef.current;
      // The value as it is, or will be once the app answers, changes nothing:
      // a new time of day leaves a waiting turn waiting, and so does taking
      // a date away.
      if (isSame(last, own)) return;
      if (firstNew(last, own)) waitingRef.current = null;
      pending.push(own);
    },
    [latestRef]
  );
  const noteStart = useCallback(() => {
    // Turning would lose the start. A popover that closes has lost it anyway.
    if (latestRef.current.inline) waitingRef.current = null;
  }, [latestRef]);
  const noteReset = useCallback((back: Dates) => {
    resetRef.current = back;
    ownRef.current = [];
  }, []);
  return { noteOwn, noteStart, noteReset };
}
