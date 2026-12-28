import React, {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  classNames,
  prefixedClassNames,
  usePrefixedClassNames,
} from '../../helpers/classNames';
import { useConfig } from '../../helpers/Config';
import { getActiveElementInTree } from '../../helpers/shadowDom';
import { visuallyHidden } from '../../helpers/statusRegion';
import { useIsHydrated } from '../../helpers/useIsHydrated';
import {
  CalendarDayState,
  DateGranularity,
  DateRangeValue,
  DayOfWeek,
  PickerLabels,
  isPopoverToggleKey,
  mergeLabels,
} from './pickerTypes';
import {
  addDays,
  addMonths,
  addYears,
  buildMonthGrid,
  canCloseRange,
  clampDate,
  FIRST_YEAR,
  fitPage,
  floorMin,
  isDayUnselectable,
  isPeriodUnselectable,
  isSameDay,
  makeDate,
  monthFromIndex,
  monthIndex,
  pageHolding,
  pageMonthCount,
  startOfDay,
  endOfPeriod,
  startOfPeriod,
  weekOfYear,
} from './dateUtils';
import {
  formatDate,
  getDateNumberFormat,
  getDayNames,
  getMonthNames,
} from './formatters';

/** What every calendar takes, whichever way it picks. */
interface CalendarBaseProps {
  focusedDate: Date;
  onFocusedDateChange: (d: Date) => void;
  /**
   * Earliest selectable date. One before year 1, or none, counts as the start
   * of year 1.
   */
  min?: Date;
  max?: Date;
  shouldDisableDate?: (d: Date) => boolean;
  unselectableDates?: Date[];
  firstDayOfWeek?: DayOfWeek;
  locale?: string;
  dayNames?: string[];
  monthNames?: string[];
  nearbyMonthDays?: boolean;
  /**
   * Adds a column before the day grid's days with each week's number, by the
   * numbering `weekOfYear` gives the day the week starts on.
   */
  weekNumbers?: boolean;
  color?: 'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger';
  size?: 'small' | 'medium' | 'large';
  className?: string;
  id?: string;
  /**
   * When true, the day or month grid takes focus as it renders, and again as
   * it comes back from the year list. With or without it, once a grid has
   * focus, focus follows its tab stop from cell to cell.
   */
  autoFocusCell?: boolean;
  /**
   * Counts the picks made beside the calendar, by a preset. Each one drops a
   * range half picked and closes the year list opened from the header, so the
   * calendar shows what was picked, even where that was the value already.
   */
  outsidePicks?: number;
  /** Optional translatable string overrides. */
  labels?: PickerLabels;
  /**
   * Inclusive `[min, max]` year range shown in the year-dropdown view.
   * Defaults to ±100 years around the focused year, clamped by `min`/`max`
   * and never reaching below year 1.
   * At `'year'` granularity the window centres on the year focused when the
   * calendar mounted, so moving focus never reflows the list.
   */
  yearsRange?: [number, number];
  /**
   * What a selection means. `'day'` shows the day grid, and so does `'week'`,
   * where a pick takes the whole week and every day of the picked week is
   * selected; `'month'` shows a month grid for the focused year, with the
   * year list one header click away for jumping, and `'quarter'` that year's
   * four quarters the same way; `'year'` shows the year list as the selection
   * surface. A week, month, quarter or year is disabled when every day in it
   * is, and `onSelect` receives the period's first day, as `onRangeSelect`
   * receives its two ends'.
   */
  granularity?: DateGranularity;
  /**
   * Disable every button the calendar draws, its days and header included,
   * as a disabled fieldset around it does, so nothing can be picked or
   * focused.
   */
  disabled?: boolean;
  /**
   * Pick nothing. Focus still moves through the dates, by key and pointer,
   * and the header still turns the month, but a click, Enter or Space selects
   * no day, month or year.
   */
  readOnly?: boolean;
  /**
   * The first month on show, which takes the month out of `focusedDate`, as
   * the public `Calendar` holds it. Any day in it reads as the month, and at
   * `'month'` granularity as its year. The day grid then shows
   * `monthsToShow` months from it, with the previous button on the first and
   * the next button on the last, and a change of month comes through
   * `onMonthChange` as well as `onFocusedDateChange`: the header's buttons
   * page by `monthsToShow`, a key that takes focus past the months on show
   * brings its month in, and the year list keeps the month and changes the
   * year. A `focusedDate` outside the months on show reads as the same day
   * of the first. Unset, the month on show is `focusedDate`'s, as the pickers
   * have it. The year view ignores it.
   */
  month?: Date;
  /** How many months the day grid shows from `month`. Without `month`, one. */
  monthsToShow?: number;
  /**
   * Called with the new first month on show, by the rules under `month`:
   * its first day, or at `'month'` granularity 1 January of the new year.
   */
  onMonthChange?: (month: Date) => void;
  /**
   * Name each day by its full date in the locale ("Tuesday, October 20,
   * 2026"), and hide the weekday row from assistive technology, since every
   * name carries its weekday. A server and a browser can spell those names
   * differently, so they're added once the page has hydrated, as the
   * weekday names are, and until then a day is named by its number.
   */
  fullDateNames?: boolean;
  /**
   * Builds a day's name from its full-date one, with `fullDateNames`, and
   * the day's number as its cell shows it.
   */
  getDayLabel?: (date: Date, label: string, shownNumber: string) => string;
  /** Draws content inside a day's button, under its number. */
  dayContent?: (date: Date, state: CalendarDayState) => React.ReactNode;
  /** Marks the day and month grids `aria-busy`, while their data loads. */
  busy?: boolean;
}

/** A calendar that picks one day, week, month, quarter or year. */
interface CalendarSingleProps {
  /** The selected date. */
  value: Date | null;
  /** Called with a picked date, or the first day of a picked period. */
  onSelect: (d: Date) => void;
  values?: never;
  maxSelected?: never;
  range?: never;
  onRangeSelect?: never;
  onRangeStart?: never;
  allowDisabledInRange?: never;
}

/** A calendar that picks several days, weeks, months, quarters or years. */
interface CalendarMultipleProps {
  /** The picked dates, as `pickedPeriods` gives them. */
  values: Date[];
  /**
   * Called with a picked date, or the first day of a picked period, whether
   * `values` has it or not: the caller adds it or takes it out.
   */
  onSelect: (d: Date) => void;
  /**
   * How many can be picked. With that many in `values` the others can still
   * be focused, so the keys reach every day, but not picked.
   */
  maxSelected?: number;
  value?: never;
  range?: never;
  onRangeSelect?: never;
  onRangeStart?: never;
  allowDisabledInRange?: never;
}

/** A calendar that picks a range of days, weeks, months, quarters or years. */
interface CalendarRangeProps {
  /**
   * The committed range, start first, which turns on range mode. The grid
   * then picks two days, or two of the periods `granularity` names: the first
   * pick marks a start inside the calendar and commits nothing, and the
   * second calls `onRangeSelect` with both ends. A pick that cannot end the
   * range starts a new one instead: one before the start, or one past a
   * disabled day or period unless `allowDisabledInRange` is set. While a
   * start is pending the grid previews the range to the hovered cell, or to
   * the focused one, and hides the committed one. An end anywhere in a period
   * reads as that period. A range with a start
   * and no end opens with that start pending. Escape takes back a pending pick
   * and stops there, so a popover around the calendar stays open; a pending
   * start that came from `range` is not a pick, and Escape goes on.
   */
  range: DateRangeValue;
  /**
   * Called with both ends once the second is picked: two days, or the first
   * day of each period, so a range of months ends on the first day of its
   * last month.
   */
  onRangeSelect: (start: Date, end: Date) => void;
  /** Called as a range's first pick is made, which waits for its second. */
  onRangeStart?: () => void;
  /**
   * Let a range include days that `shouldDisableDate` or `unselectableDates`
   * disable, or periods whose every day they do. Its ends can still not be.
   */
  allowDisabledInRange?: boolean;
  values?: never;
  maxSelected?: never;
  value?: never;
  onSelect?: never;
}

/**
 * The calendar picks one date through `value` and `onSelect`, several through
 * `values` and `onSelect`, or a range through `range` and `onRangeSelect`, and
 * its props take exactly one pair.
 */
export type CalendarProps = CalendarBaseProps &
  (CalendarSingleProps | CalendarMultipleProps | CalendarRangeProps);

/**
 * Selects the calendar's focused cell, the one tab stop of whichever grid or
 * year list is on show, for a popover to put focus on as it opens. It runs
 * against the whole panel, so it matches only inside the grid or the list.
 */
export const CALENDAR_FOCUSED_CELL =
  '[role="grid"] [data-focused="true"], [role="listbox"] [data-focused-year="true"]';

type CalendarView = 'days' | 'months' | 'years';

// A week is picked on the day grid, and a quarter on the month grid's own
// view, whose cells then hold three months each.
const BASE_VIEW: Record<DateGranularity, CalendarView> = {
  day: 'days',
  week: 'days',
  month: 'months',
  quarter: 'months',
  year: 'years',
};

// Months in rows of three, so the grid is four rows deep, by each cell's
// first month.
const MONTH_ROWS = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [9, 10, 11],
];
// Quarters in one row of four.
const QUARTER_ROWS = [[0, 3, 6, 9]];
// The year list's CSS lays it out four to a row.
const YEARS_PER_ROW = 4;

/**
 * The month grid's keyboard, after the day grid's: arrows move a cell or a
 * row, Home/End go to the row's ends, PageUp/PageDown move a year. Returns
 * the months to move by and the direction to search past disabled cells, or
 * `null` for a key the grid doesn't handle. `col` is the focused cell's
 * column, `perRow` how many cells a row holds and `span` how many months a
 * cell does: one, or a quarter's three. The quarters' one row is a year, so
 * there the up and down arrows move a year too.
 */
function monthStep(
  key: string,
  col: number,
  perRow: number,
  span: number
): [number, 1 | -1] | null {
  switch (key) {
    case 'ArrowLeft':
      return [-span, -1];
    case 'ArrowRight':
      return [span, 1];
    case 'ArrowUp':
      return [-perRow * span, -1];
    case 'ArrowDown':
      return [perRow * span, 1];
    case 'PageUp':
      return [-12, -1];
    case 'PageDown':
      return [12, 1];
    case 'Home':
      return [-col * span, 1];
    case 'End':
      return [(perRow - 1 - col) * span, -1];
    default:
      return null;
  }
}

/**
 * Whether DOM focus should follow a grid's tab stop as it moves: focus is in
 * the grid, or fell to <body> while the grid held it last, as it does when
 * the focused cell leaves the page or becomes disabled. Focus is read in the
 * grid's own tree, so this holds inside a shadow root too.
 */
function focusFollows(grid: HTMLElement, heldLast: boolean): boolean {
  const active = getActiveElementInTree(grid);
  if (grid.contains(active)) return true;
  return heldLast && active === grid.ownerDocument.body;
}

/**
 * Focuses the tab stop, whichever of `grids` holds it. With several months
 * on show only one grid has a tab stop.
 */
function focusTabStop(grids: (HTMLElement | null)[]) {
  for (const grid of grids) {
    grid?.querySelector<HTMLElement>('[data-focused="true"]')?.focus();
  }
}

/**
 * The cell nearest index `i` that `disabled` leaves enabled, `i` itself when
 * it is. At equal distance the later cell wins. With every cell disabled it
 * stays `i`, as there is nothing to reach.
 */
function nearestEnabled(i: number, disabled: boolean[]): number {
  if (!disabled[i]) return i;
  for (let d = 1; d < disabled.length; d++) {
    if (i + d < disabled.length && !disabled[i + d]) return i + d;
    if (i - d >= 0 && !disabled[i - d]) return i - d;
  }
  return i;
}

/** The long, spoken form of a date in a range's announcement. */
const LONG_DATE: Intl.DateTimeFormatOptions = {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
};

/**
 * The heading's month and year, in the order and words the locale writes
 * them: "November 2026" in English, "2026年11月" in Japanese. The grid is
 * Gregorian, so the heading is too, whatever calendar the locale counts its
 * years by.
 */
const MONTH_YEAR: Intl.DateTimeFormatOptions = {
  calendar: 'gregory',
  year: 'numeric',
  month: 'long',
};

/** How many years the year list runs either way where no bound ends it. */
const YEARS_EACH_WAY = 100;

/**
 * The heading with no locale, in plain digits like the calendar's other
 * numbers then, rather than the runtime's, which a server and a browser can
 * disagree on.
 */
const MONTH_YEAR_PLAIN: Intl.DateTimeFormatOptions = {
  ...MONTH_YEAR,
  numberingSystem: 'latn',
};

/**
 * A day's name in full, with `fullDateNames`. The grid is Gregorian, so the
 * name is too, whatever calendar the locale counts its years by.
 */
const FULL_DATE: Intl.DateTimeFormatOptions = {
  calendar: 'gregory',
  weekday: 'long',
  year: 'numeric',
  month: 'long',
  day: 'numeric',
};

/** Whether `dayContent` returned something that renders. */
const rendersContent = (node: React.ReactNode) =>
  node !== undefined &&
  node !== null &&
  node !== '' &&
  typeof node !== 'boolean';

/**
 * The day grid's cells in rows of a week. A grid owns rows and rows own
 * cells, so assistive technology can walk the grid, and the selection it
 * reports, row by row. A week with no day on show keeps its place, so months
 * side by side line up, but is hidden from assistive technology, which would
 * otherwise find a row of empty cells (#2190).
 *
 * @param shown whether each day is on show, in the order of `days`
 * @param lead what a week's row starts with, before its days, given the
 * place of its first day in `days` and whether the week has a day on show
 */
const inWeeks = (
  days: React.ReactElement[],
  className: string,
  shown: boolean[],
  lead?: (first: number, hasDays: boolean) => React.ReactNode
) => {
  const rows: React.ReactElement[] = [];
  for (let i = 0; i < days.length; i += 7) {
    const empty = !shown.slice(i, i + 7).some(Boolean);
    rows.push(
      <div
        key={i}
        role="row"
        className={className}
        aria-hidden={empty || undefined}
      >
        {lead?.(i, !empty)}
        {days.slice(i, i + 7)}
      </div>
    );
  }
  return rows;
};

/** Sunday-first weekday names, starting from `firstDayOfWeek` instead. */
const fromFirstDay = (sundayFirst: string[], firstDayOfWeek: DayOfWeek) => [
  ...sundayFirst.slice(firstDayOfWeek),
  ...sundayFirst.slice(0, firstDayOfWeek),
];

/** A date's time, or `null` for none, for comparing ranges by value. */
const timeOf = (d: Date | null | undefined): number | null =>
  d ? d.getTime() : null;

/**
 * The year list's keyboard, as the selection surface and as navigation:
 * arrows move a year or a row, Home/End go to the list's ends. Returns the
 * year to start from and the direction to search past disabled years, or
 * `null` for a key the list doesn't handle. As navigation no year is
 * disabled, so only the year is used.
 */
function yearStep(
  key: string,
  focusedYear: number,
  years: number[]
): [number, 1 | -1] | null {
  switch (key) {
    case 'ArrowLeft':
      return [focusedYear - 1, -1];
    case 'ArrowRight':
      return [focusedYear + 1, 1];
    case 'ArrowUp':
      return [focusedYear - YEARS_PER_ROW, -1];
    case 'ArrowDown':
      return [focusedYear + YEARS_PER_ROW, 1];
    case 'Home':
      return [years[0], 1];
    case 'End':
      return [years[years.length - 1], -1];
    default:
      return null;
  }
}

/** Scrolls a year list so its focused year is in the middle, and returns it. */
function centreFocusedYear(list: HTMLElement): HTMLElement | null {
  const target = list.querySelector<HTMLElement>('[data-focused-year="true"]');
  if (target) {
    const rect = target.getBoundingClientRect();
    list.scrollTop +=
      rect.top -
      list.getBoundingClientRect().top -
      (list.clientHeight - rect.height) / 2;
  }
  return target;
}

export const Calendar: React.FC<CalendarProps> = ({
  value,
  values,
  maxSelected,
  focusedDate: focusedDateProp,
  onSelect: onSelectProp,
  onFocusedDateChange,
  min: minProp,
  max: maxProp,
  shouldDisableDate,
  unselectableDates,
  firstDayOfWeek = 0,
  locale,
  dayNames,
  monthNames,
  nearbyMonthDays = true,
  weekNumbers = false,
  color,
  size,
  className,
  id,
  autoFocusCell = false,
  outsidePicks = 0,
  labels,
  yearsRange,
  granularity = 'day',
  range,
  onRangeSelect,
  onRangeStart,
  allowDisabledInRange = false,
  disabled: calendarDisabled = false,
  readOnly = false,
  month: monthProp,
  monthsToShow = 1,
  onMonthChange,
  fullDateNames = false,
  getDayLabel,
  dayContent,
  busy = false,
}) => {
  // A disabled or read-only calendar picks nothing, so its picks reach no
  // `onSelect`, and a range pick returns before it starts.
  const canPick = !calendarDisabled && !readOnly;
  // What's picked, one date or several, by the start of each one's period.
  const multiple = !!values;
  const pickedTimes = useMemo(
    () =>
      new Set(
        (values ?? (value ? [value] : [])).map(d =>
          startOfPeriod(d, granularity, firstDayOfWeek).getTime()
        )
      ),
    [values, value, granularity, firstDayOfWeek]
  );
  const isPicked = useCallback(
    (d: Date) =>
      pickedTimes.has(startOfPeriod(d, granularity, firstDayOfWeek).getTime()),
    [pickedTimes, granularity, firstDayOfWeek]
  );
  // With `maxSelected` picked, only a picked date can be picked, to take it
  // back out. The others stay focusable, so the keys still reach every day.
  const atMax = multiple && pickedTimes.size >= (maxSelected ?? Infinity);
  const isOverMax = useCallback(
    (d: Date) => atMax && !isPicked(d),
    [atMax, isPicked]
  );
  const onSelect = useCallback(
    (d: Date) => {
      if (canPick && !isOverMax(d)) onSelectProp?.(d);
    },
    [canPick, isOverMax, onSelectProp]
  );
  // The day grids, one a month on show.
  const dayGridsRef = useRef<(HTMLDivElement | null)[]>([]);
  const monthGridRef = useRef<HTMLDivElement>(null);
  const yearGridRef = useRef<HTMLDivElement>(null);
  const { classPrefix } = useConfig();
  const t = mergeLabels(labels);
  const baseView = BASE_VIEW[granularity];
  // The day grid picks a day or a week.
  const showsDays = baseView === 'days';
  const isWeekGranularity = granularity === 'week';
  const isYearGranularity = granularity === 'year';
  // The month grid's cells: a month each, or a quarter's three in one row.
  const isQuarterGranularity = granularity === 'quarter';
  const cellGranularity = isQuarterGranularity ? 'quarter' : 'month';
  const cellSpan = isQuarterGranularity ? 3 : 1;
  const cellRows = isQuarterGranularity ? QUARTER_ROWS : MONTH_ROWS;
  const cellsPerRow = cellRows[0].length;
  const [view, setView] = useState<CalendarView>(baseView);
  // Nothing before year 1 can be picked or reached, as in HTML's date inputs.
  // A week picker's bounds widen to the weeks that hold them. Every day of
  // those weeks picks its week, so focus and the header reach them all.
  const min = useMemo(() => {
    const floor = floorMin(minProp);
    return minProp && granularity === 'week'
      ? startOfPeriod(floor, 'week', firstDayOfWeek)
      : floor;
  }, [minProp, granularity, firstDayOfWeek]);
  const max = useMemo(
    () =>
      maxProp && granularity === 'week'
        ? endOfPeriod(maxProp, 'week', firstDayOfWeek)
        : maxProp,
    [maxProp, granularity, firstDayOfWeek]
  );

  // The month on show comes from `month` when it's given, and the day grid
  // then shows `monthsToShow` of them. The year list has no month on show.
  const lifted = !!monthProp && !isYearGranularity;
  const monthCount = lifted && showsDays ? pageMonthCount(monthsToShow) : 1;
  // The first month on show (at `'month'` granularity, January of the year
  // on show), as a count of months, so a new Date each render changes
  // nothing.
  const firstShownIndex = lifted
    ? showsDays
      ? monthIndex(monthProp)
      : monthProp.getFullYear() * 12
    : monthIndex(focusedDateProp);
  // Whether a day is on the page on show: in one of its months, or at
  // `'month'` granularity in its year.
  const onPage = useCallback(
    (d: Date) => {
      const offset = monthIndex(d) - firstShownIndex;
      return offset >= 0 && offset < (showsDays ? monthCount : 12);
    },
    [firstShownIndex, showsDays, monthCount]
  );
  // The months the day grid shows, first to last.
  const shownMonths = useMemo(
    () =>
      Array.from({ length: monthCount }, (_, i) =>
        monthFromIndex(firstShownIndex + i)
      ),
    [firstShownIndex, monthCount]
  );

  const customDayNames = dayNames && dayNames.length === 7 ? dayNames : null;
  const computedDayNames = useMemo(
    () =>
      customDayNames ??
      fromFirstDay(getDayNames(locale, 'short'), firstDayOfWeek),
    [customDayNames, locale, firstDayOfWeek]
  );

  // Each weekday column is named by its full weekday in the locale, so a
  // screen reader names the column as focus moves across the grid. A server
  // and a browser can spell those names differently, so they're added only
  // once the page has hydrated, and never beside day names the caller gave,
  // which name the columns themselves.
  const hydrated = useIsHydrated();
  const weekdayNames = useMemo(
    () =>
      hydrated && !customDayNames
        ? fromFirstDay(getDayNames(locale, 'long'), firstDayOfWeek)
        : null,
    [hydrated, customDayNames, locale, firstDayOfWeek]
  );

  // Each day's full name, with `fullDateNames`, which a server render leaves
  // out, as it does the full weekday names.
  const fullDateFormat = useMemo(
    () =>
      fullDateNames && hydrated
        ? new Intl.DateTimeFormat(locale, FULL_DATE)
        : null,
    [fullDateNames, hydrated, locale]
  );
  const namesInFull = !!fullDateFormat;

  const customMonthNames =
    monthNames && monthNames.length === 12 ? monthNames : null;
  const computedMonthNames = useMemo(
    () => customMonthNames ?? getMonthNames(locale, 'long'),
    [customMonthNames, locale]
  );

  // The month grid's cells are too narrow for long names, so they show the
  // short form unless the caller supplied names of their own.
  const monthCellNames = useMemo(
    () => customMonthNames ?? getMonthNames(locale, 'short'),
    [customMonthNames, locale]
  );

  // The days and years, in the digits the locale writes a date in.
  const formatNumber = useMemo(() => getDateNumberFormat(locale), [locale]);

  // Each month's day cells.
  const shownCells = useMemo(
    () => shownMonths.map(m => buildMonthGrid(m, firstDayOfWeek)),
    [shownMonths, firstDayOfWeek]
  );
  // Their full names, written once a page rather than at every render, which
  // a range's preview asks for at every move of the pointer.
  const fullNames = useMemo(
    () =>
      fullDateFormat &&
      shownCells.map(cells => cells.map(c => fullDateFormat.format(c.date))),
    [fullDateFormat, shownCells]
  );

  // Whether a day of the day grid can't be picked. A week picker picks the
  // day's whole week, which is out of reach only when every day in it is, so
  // a day that is disabled on its own still picks its week.
  const isDateUnselectable = useCallback(
    (d: Date) => {
      // A week is judged by the caller's own bounds, not the widened ones
      // focus moves in, so a week with no day inside them stays off.
      return isWeekGranularity
        ? isPeriodUnselectable(
            d,
            'week',
            {
              min: floorMin(minProp),
              max: maxProp,
              shouldDisableDate,
              unselectableDates,
            },
            firstDayOfWeek
          )
        : isDayUnselectable(d, {
            min,
            max,
            shouldDisableDate,
            unselectableDates,
          });
    },
    [
      min,
      max,
      minProp,
      maxProp,
      shouldDisableDate,
      unselectableDates,
      isWeekGranularity,
      firstDayOfWeek,
    ]
  );

  // A month, quarter or year is out of reach only when every day in it is.
  const isMonthUnselectable = useCallback(
    (d: Date) =>
      isPeriodUnselectable(d, cellGranularity, {
        min,
        max,
        shouldDisableDate,
        unselectableDates,
      }),
    [cellGranularity, min, max, shouldDisableDate, unselectableDates]
  );
  const isYearUnselectable = useCallback(
    (year: number) =>
      isPeriodUnselectable(makeDate(year), 'year', {
        min,
        max,
        shouldDisableDate,
        unselectableDates,
      }),
    [min, max, shouldDisableDate, unselectableDates]
  );

  // The nearest day to `d` on the page that can take focus. A disabled
  // button can't, and a nearby month's day is left out, as focusing it would
  // turn the grid to its month.
  const nearestEnabledDay = useCallback(
    (d: Date) => {
      const days = shownCells.flatMap(cells =>
        cells.filter(c => c.inCurrentMonth).map(c => c.date)
      );
      const at = days.findIndex(day => isSameDay(day, d));
      return days[
        nearestEnabled(Math.max(at, 0), days.map(isDateUnselectable))
      ];
    },
    [shownCells, isDateUnselectable]
  );

  // Focus stays on the page. A focused date off it, where a move asked for a
  // month that a caller holding `month` hasn't passed, or where the caller
  // moved the month away from it, reads as the nearest day on the page that
  // can take focus: from its first going forward and its last going back, or
  // at `'month'` granularity January or December. Once the month it asked
  // for comes, it's on the page.
  const focusedDate = useMemo(() => {
    if (!lifted || onPage(focusedDateProp)) return focusedDateProp;
    const before = monthIndex(focusedDateProp) < firstShownIndex;
    const year = Math.floor(firstShownIndex / 12);
    const month = firstShownIndex % 12;
    if (!showsDays) return makeDate(year, before ? 0 : 11);
    return nearestEnabledDay(
      before ? makeDate(year, month) : makeDate(year, month + monthCount, 0)
    );
  }, [
    lifted,
    onPage,
    focusedDateProp,
    firstShownIndex,
    showsDays,
    monthCount,
    nearestEnabledDay,
  ]);

  // The day grid's one tab stop: the focused day, or when it's disabled the
  // nearest day of the months on show that isn't, and focusing that makes it
  // the focused day.
  const tabStopDay = useMemo(
    () => nearestEnabledDay(focusedDate),
    [nearestEnabledDay, focusedDate]
  );

  // A page of months starting at `first`, kept inside `min` and `max` where
  // they leave room for a whole page. `min` wins when they don't.
  const pageFrom = useCallback(
    (first: number) => fitPage(first, monthCount, min, max),
    [min, max, monthCount]
  );

  // Moves focus to `d` and asks for the page whose first month is `first`, a
  // count of months, or at `'month'` granularity January of a year.
  const turnTo = useCallback(
    (first: number, d: Date) => {
      onFocusedDateChange(d);
      if (first !== firstShownIndex) {
        onMonthChange?.(monthFromIndex(first));
      }
    },
    [onFocusedDateChange, firstShownIndex, onMonthChange]
  );

  // Focus moves to `d`, and with the month held here, a `d` past the page
  // brings its month in: as the first month moving forward, as the last
  // moving back, so a page holds it either way.
  const changeFocus = useCallback(
    (d: Date) => {
      if (!lifted || onPage(d)) {
        onFocusedDateChange(d);
      } else if (!showsDays) {
        turnTo(d.getFullYear() * 12, d);
      } else {
        turnTo(pageHolding(d, firstShownIndex, monthCount, min, max), d);
      }
    },
    [
      lifted,
      onPage,
      onFocusedDateChange,
      showsDays,
      turnTo,
      firstShownIndex,
      monthCount,
      min,
      max,
    ]
  );

  // ----- Range mode -----
  const rangeMode = !!range;
  // The first day of what a pick of `d` takes: the day, or its week, month,
  // quarter or year.
  const unitOf = useCallback(
    (d: Date) => startOfPeriod(d, granularity, firstDayOfWeek),
    [granularity, firstDayOfWeek]
  );
  // The range's own pending start: its start, when it has no end.
  const valuePending = range && !range[1] ? range[0] : null;

  // The start of a range being picked, which nothing outside the calendar
  // sees until its end is picked too. It starts as the range's own pending
  // start, and starts there again whenever the range changes from outside.
  // It's kept as the day picked, so a week that comes to start on another
  // day is still the week of that day.
  const [pendingAnchor, setAnchor] = useState<Date | null>(valuePending);
  const rangeKey = `${timeOf(range?.[0])}|${timeOf(range?.[1])}`;
  const [anchorRangeKey, setAnchorRangeKey] = useState(rangeKey);
  if (anchorRangeKey !== rangeKey) {
    setAnchorRangeKey(rangeKey);
    setAnchor(valuePending);
  }
  // A calendar that picks nothing has no start pending, so it previews no
  // range and says nothing of picking an end.
  const anchor = useMemo(
    () => (canPick && pendingAnchor ? unitOf(pendingAnchor) : null),
    [canPick, pendingAnchor, unitOf]
  );
  // The cell under the pointer while a start is pending, by its first day,
  // which the preview runs to ahead of the focused day.
  const [hoverDate, setHoverDate] = useState<Date | null>(null);

  const [seenOutsidePicks, setSeenOutsidePicks] = useState(outsidePicks);
  if (seenOutsidePicks !== outsidePicks) {
    setSeenOutsidePicks(outsidePicks);
    setAnchor(valuePending);
    setHoverDate(null);
    setView(baseView);
  }

  // Whether what a pick of `d` takes is out of reach.
  const isUnitUnselectable = useCallback(
    (d: Date) => {
      if (showsDays) return isDateUnselectable(d);
      return isYearGranularity
        ? isYearUnselectable(d.getFullYear())
        : isMonthUnselectable(d);
    },
    [
      showsDays,
      isYearGranularity,
      isDateUnselectable,
      isMonthUnselectable,
      isYearUnselectable,
    ]
  );

  // Whether `day` can end a range that starts on `start`. The start is
  // checked as well as the end: one the range brought, or one picked before
  // the bounds or the disabled days changed, can rule itself out.
  const canEndAt = useCallback(
    (start: Date, day: Date) =>
      !isUnitUnselectable(start) &&
      !isUnitUnselectable(day) &&
      canCloseRange(
        start,
        day,
        { shouldDisableDate, unselectableDates },
        allowDisabledInRange,
        granularity,
        firstDayOfWeek
      ),
    [
      isUnitUnselectable,
      shouldDisableDate,
      unselectableDates,
      allowDisabledInRange,
      granularity,
      firstDayOfWeek,
    ]
  );

  // A pick in range mode: the end of the pending range when it can be one,
  // and otherwise the start of a new one.
  const pickRangeUnit = useCallback(
    (picked: Date) => {
      if (!canPick) return;
      const day = unitOf(picked);
      // The pointer is on the picked day, which the focused day now is too.
      setHoverDate(null);
      if (anchor && canEndAt(anchor, day)) {
        setAnchor(null);
        onRangeSelect?.(anchor, day);
      } else {
        setAnchor(picked);
        onRangeStart?.();
      }
    },
    [canPick, unitOf, anchor, canEndAt, onRangeSelect, onRangeStart]
  );

  // Takes back a pending pick on Escape, and stops the key there so a popover
  // around the calendar stays open. The range's own pending start is no pick,
  // so Escape goes on to close the popover.
  const takeBackPick = useCallback(
    (e: React.KeyboardEvent) => {
      if (!anchor || (valuePending && isSameDay(anchor, unitOf(valuePending))))
        return;
      e.preventDefault();
      e.stopPropagation();
      setAnchor(valuePending);
    },
    [anchor, valuePending, unitOf]
  );

  // What the grid shows: while a start is pending, the range from it to the
  // hovered or focused day, when that day can end it; otherwise the
  // committed range. Either end is the first day of what it picks.
  let shownStart: Date | null;
  let shownEnd: Date | null;
  if (anchor) {
    shownStart = anchor;
    const previewEnd = unitOf(hoverDate ?? focusedDate);
    shownEnd = canEndAt(anchor, previewEnd) ? previewEnd : null;
  } else {
    shownStart = range?.[0] ? unitOf(range[0]) : null;
    shownEnd = range?.[1] ? unitOf(range[1]) : null;
  }
  const previewing = !!anchor;
  // Whether the grid shows a band of cells: a range, or a picked week.
  const showsBand = rangeMode || isWeekGranularity;
  // The last cell of what starts on `d`. Only a week takes more than one.
  const lastCellOf = (d: Date | null) =>
    timeOf(d && isWeekGranularity ? addDays(d, 6) : d);
  const startTime = timeOf(shownStart);
  const startLastTime = lastCellOf(shownStart);
  const endTime = timeOf(shownEnd);
  // A week with no other end, as a pending one can be, still shows whole.
  const bandFirstTime = startTime ?? (isWeekGranularity ? endTime : null);
  const bandLastTime =
    lastCellOf(shownEnd) ?? (isWeekGranularity ? startLastTime : null);
  const between = (time: number, first: number | null, last: number | null) =>
    first !== null && last !== null && time >= first && time <= last;
  // How a cell, by its first day, sits in its band: the range on show, or a
  // picked week, which shows as a range does, from its first day to its last,
  // so several picked weeks each have their own. The band's first and last
  // cells are filled. All of a committed range is selected, and of a preview
  // only the start.
  const bandCell = (d: Date) => {
    const time = d.getTime();
    const pickedWeek = isWeekGranularity && isPicked(d) ? unitOf(d) : null;
    const firstTime = timeOf(pickedWeek) ?? bandFirstTime;
    const lastTime = lastCellOf(pickedWeek) ?? bandLastTime;
    const isStart = time === firstTime;
    const isEnd = time === lastTime;
    const inRange = between(time, firstTime, lastTime) && !isStart && !isEnd;
    const inStart = between(time, startTime, startLastTime);
    const inEnd = between(time, endTime, bandLastTime);
    const isPreview = previewing && !inStart && (inRange || isEnd);
    const isFilled = isStart || (isEnd && !isPreview);
    // What a pending range would end on isn't picked yet, so its description
    // says what picking it does. Every day of a week at an end has the
    // description, since focus can be on any of them.
    const describedBy = rangeMode
      ? [
          inStart && rangeStartId,
          inEnd && !previewing && rangeEndId,
          inEnd && isPreview && rangePreviewEndId,
        ]
          .filter(Boolean)
          .join(' ') || undefined
      : undefined;
    return {
      isFilled,
      isSelected: isFilled || (inRange && !isPreview),
      describedBy,
      classes: {
        'is-range-start': isStart,
        'is-range-end': isEnd,
        'is-in-range': inRange,
        'is-preview': isPreview,
      },
    };
  };
  // A pick on the day grid: the day, or the first day of its week.
  const pickDay = useCallback(
    (d: Date) =>
      onSelect(
        isWeekGranularity ? startOfPeriod(d, 'week', firstDayOfWeek) : d
      ),
    [onSelect, isWeekGranularity, firstDayOfWeek]
  );

  // Ids for the words that name a range's ends and state the whole range.
  const reactId = useId();
  const rangeIdBase = id ?? `calendar-${reactId}`;
  const rangeStartId = `${rangeIdBase}-range-start`;
  const rangeEndId = `${rangeIdBase}-range-end`;
  const rangePreviewEndId = `${rangeIdBase}-range-preview-end`;
  const rangeSummaryId = `${rangeIdBase}-range-summary`;
  // How many dates are picked, of how many can be, with `values`.
  const pickedSummaryId = `${rangeIdBase}-picked-summary`;
  const pickedSummary = [pickedTimes.size, maxSelected]
    .filter(n => n !== undefined)
    .map(n => formatNumber(n))
    .join(' / ');
  const gridDescribedBy = rangeMode
    ? rangeSummaryId
    : multiple
      ? pickedSummaryId
      : undefined;

  // Whether the grid on show holds focus, or held it last before focus went
  // nowhere: the cell that had it left the page or became disabled. A blur
  // that takes focus out of the grid, to nowhere included, is the user
  // leaving, so it clears this. A render that removes or disables the focused
  // cell sends no blur here: browsers fire none, or fire it inside React's
  // commit, where React delivers no events.
  const gridHeldFocusRef = useRef(false);
  const gridFocusHandlers = {
    onFocus: () => {
      gridHeldFocusRef.current = true;
    },
    onBlur: (e: React.FocusEvent<HTMLDivElement>) => {
      const next = e.relatedTarget as Node | null;
      if (!next || !e.currentTarget.contains(next)) {
        gridHeldFocusRef.current = false;
      }
    },
  };

  // Step from `next` by `direction` days until we hit a selectable date,
  // skipping past dates blocked by min/max, shouldDisableDate, or
  // unselectableDates. If the whole searched range is disabled, focus stays
  // put. Cap iterations to guard against pathologically empty ranges.
  const moveFocus = useCallback(
    (next: Date, direction: 1 | -1) => {
      let candidate = next;
      for (let i = 0; i < 366; i++) {
        candidate = startOfDay(candidate);
        if (candidate.getTime() < startOfDay(min).getTime()) return;
        if (max && candidate.getTime() > startOfDay(max).getTime()) return;
        if (!isDateUnselectable(candidate)) {
          changeFocus(candidate);
          return;
        }
        candidate = addDays(candidate, direction);
      }
    },
    [min, max, isDateUnselectable, changeFocus]
  );

  // A held key's repeats, where a pick is a toggle: they would add and take
  // out the date in turn for as long as the key is down.
  const isRepeatedToggle = useCallback(
    (e: React.KeyboardEvent) =>
      multiple && e.repeat && (e.key === 'Enter' || e.key === ' '),
    [multiple]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (isPopoverToggleKey(e)) return;
      if (isRepeatedToggle(e)) {
        e.preventDefault();
        return;
      }
      // A key takes the range preview back from the pointer.
      setHoverDate(null);
      switch (e.key) {
        case 'ArrowLeft':
          e.preventDefault();
          moveFocus(addDays(focusedDate, -1), -1);
          break;
        case 'ArrowRight':
          e.preventDefault();
          moveFocus(addDays(focusedDate, 1), 1);
          break;
        case 'ArrowUp':
          e.preventDefault();
          moveFocus(addDays(focusedDate, -7), -1);
          break;
        case 'ArrowDown':
          e.preventDefault();
          moveFocus(addDays(focusedDate, 7), 1);
          break;
        case 'PageUp':
          e.preventDefault();
          moveFocus(
            e.shiftKey ? addYears(focusedDate, -1) : addMonths(focusedDate, -1),
            -1
          );
          break;
        case 'PageDown':
          e.preventDefault();
          moveFocus(
            e.shiftKey ? addYears(focusedDate, 1) : addMonths(focusedDate, 1),
            1
          );
          break;
        case 'Home': {
          e.preventDefault();
          const dayOfWeek = focusedDate.getDay();
          const offset = (dayOfWeek - firstDayOfWeek + 7) % 7;
          moveFocus(addDays(focusedDate, -offset), 1);
          break;
        }
        case 'End': {
          e.preventDefault();
          const dayOfWeek = focusedDate.getDay();
          const offset = (dayOfWeek - firstDayOfWeek + 7) % 7;
          moveFocus(addDays(focusedDate, 6 - offset), -1);
          break;
        }
        case 'Enter':
        case ' ':
          e.preventDefault();
          if (isDateUnselectable(focusedDate)) break;
          if (rangeMode) pickRangeUnit(focusedDate);
          else pickDay(focusedDate);
          break;
        case 'Escape':
          takeBackPick(e);
          break;
      }
    },
    [
      isRepeatedToggle,
      focusedDate,
      firstDayOfWeek,
      isDateUnselectable,
      moveFocus,
      pickDay,
      rangeMode,
      pickRangeUnit,
      takeBackPick,
    ]
  );

  // The month grid's counterpart to `moveFocus`: step by `direction` cells
  // until one with a selectable day turns up, stopping at the cells that
  // hold min and max. The cap guards against a range with nothing
  // selectable.
  const moveMonthFocus = useCallback(
    (next: Date, direction: 1 | -1) => {
      const cellStart = (d: Date) =>
        startOfPeriod(d, cellGranularity).getTime();
      let candidate = next;
      for (let i = 0; i < 120; i++) {
        const cell = cellStart(candidate);
        if (cell < cellStart(min)) return;
        if (max && cell > cellStart(max)) return;
        if (!isMonthUnselectable(candidate)) {
          changeFocus(candidate);
          return;
        }
        candidate = addMonths(candidate, direction * cellSpan);
      }
    },
    [min, max, cellGranularity, cellSpan, isMonthUnselectable, changeFocus]
  );

  // The focused date's cell in the month grid, from 0.
  const focusedCell = Math.floor(focusedDate.getMonth() / cellSpan);

  const handleMonthKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (isPopoverToggleKey(e)) return;
      // A key takes the range preview back from the pointer.
      setHoverDate(null);
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (isRepeatedToggle(e) || isMonthUnselectable(focusedDate)) return;
        if (rangeMode) pickRangeUnit(focusedDate);
        else onSelect(startOfPeriod(focusedDate, cellGranularity));
        return;
      }
      if (e.key === 'Escape') {
        takeBackPick(e);
        return;
      }
      const step = monthStep(
        e.key,
        focusedCell % cellsPerRow,
        cellsPerRow,
        cellSpan
      );
      if (!step) return;
      e.preventDefault();
      moveMonthFocus(addMonths(focusedDate, step[0]), step[1]);
    },
    [
      isRepeatedToggle,
      focusedDate,
      focusedCell,
      cellsPerRow,
      cellSpan,
      cellGranularity,
      isMonthUnselectable,
      moveMonthFocus,
      onSelect,
      rangeMode,
      pickRangeUnit,
      takeBackPick,
    ]
  );

  const calendarClass = usePrefixedClassNames('dateinput', {
    [`is-${color}`]: !!color,
    [`is-${size}`]: !!size,
    'is-week-granularity': isWeekGranularity,
    'has-week-numbers': weekNumbers,
  });
  const headerClass = usePrefixedClassNames('dateinput-header');
  const monthTriggerClass = usePrefixedClassNames('dateinput-month-trigger', {
    'is-active': view === 'years',
  });
  const monthCaretClass = usePrefixedClassNames('dateinput-month-caret');
  const navGroupClass = usePrefixedClassNames('dateinput-nav-group');
  const navPrevClass = usePrefixedClassNames('dateinput-nav-prev');
  const navNextClass = usePrefixedClassNames('dateinput-nav-next');
  const monthLabelClass = usePrefixedClassNames('dateinput-month-label');
  const dayNamesRowClass = usePrefixedClassNames('dateinput-day-names');
  const dayNameClass = usePrefixedClassNames('dateinput-day-name');
  const gridClass = usePrefixedClassNames('dateinput-grid');
  const weekClass = usePrefixedClassNames('dateinput-week');
  const weekNumberClass = usePrefixedClassNames('dateinput-week-number');
  const monthsGridClass = usePrefixedClassNames('dateinput-months-grid');
  const monthsRowClass = usePrefixedClassNames('dateinput-months-row', {
    'is-quarters': isQuarterGranularity,
  });
  const yearsGridClass = usePrefixedClassNames('dateinput-years-grid');
  const cellContentClass = usePrefixedClassNames('dateinput-cell-content');
  // A blank day is always a nearby month's, so its hidden box says so, and
  // selectors for the days on show skip it as they skipped the day.
  const blankCellClass = usePrefixedClassNames(
    'dateinput-cell',
    'is-other-month'
  );
  const monthsClass = usePrefixedClassNames('calendar-months');

  const focusedYear = focusedDate.getFullYear();
  // The year the first month's name, and the year list it opens, go by.
  const shownYear = lifted ? Math.floor(firstShownIndex / 12) : focusedYear;
  // Today is the reader's, so it's marked only once the page has hydrated: a
  // server render and the render hydrating it mark no day, month or year,
  // and the commit after marks the browser's own. A calendar mounted after
  // hydration marks it from its first render.
  const today = hydrated ? new Date() : null;
  const todayYear = today?.getFullYear();

  // The header steps a month at a time over the day grid and a year at a
  // time over the month grid, kept inside min/max. A step is off once the
  // month or year on show holds the bound or lies past it, as picking a year
  // from the list can leave it.
  const prevAnchor = showsDays
    ? addMonths(focusedDate, -1)
    : clampDate(addYears(focusedDate, -1), min, max);
  const nextAnchor = showsDays
    ? addMonths(focusedDate, 1)
    : clampDate(addYears(focusedDate, 1), min, max);
  const lastShownIndex = firstShownIndex + monthCount - 1;
  // A nearby month's day shows dimmed, unless nearbyMonthDays is off, or its
  // own month is on show beside this one, so no day shows twice. Either way
  // it's blank.
  const isDayShown = (cell: { date: Date; inCurrentMonth: boolean }) => {
    if (cell.inCurrentMonth) return true;
    const cellMonth = monthIndex(cell.date);
    return (
      nearbyMonthDays &&
      (cellMonth < firstShownIndex || cellMonth > lastShownIndex)
    );
  };
  // Whether each month's days are on show, read by its cells and its weeks.
  const shownDays = shownCells.map(cells => cells.map(isDayShown));
  const prevDisabled = showsDays
    ? firstShownIndex <= monthIndex(min)
    : focusedYear <= min.getFullYear();
  const nextDisabled = showsDays
    ? !!max && lastShownIndex >= monthIndex(max)
    : !!max && focusedYear >= max.getFullYear();

  // A step of the header's buttons. With the month held here, the day grid
  // turns a whole page of months and focus keeps its place on the page.
  const turnPage = (direction: 1 | -1) => {
    const anchor = direction < 0 ? prevAnchor : nextAnchor;
    if (!lifted || !showsDays) {
      changeFocus(anchor);
      return;
    }
    const first = pageFrom(firstShownIndex + direction * monthCount);
    turnTo(first, addMonths(focusedDate, first - firstShownIndex));
  };

  // The ids of the words naming each month's grid: the first month's, then
  // the others' by their place.
  const labelIdFor = (i: number) =>
    id ? (i === 0 ? `${id}-label` : `${id}-label-${i}`) : undefined;
  const labelId = labelIdFor(0);
  // Over the day grid each heading names its month and year as the locale
  // writes them. Month names the caller gives have no place in that pattern,
  // which writes the month as a number in Japanese, so they keep the name, a
  // space and the year.
  const monthHeading = (d: Date) =>
    customMonthNames
      ? `${customMonthNames[d.getMonth()]} ${formatNumber(d.getFullYear())}`
      : formatDate(d, locale ? MONTH_YEAR : MONTH_YEAR_PLAIN, locale);
  // An end of the range in words: a day by its date, a week by its number and
  // its first day, and a month, quarter or year by its name.
  const inWords = (d: Date) => {
    const year = formatNumber(d.getFullYear());
    switch (granularity) {
      case 'year':
        return year;
      case 'quarter':
        return `${t.quarter}${formatNumber(d.getMonth() / 3 + 1)} ${year}`;
      case 'month':
        return monthHeading(d);
      case 'week':
        return `${t.week} ${formatNumber(weekOfYear(d, firstDayOfWeek).week)}, ${formatDate(d, LONG_DATE, locale)}`;
      default:
        return formatDate(d, LONG_DATE, locale);
    }
  };
  // The selection in words: the pending start alone, or the committed ends.
  const selectedEnd = previewing ? null : shownEnd;
  const rangeSummary = [
    shownStart && `${t.rangeStart}: ${inWords(shownStart)}`,
    selectedEnd && `${t.rangeEnd}: ${inWords(selectedEnd)}`,
  ]
    .filter(Boolean)
    .join(', ');
  // Over the month and year grids the label is the year, in the calendar's
  // digits. It's read off the date rather than `focusedYear`, which the memos
  // below depend on, since handing a value to a function the compiler can't
  // see into marks it as one that may change.
  const monthLabel = showsDays
    ? monthHeading(shownMonths[0])
    : formatNumber(focusedDate.getFullYear());

  // As the selection surface the year list is where focus moves, so its
  // window stays centred on the year focused at mount: re-centring on every
  // move would reflow the list under the keyboard. A pick made beside the
  // calendar centres it again, below, where the list doesn't hold the year.
  const [centreYear, setCentreYear] = useState(focusedYear);
  const windowYear = isYearGranularity ? centreYear : shownYear;

  const yearList = useMemo<number[]>(() => {
    const minYear = minProp
      ? min.getFullYear()
      : Math.max(FIRST_YEAR, windowYear - YEARS_EACH_WAY);
    const maxYear = max ? max.getFullYear() : windowYear + YEARS_EACH_WAY;
    const [lo, hi] = yearsRange ?? [minYear, maxYear];
    const start = Math.max(lo, minYear);
    const end = Math.min(hi, maxYear);
    const out: number[] = [];
    for (let y = start; y <= end; y++) out.push(y);
    return out;
  }, [windowYear, minProp, min, max, yearsRange]);
  const [centredPicks, setCentredPicks] = useState(outsidePicks);
  if (centredPicks !== outsidePicks) {
    setCentredPicks(outsidePicks);
    if (!yearList.includes(focusedYear)) setCentreYear(focusedYear);
  }

  // Only the selection surface disables years; as navigation every listed
  // year can be visited.
  const disabledYears = useMemo(
    () =>
      new Set(
        isYearGranularity ? yearList.filter(y => isYearUnselectable(y)) : []
      ),
    [isYearGranularity, yearList, isYearUnselectable]
  );
  // The year list's one tab stop, after the month grid's: when the focused
  // year is disabled the stop moves to the nearest enabled year in the list,
  // and focusing it makes it the focused year. As the selection surface a
  // year outside a non-empty list starts from the end it fell past, so the
  // list keeps a stop. As navigation it marks the current year, so a year
  // outside the list marks no option, and the stop itself follows focus.
  const tabStopYear = useMemo(() => {
    let i = yearList.indexOf(shownYear);
    if (i < 0) {
      if (!isYearGranularity || yearList.length === 0) return shownYear;
      i = shownYear < yearList[0] ? 0 : yearList.length - 1;
    }
    return yearList[
      nearestEnabled(
        i,
        yearList.map(y => disabledYears.has(y))
      )
    ];
  }, [yearList, shownYear, disabledYears, isYearGranularity]);

  // As navigation the keys move focus and leave the focused year alone, so
  // the tab stop goes to the year that last had focus while it is listed,
  // and Tab leaves the list rather than landing on the current year. It
  // starts over each time the list opens.
  const [navYear, setNavYear] = useState<number | null>(null);
  const listTabStop =
    navYear !== null && yearList.includes(navYear) ? navYear : tabStopYear;

  // Which of the focused year's months, or quarters, have no selectable day.
  const disabledCells = useMemo(
    () =>
      baseView === 'months'
        ? Array.from({ length: 12 / cellSpan }, (_, cell) =>
            isMonthUnselectable(makeDate(focusedYear, cell * cellSpan))
          )
        : [],
    [baseView, cellSpan, focusedYear, isMonthUnselectable]
  );
  // The month grid's one tab stop. A disabled button can't take focus, so
  // when the focused cell is disabled the stop moves to the nearest enabled
  // one, and focusing it makes it the focused month or quarter.
  const tabStopCell = nearestEnabled(focusedCell, disabledCells);

  // The year list closes back onto the grid it opened from. Focus in it goes
  // back to that grid's tab stop rather than falling to the page as the list
  // goes, which the effect below does once the grid is back.
  const returnFocusRef = useRef(false);
  const closeYearList = useCallback(() => {
    const list = yearGridRef.current;
    returnFocusRef.current =
      !!list && list.contains(getActiveElementInTree(list));
    setView(baseView);
  }, [baseView]);

  const handleYearSelect = useCallback(
    (year: number) => {
      const next = new Date(focusedDate);
      next.setFullYear(year);
      // Keep month/day. The month grid also clamps into [min, max] so its
      // focused month is never one the bounds rule out. With the month held
      // here, the page keeps its months, and focus its place, in the year
      // picked for the first month.
      if (lifted && showsDays) {
        const years = year - shownYear;
        turnTo(
          pageFrom(firstShownIndex + 12 * years),
          addYears(focusedDate, years)
        );
      } else {
        changeFocus(showsDays ? next : clampDate(next, min, max));
      }
      closeYearList();
    },
    [
      focusedDate,
      changeFocus,
      lifted,
      turnTo,
      pageFrom,
      firstShownIndex,
      shownYear,
      showsDays,
      min,
      max,
      closeYearList,
    ]
  );

  // Picking from the year list as the selection surface: focus follows the
  // pick and `onSelect` gets the year's first day, or a range its end.
  const handleYearPick = useCallback(
    (year: number) => {
      onFocusedDateChange(clampDate(makeDate(year), min, max));
      if (rangeMode) pickRangeUnit(makeDate(year));
      else onSelect(makeDate(year));
    },
    [min, max, onFocusedDateChange, onSelect, rangeMode, pickRangeUnit]
  );

  // Step through the listed years from `year` by `direction`, skipping
  // disabled ones, and focus the first selectable year found.
  const moveYearFocus = useCallback(
    (year: number, direction: 1 | -1) => {
      const first = yearList[0];
      const last = yearList[yearList.length - 1];
      for (let y = year; y >= first && y <= last; y += direction) {
        if (!disabledYears.has(y)) {
          onFocusedDateChange(clampDate(makeDate(y), min, max));
          return;
        }
      }
    },
    [yearList, disabledYears, onFocusedDateChange, min, max]
  );

  const handleYearListKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (isPopoverToggleKey(e)) return;
      if (isYearGranularity) {
        // A year's button clicks itself on Enter, and on each repeat of it.
        if (isRepeatedToggle(e)) e.preventDefault();
        setHoverDate(null);
        if (e.key === 'Escape') {
          takeBackPick(e);
          return;
        }
        const step = yearStep(e.key, focusedYear, yearList);
        if (!step) return;
        e.preventDefault();
        moveYearFocus(step[0], step[1]);
        return;
      }
      // As navigation, Escape returns to the grid the list was opened from.
      // It stops there, so a popover around the calendar stays open and only
      // a second Escape closes it.
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        closeYearList();
        return;
      }
      // The other keys move DOM focus from the year that has it and leave
      // the focused date alone. The list is centred on that date, so moving
      // it would reflow the list under the keyboard, and it would turn the
      // grid behind the list before anything is picked. Enter or Space
      // clicks the year with focus, which picks it.
      const options = Array.from(
        e.currentTarget.querySelectorAll<HTMLElement>('[role="option"]')
      );
      const from = options.indexOf(e.target as HTMLElement);
      if (from < 0) return;
      const step = yearStep(e.key, yearList[from], yearList);
      if (!step) return;
      e.preventDefault();
      // The listed years run one apart, so a year's index is its distance
      // from the first. A step past either end finds no option.
      options[step[0] - yearList[0]]?.focus();
    },
    [
      isRepeatedToggle,
      isYearGranularity,
      closeYearList,
      focusedYear,
      yearList,
      moveYearFocus,
      takeBackPick,
    ]
  );

  // The day or month grid takes focus as the popover opens on it, or comes
  // back to it from the year list. A pick made beside the calendar closes the
  // list too, and leaves focus on the button that made it.
  const focusedPicksRef = useRef(outsidePicks);
  useEffect(() => {
    const pickedBeside = focusedPicksRef.current !== outsidePicks;
    focusedPicksRef.current = outsidePicks;
    if (!autoFocusCell || pickedBeside) return;
    const grids =
      view === 'days'
        ? dayGridsRef.current
        : view === 'months'
          ? [monthGridRef.current]
          : [];
    focusTabStop(grids);
  }, [autoFocusCell, view, outsidePicks]);

  // From then on focus follows the tab stop only while the grid has it, or
  // has just lost it, so focus on a header button or a time wheel stays put.
  // A move it asked for counts too where the tab stop stays where it was, as
  // it does when a nearby month's day is clicked and the caller holding the
  // month doesn't turn to it: focus goes back to the tab stop from that day.
  const tabStopDayTime = tabStopDay.getTime();
  const askedTime = focusedDateProp.getTime();
  useEffect(() => {
    if (view !== 'days') return;
    const grids = dayGridsRef.current.filter(g => !!g);
    if (!grids.some(g => focusFollows(g, gridHeldFocusRef.current))) return;
    focusTabStop(grids);
  }, [tabStopDayTime, askedTime, view]);

  useEffect(() => {
    const grid = monthGridRef.current;
    if (view !== 'months' || !grid) return;
    if (!focusFollows(grid, gridHeldFocusRef.current)) return;
    focusTabStop([grid]);
  }, [focusedYear, tabStopCell, view]);

  useEffect(() => {
    if (view === 'years' || !returnFocusRef.current) return;
    returnFocusRef.current = false;
    focusTabStop(
      view === 'days' ? dayGridsRef.current : [monthGridRef.current]
    );
  }, [view]);

  // When the year view opens as navigation, scroll the focused year into
  // view.
  useEffect(() => {
    if (view !== 'years' || isYearGranularity || !yearGridRef.current) return;
    const sel = yearGridRef.current.querySelector<HTMLElement>(
      '[data-focused-year="true"]'
    );
    sel?.scrollIntoView({ block: 'center' });
    sel?.focus();
  }, [view, isYearGranularity]);

  // As the selection surface the year list opens with the focused year in
  // its middle. It scrolls the list itself rather than calling
  // `scrollIntoView`, which would also scroll the page to an inline calendar
  // on load, and focuses that year only when the popover asks.
  useEffect(() => {
    const list = yearGridRef.current;
    if (!isYearGranularity || !list) return;
    const target = centreFocusedYear(list);
    if (autoFocusCell) target?.focus({ preventScroll: true });
  }, [isYearGranularity, autoFocusCell]);

  // A pick made beside the calendar scrolls the list to its year, and leaves
  // focus on the button that made it.
  useEffect(() => {
    const list = yearGridRef.current;
    if (isYearGranularity && list && outsidePicks) centreFocusedYear(list);
  }, [isYearGranularity, outsidePicks]);

  // Keyboard moves keep DOM focus on the focused year while the list has it.
  useEffect(() => {
    const list = yearGridRef.current;
    if (!isYearGranularity || !list) return;
    if (!list.contains(getActiveElementInTree(list))) return;
    list.querySelector<HTMLElement>('[data-focused-year="true"]')?.focus();
  }, [isYearGranularity, focusedYear]);

  const navArrow = (d: string) => (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      <path
        d={d}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );

  const prevButton = (
    <button
      type="button"
      className={navPrevClass}
      aria-label={showsDays ? t.prevMonth : t.prevYear}
      disabled={calendarDisabled || prevDisabled || view !== baseView}
      onClick={() => turnPage(-1)}
    >
      {navArrow('M10 3l-5 5 5 5')}
    </button>
  );
  const nextButton = (
    <button
      type="button"
      className={navNextClass}
      aria-label={showsDays ? t.nextMonth : t.nextYear}
      disabled={calendarDisabled || nextDisabled || view !== baseView}
      onClick={() => turnPage(1)}
    >
      {navArrow('M6 3l5 5-5 5')}
    </button>
  );

  // The first month's name, which opens the year list.
  const firstLabel = isYearGranularity ? (
    // The year list is the only view, so the label opens nothing.
    <span className={monthLabelClass} id={labelId}>
      {monthLabel}
    </span>
  ) : (
    <button
      type="button"
      className={monthTriggerClass}
      aria-haspopup="listbox"
      aria-expanded={view === 'years'}
      disabled={calendarDisabled}
      onClick={() => {
        setNavYear(null);
        setView(v => (v === 'years' ? baseView : 'years'));
      }}
    >
      <span className={monthLabelClass} id={labelId} aria-live="polite">
        {monthLabel}
      </span>
      <svg
        className={monthCaretClass}
        viewBox="0 0 12 12"
        width="10"
        height="10"
        aria-hidden="true"
      >
        <path
          d="M2 4l4 4 4-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );

  // The months on show: every one over the day grid, and only the first,
  // which holds the month grid and the year list, otherwise.
  const panelCount = view === 'days' ? monthCount : 1;

  // A month's header. The pickers' puts both buttons after the name. With
  // the month held here, the previous button comes before the first month's
  // name and the next button after the last month's.
  const header = (i: number) =>
    lifted ? (
      <div className={headerClass}>
        {i === 0 && prevButton}
        {i === 0 ? (
          firstLabel
        ) : (
          <span className={monthLabelClass} id={labelIdFor(i)}>
            {monthHeading(shownMonths[i])}
          </span>
        )}
        {i === panelCount - 1 && nextButton}
      </div>
    ) : (
      <div className={headerClass}>
        {firstLabel}
        {!isYearGranularity && (
          <div className={navGroupClass}>
            {prevButton}
            {nextButton}
          </div>
        )}
      </div>
    );

  const dayGrid = (i: number) => (
    <div
      ref={el => {
        dayGridsRef.current[i] = el;
      }}
      role="grid"
      aria-labelledby={labelIdFor(i)}
      aria-multiselectable={showsBand || multiple || undefined}
      aria-describedby={gridDescribedBy}
      aria-disabled={calendarDisabled || undefined}
      aria-readonly={readOnly || undefined}
      aria-busy={busy || undefined}
      className={gridClass}
      onKeyDown={handleKeyDown}
      onMouseLeave={anchor && !lifted ? () => setHoverDate(null) : undefined}
      {...gridFocusHandlers}
    >
      {/* The weekday names head the grid's columns, as the APG's date
          picker has them. Days named in full carry their weekday, so the
          row is hidden then, as React Aria hides it. */}
      <div
        role="row"
        className={dayNamesRowClass}
        aria-hidden={namesInFull || undefined}
      >
        {weekNumbers && (
          <div
            role="columnheader"
            aria-label={t.week}
            className={weekNumberClass}
          >
            #
          </div>
        )}
        {computedDayNames.map((name, col) => (
          <div
            key={col}
            role="columnheader"
            aria-label={weekdayNames?.[col]}
            className={dayNameClass}
          >
            {name}
          </div>
        ))}
      </div>
      {inWeeks(
        shownCells[i].map((cell, j) => {
          // A blank day is an empty cell that keeps its place in the week,
          // so the days after it stay under their own weekday for assistive
          // technology (#2194). The hidden box inside keeps a day's size. As
          // a flex item it's a block, as a day is in its week's grid, so no
          // line box adds to its height.
          if (!shownDays[i][j]) {
            return (
              <div
                key={cell.date.toISOString()}
                role="gridcell"
                style={{ display: 'flex' }}
              >
                <span
                  className={blankCellClass}
                  style={{ visibility: 'hidden' }}
                />
              </div>
            );
          }
          const unselectable = isDateUnselectable(cell.date);
          const disabled = calendarDisabled || unselectable;
          const isOff = disabled || isOverMax(cell.date);
          const band = bandCell(cell.date);
          const isFilled = showsBand ? band.isFilled : isPicked(cell.date);
          const isSelected = isFilled || band.isSelected;
          const otherMonth = !cell.inCurrentMonth;
          // A nearby month's day can be another month's own on show, which
          // keeps the tab stop.
          const isFocused = !otherMonth && isSameDay(cell.date, tabStopDay);
          // Today by the render's clock, so a page left open past midnight
          // moves the mark when it next renders.
          const isToday = !!today && isSameDay(cell.date, today);
          const cellClass = prefixedClassNames(classPrefix, 'dateinput-cell', {
            'is-selected': isFilled,
            ...band.classes,
            'is-today': isToday,
            'is-disabled': isOff,
            'is-other-month': otherMonth,
          });
          const fullName = fullNames?.[i][j];
          const content = dayContent
            ? dayContent(cell.date, {
                isToday,
                isSelected,
                isDisabled: isOff,
                isOutsideMonth: otherMonth,
              })
            : undefined;
          const hasContent = rendersContent(content);
          // The number as the day shows it, which its name can start with.
          const shownNumber = formatNumber(cell.date.getDate());
          return (
            <button
              key={cell.date.toISOString()}
              type="button"
              role="gridcell"
              tabIndex={isFocused ? 0 : -1}
              aria-selected={isSelected}
              aria-disabled={isOff}
              aria-current={isToday ? 'date' : undefined}
              aria-describedby={band.describedBy}
              aria-label={
                fullName !== undefined && getDayLabel
                  ? getDayLabel(cell.date, fullName, shownNumber)
                  : fullName
              }
              data-focused={isFocused ? 'true' : undefined}
              disabled={disabled}
              className={cellClass}
              onFocus={() => {
                // Reached by Tab while the focused day is disabled, or
                // by pointer: keys move on from here. A nearby month's
                // day waits for its click, which turns the grid.
                if (!otherMonth && !isSameDay(cell.date, focusedDate)) {
                  changeFocus(cell.date);
                }
              }}
              // Mouseover rather than mouseenter: browsers send it to a
              // disabled day as well, where React holds mouseenter back,
              // so the preview leaves the last enabled day behind.
              onMouseOver={anchor ? () => setHoverDate(cell.date) : undefined}
              onClick={() => {
                if (disabled) return;
                changeFocus(cell.date);
                if (rangeMode) pickRangeUnit(cell.date);
                else pickDay(cell.date);
              }}
            >
              {shownNumber}
              {/* Every day shown has the line, empty where the template
                  draws nothing, so the numbers line up along a row. The
                  space before content keeps the number and the content
                  two words in the day's text, "2 3 left" rather than
                  "23 left", for whatever reads that text. The cell lays
                  them out in a column, so the space isn't drawn. */}
              {dayContent && (
                <>
                  {hasContent && ' '}
                  <span className={cellContentClass}>
                    {hasContent ? content : null}
                  </span>
                </>
              )}
            </button>
          );
        }),
        weekClass,
        shownDays[i],
        weekNumbers
          ? (first, hasDays) => {
              // A week with no day on show keeps the column's place and
              // shows no number.
              const week = hasDays
                ? formatNumber(
                    weekOfYear(shownCells[i][first].date, firstDayOfWeek).week
                  )
                : undefined;
              return (
                <div
                  role="rowheader"
                  aria-label={week && `${t.week} ${week}`}
                  className={weekNumberClass}
                >
                  {week}
                </div>
              );
            }
          : undefined
      )}
    </div>
  );

  const monthGrid = (
    <div
      ref={monthGridRef}
      role="grid"
      aria-labelledby={labelId}
      aria-multiselectable={rangeMode || multiple || undefined}
      aria-describedby={gridDescribedBy}
      aria-disabled={calendarDisabled || undefined}
      aria-readonly={readOnly || undefined}
      aria-busy={busy || undefined}
      className={monthsGridClass}
      onKeyDown={handleMonthKeyDown}
      onMouseLeave={anchor && !lifted ? () => setHoverDate(null) : undefined}
      {...gridFocusHandlers}
    >
      {cellRows.map(row => (
        <div key={row[0]} role="row" className={monthsRowClass}>
          {row.map(month => {
            const cell = month / cellSpan;
            const date = makeDate(focusedYear, month);
            const holds = (d: Date) =>
              startOfPeriod(d, cellGranularity).getTime() === date.getTime();
            const disabled = calendarDisabled || disabledCells[cell];
            const isOff = disabled || isOverMax(date);
            const band = bandCell(date);
            const isFilled = rangeMode ? band.isFilled : isPicked(date);
            const isFocused = cell === tabStopCell;
            const isCurrent = !!today && holds(today);
            const cellClass = prefixedClassNames(
              classPrefix,
              'dateinput-month-cell',
              {
                'is-selected': isFilled,
                ...band.classes,
                'is-today': isCurrent,
                'is-disabled': isOff,
              }
            );
            return (
              <button
                key={month}
                type="button"
                role="gridcell"
                tabIndex={isFocused ? 0 : -1}
                aria-selected={isFilled || band.isSelected}
                aria-disabled={isOff}
                aria-current={isCurrent ? 'date' : undefined}
                aria-describedby={band.describedBy}
                // A quarter's name is the text it shows.
                aria-label={
                  isQuarterGranularity ? undefined : computedMonthNames[month]
                }
                data-focused={isFocused ? 'true' : undefined}
                disabled={disabled}
                className={cellClass}
                onFocus={() => {
                  // Reached by Tab while the focused cell is disabled, or
                  // by pointer: keys move on from here.
                  if (cell !== focusedCell) {
                    changeFocus(clampDate(date, min, max));
                  }
                }}
                onMouseOver={anchor ? () => setHoverDate(date) : undefined}
                onClick={() => {
                  changeFocus(clampDate(date, min, max));
                  if (rangeMode) pickRangeUnit(date);
                  else onSelect(date);
                }}
              >
                {isQuarterGranularity
                  ? `${t.quarter}${formatNumber(cell + 1)}`
                  : monthCellNames[month]}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );

  // Whether the year list picks a range, rather than one year or the year of
  // the grid behind it.
  const picksYears = rangeMode && isYearGranularity;
  const yearListBox = (
    <div
      ref={yearGridRef}
      className={yearsGridClass}
      role="listbox"
      aria-label={isYearGranularity ? t.chooseYear : monthLabel}
      aria-multiselectable={
        (isYearGranularity && (rangeMode || multiple)) || undefined
      }
      aria-describedby={isYearGranularity ? gridDescribedBy : undefined}
      aria-disabled={calendarDisabled || undefined}
      aria-readonly={(isYearGranularity && readOnly) || undefined}
      onKeyDown={handleYearListKeyDown}
      onMouseLeave={anchor && picksYears ? () => setHoverDate(null) : undefined}
    >
      {yearList.map(year => {
        const isFocused = year === tabStopYear;
        const isToday = year === todayYear;
        // As navigation the focused year is the current one. As the
        // selection surface the value's year is selected and focus roams.
        const band = picksYears ? bandCell(makeDate(year)) : null;
        const isFilled = band
          ? band.isFilled
          : isYearGranularity
            ? isPicked(makeDate(year))
            : isFocused;
        const disabled = calendarDisabled || disabledYears.has(year);
        const isOff =
          disabled || (isYearGranularity && isOverMax(makeDate(year)));
        const cellCls = prefixedClassNames(classPrefix, 'dateinput-year-cell', {
          'is-selected': isFilled,
          ...band?.classes,
          'is-today': isToday,
          'is-disabled': isOff,
        });
        return (
          <button
            key={year}
            type="button"
            role="option"
            aria-selected={isFilled || !!band?.isSelected}
            aria-disabled={isYearGranularity ? isOff : undefined}
            aria-describedby={band?.describedBy}
            aria-current={isYearGranularity && isToday ? 'date' : undefined}
            data-focused-year={isFocused ? 'true' : undefined}
            tabIndex={year === listTabStop ? 0 : -1}
            disabled={disabled}
            className={cellCls}
            onFocus={() => {
              // As navigation, focusing a year by key or pointer only
              // moves the tab stop: nothing is committed until a year is
              // picked. As the selection surface it is reached by Tab
              // while the focused year is disabled, or by pointer, and
              // keys move on from here.
              if (!isYearGranularity) {
                setNavYear(year);
              } else if (year !== focusedYear) {
                onFocusedDateChange(clampDate(makeDate(year), min, max));
              }
            }}
            onMouseOver={
              anchor && picksYears
                ? () => setHoverDate(makeDate(year))
                : undefined
            }
            onClick={() =>
              isYearGranularity ? handleYearPick(year) : handleYearSelect(year)
            }
          >
            {formatNumber(year)}
          </button>
        );
      })}
    </div>
  );

  const panel = (i: number) => (
    <div
      key={i}
      className={classNames(calendarClass, i === 0 ? className : undefined)}
      id={i === 0 ? id : undefined}
    >
      {header(i)}
      {view === 'days' && dayGrid(i)}
      {view === 'months' && monthGrid}
      {view === 'years' && yearListBox}

      {i === 0 && rangeMode && (
        // The words the day cells and the grid point at. The live region
        // stays mounted while the year list is open, so it is in the page
        // already when a pick changes what it says.
        <>
          <span id={rangeStartId} hidden>
            {t.rangeStart}
          </span>
          <span id={rangeEndId} hidden>
            {t.rangeEnd}
          </span>
          <span id={rangePreviewEndId} hidden>
            {t.rangePreviewEnd}
          </span>
          <div id={rangeSummaryId} aria-live="polite" style={visuallyHidden}>
            {rangeSummary}
          </div>
        </>
      )}
      {i === 0 && multiple && (
        // Mounted while the year list is open too, as the range's is.
        <div id={pickedSummaryId} aria-live="polite" style={visuallyHidden}>
          {`${t.selectedDates}: ${pickedSummary}`}
        </div>
      )}
    </div>
  );

  // The pickers draw one month. With the month held here, each month on show
  // is a panel of its own, side by side in one row, which the pointer leaves
  // as a whole, so a range's preview holds as it crosses between months.
  return lifted ? (
    <div
      className={monthsClass}
      onMouseLeave={anchor ? () => setHoverDate(null) : undefined}
    >
      {Array.from({ length: panelCount }, (_, i) => panel(i))}
    </div>
  ) : (
    panel(0)
  );
};

Calendar.displayName = 'Calendar';

export default Calendar;
