import { useCallback, useMemo } from 'react';
import { useIsHydrated } from '../../helpers/useIsHydrated';
import { startOfPeriod } from './dateUtils';
import {
  DEFAULT_DATE_FORMAT,
  DEFAULT_MONTH_FORMAT,
  DEFAULT_QUARTER_FORMAT,
  DEFAULT_YEAR_FORMAT,
  formatDate,
  toIsoValue,
} from './formatters';
import { supportsInputType } from './nativeInputSupport';
import type { DateGranularity, DayOfWeek } from './pickerTypes';
import type { SegmentKind } from './segmentMap';

// What the date field and the range field share about the unit they pick.

/** The `format` each granularity writes by default. A week is its first day. */
export const DEFAULT_FORMATS: Record<DateGranularity, string> = {
  day: DEFAULT_DATE_FORMAT,
  week: DEFAULT_DATE_FORMAT,
  month: DEFAULT_MONTH_FORMAT,
  quarter: DEFAULT_QUARTER_FORMAT,
  year: DEFAULT_YEAR_FORMAT,
};

/**
 * Segments finer than the granularity render but are never edited. A week
 * has no segment of its own, and each segment's keystroke commits, which
 * would move the date to its week's first day under the next keystroke, so a
 * week picker skips them all and takes its date as free text, read as the
 * field is left.
 */
export const SKIPPED_SEGMENTS: Record<
  DateGranularity,
  readonly SegmentKind[] | undefined
> = {
  day: undefined,
  week: [
    'year',
    'month',
    'quarter',
    'day',
    'hours',
    'minutes',
    'seconds',
    'ampm',
  ],
  month: ['day'],
  quarter: ['month', 'day'],
  year: ['month', 'quarter', 'day'],
};

/**
 * How a field that picks `granularity` writes its value. A quarter picker
 * reads `Q` in its format as the quarter, written with `quarterLabel`, the
 * letter its grid shows, and that letter is what the parser and the segmented
 * entry take as `quarter`. Any other picker has none, and `Q` is the letter.
 */
export function usePeriodFormat(
  granularity: DateGranularity,
  quarterLabel: string
) {
  const quarterLetter = granularity === 'quarter' ? quarterLabel : undefined;
  const formatValue = useCallback<typeof formatDate>(
    (d, fmt, locale) => formatDate(d, fmt, locale, quarterLetter),
    [quarterLetter]
  );
  return { formatValue, quarterLetter };
}

/**
 * A value as a hidden form input carries it. A week goes as its first day:
 * only a week that starts on Monday has an ISO week to write.
 */
export const toFormValue = (
  d: Date | null,
  granularity: DateGranularity
): string =>
  d ? toIsoValue(d, granularity === 'week' ? 'day' : granularity) : '';

// The native input each granularity has, where HTML has one.
const NATIVE_TYPES: Record<DateGranularity, string | undefined> = {
  day: 'date',
  week: 'week',
  month: 'month',
  quarter: undefined,
  year: undefined,
};

/**
 * The native input type that picks `granularity`, or `undefined` where there
 * is none to use. The date input is there as it always has been. A month's is
 * used only where the browser implements it, asked after hydration so the
 * server and the first client render agree, and a week's the same way, when
 * the week starts on Monday as the week input's does. HTML has no quarter or
 * year input.
 */
export function useNativeInputType(
  granularity: DateGranularity,
  firstDayOfWeek: DayOfWeek
): string | undefined {
  const hydrated = useIsHydrated();
  const type =
    granularity === 'week' && firstDayOfWeek !== 1
      ? undefined
      : NATIVE_TYPES[granularity];
  if (!type || granularity === 'day') return type;
  return hydrated && supportsInputType(type) ? type : undefined;
}

/**
 * The first day of the week, month, quarter or year `d` falls in, the same
 * `Date` for as long as `d`'s time is the same. At `'day'` it's `d` itself.
 */
export function usePeriodStart(
  d: Date | null,
  granularity: DateGranularity,
  firstDayOfWeek: DayOfWeek
): Date | null {
  const time = d?.getTime();
  const start = useMemo(
    () =>
      time === undefined || granularity === 'day'
        ? null
        : startOfPeriod(new Date(time), granularity, firstDayOfWeek),
    [time, granularity, firstDayOfWeek]
  );
  return granularity === 'day' ? d : start;
}
