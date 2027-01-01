import { useCallback, useState } from 'react';
import {
  fitPage,
  monthFromIndex,
  monthIndex,
  pageHolding,
  pageMonthCount,
} from './dateUtils';

/**
 * The months a range picker's calendar shows when it shows several.
 *
 * The picker holds the first month on show, as `Calendar` does. A move the
 * calendar makes brings its page through `handleMonthChange`. The page stays
 * inside the bounds and the count as they change, and holds the focused day,
 * brought in the way the calendar's keys bring it when focus moves off the
 * page some other way.
 */
export function useRangeCalendarPage(params: {
  /** How many months the caller asked for. */
  monthsToShow: number;
  /** The day the calendar has focus on. */
  focusedDate: Date;
  /**
   * The range the picker mounts with has an end and no start, so the page
   * starts with the focused day's month as its last.
   */
  endsOnFocused: boolean;
  /** The earliest day, already raised to year 1. */
  lowerBound: Date;
  /** The latest day. */
  max: Date | undefined;
}): {
  /** How many months are on show. */
  monthCount: number;
  /** The first month on show for `Calendar`'s `month`, with several months. */
  month: Date | undefined;
  /** `Calendar`'s `onMonthChange`. */
  handleMonthChange: (month: Date) => void;
  /**
   * Brings in a day typed into the field that isn't on show: a start as the
   * first month, so the range runs on from it, and an end as the last, so
   * the range runs up to it.
   */
  showTypedDay: (d: Date, place: 'first' | 'last') => void;
  /** Starts the page from `d`'s month, kept inside `min` and `max`. */
  showPageFrom: (d: Date) => void;
} {
  const { monthsToShow, focusedDate, endsOnFocused, lowerBound, max } = params;
  const monthCount = pageMonthCount(monthsToShow);
  const [pageStart, setPageStart] = useState(() =>
    fitPage(
      monthIndex(focusedDate) - (endsOnFocused ? monthCount - 1 : 0),
      monthCount,
      lowerBound,
      max
    )
  );
  const shownPage = pageHolding(
    focusedDate,
    fitPage(pageStart, monthCount, lowerBound, max),
    monthCount,
    lowerBound,
    max
  );
  if (monthCount > 1 && shownPage !== pageStart) setPageStart(shownPage);
  const handleMonthChange = useCallback(
    (month: Date) => setPageStart(monthIndex(month)),
    []
  );
  const showTypedDay = useCallback(
    (d: Date, place: 'first' | 'last') => {
      if (monthCount < 2) return;
      setPageStart(page =>
        pageHolding(
          d,
          fitPage(page, monthCount, lowerBound, max),
          monthCount,
          lowerBound,
          max,
          place
        )
      );
    },
    [monthCount, lowerBound, max]
  );
  const showPageFrom = useCallback(
    (d: Date) => {
      if (monthCount < 2) return;
      setPageStart(fitPage(monthIndex(d), monthCount, lowerBound, max));
    },
    [monthCount, lowerBound, max]
  );
  return {
    monthCount,
    // One month is the pickers' own calendar, which holds no month.
    month: monthCount > 1 ? monthFromIndex(shownPage) : undefined,
    handleMonthChange,
    showTypedDay,
    showPageFrom,
  };
}
