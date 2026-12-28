import React, {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useState,
} from 'react';
import { classNames, usePrefixedClassNames } from '../helpers/classNames';
import {
  useBulmaClasses,
  BulmaClassesProps,
  validColors,
} from '../helpers/useBulmaClasses';
import { warnOnce } from '../helpers/devWarnings';
import { useControlled } from '../helpers/useControlled';
import { useFocusWithin } from '../helpers/useFocusWithin';
import { Calendar as CalendarGrid } from './_pickerInternals/Calendar';
import {
  PickerPresets,
  type PickerPreset,
} from './_pickerInternals/PickerPresets';
import type {
  CalendarDayState,
  DateGranularity,
  DateRangeValue,
  DayOfWeek,
  PickerLabels,
} from './_pickerInternals/pickerTypes';
import { mergeLabels } from './_pickerInternals/pickerTypes';
import {
  canCloseRange,
  clampDate,
  clampFocus,
  fitPage,
  floorMin,
  isPickRuledOut,
  makeDate,
  monthFromIndex,
  monthIndex,
  pageHolding,
  pageMonthCount,
  pickedPeriods,
  startOfDay,
  startOfMonth,
  startOfPeriod,
  togglePicked,
} from './_pickerInternals/dateUtils';
import {
  hasOwnDayNames,
  usePickerFirstDayOfWeek,
  usePickerLocale,
  usePickerLocaleScope,
} from './_pickerInternals/useLocaleDefaults';
import { useFieldsetDisabled } from './FormContext';
import { useAutoLabelledBy } from './useAutoLabelId';

export type { CalendarDayState };

/** A value in any mode's shape. */
type CalendarValue = Date | Date[] | DateRangeValue | null;

/**
 * How a click on a day picks: one day, several days one at a time, or a
 * range's start and then its end.
 */
export type CalendarSelectionMode = 'single' | 'multiple' | 'range';

/**
 * What every Calendar takes. The helper props, the other attributes and the
 * `ref` land on the root `<div>`.
 *
 * @extraProp {React.Ref<HTMLDivElement>} [ref] - Forwarded to the root `<div>`. It doesn't take focus itself, so focus the control through it with `focusControl`.
 * @extraProp {string} [aria-label] - Names the Calendar, which makes its root a `role="group"`. Each month's grid keeps its own name, its month and year.
 * @extraProp {string} [aria-labelledby] - The ids of what names the Calendar, such as a heading above it, which makes its root a `role="group"`.
 * @extraProp {React.FocusEventHandler<HTMLDivElement>} [onFocus] - Called once, as focus comes into the control from outside it, and not as it moves between its parts: the header buttons and the days.
 * @extraProp {React.FocusEventHandler<HTMLDivElement>} [onBlur] - Called once, as focus leaves the control as a whole, and not as it moves between its parts: the header buttons and the days.
 */
interface CalendarBaseProps
  extends
    Omit<
      React.HTMLAttributes<HTMLDivElement>,
      'color' | 'onChange' | 'defaultValue'
    >,
    Omit<BulmaClassesProps, 'color' | 'backgroundColor'> {
  /**
   * The month on show when you hold the state: any day in it, read as the
   * month. With `monthsToShow`, the first of the months. Changing it from
   * inside only calls `onMonthChange`, and nothing moves until you pass the
   * new month. At `granularity="month"` or `"quarter"` it's read as its
   * year, the year the month or quarter grid shows, and at `"year"` it's the
   * year the list opens on.
   */
  month?: Date;
  /**
   * The month on show to begin with, when the Calendar holds its own state.
   * Unset, it's the month of `value` (a range's start), or else today's,
   * kept inside `min` and `max`, and with `monthsToShow` moved back so the
   * months on show end by `max`, though never before `min`'s month. On a
   * server render today is the server's, so give this, `month` or a picked
   * `value` there.
   */
  defaultMonth?: Date;
  /**
   * Called with the first day of the new month on show, whenever a move takes
   * focus past the months on show: the header's buttons, a key (an arrow,
   * PageUp or PageDown, Home or End) crossing a month's edge, a click on a
   * nearby month's day, or a pick in the year list. Load that month's data
   * from here. At
   * `granularity="month"` or `"quarter"` it's called as the year on show
   * changes, with 1 January of that year, and at `"year"` it isn't called,
   * since the list shows every year.
   */
  onMonthChange?: (month: Date) => void;
  /**
   * How many months show side by side, over the day grid. They wrap to a
   * column where the width runs out, one previous and next pair moves them
   * all by this many, and the arrow keys cross from one month into the next.
   * The month and quarter grids and the year list show one panel whatever
   * it is.
   * @defaultValue 1
   */
  monthsToShow?: number;
  /**
   * Draws content inside a day's button, under its number: a dot, a count,
   * a price. Phrasing content only, with nothing in it to click or focus.
   * Say the same thing in `getDayLabel`, in the same words where this draws
   * text: a day's name is its date, so a screen reader doesn't read what
   * this draws.
   */
  dayTemplate?: (date: Date, state: CalendarDayState) => React.ReactNode;
  /**
   * Returns a day's accessible name. `label` is the default, the full date
   * in the Calendar's locale ("Tuesday, October 20, 2026"), and
   * `shownNumber` is the day's number as its cell shows it, in the grid's
   * digits ("20", or "٢٠" in Egyptian Arabic). On a day `dayTemplate` draws
   * text for, start the name with what the day shows, its number and then
   * that text, and end it with `label`:
   * `` (date, label, shownNumber) => `${shownNumber}, 3 left, ${label}` ``.
   * Someone using speech input says what they see, and a name with the
   * day's words in another order, or in other words, may not match. On a
   * server-rendered page the full-date names arrive once the page hydrates,
   * as the pickers' full weekday names do, and until then a day is named by
   * its number and the text `dayTemplate` draws.
   */
  getDayLabel?: (date: Date, label: string, shownNumber: string) => string;
  /**
   * The month's data is on its way. The grids are `aria-busy` and the day
   * content dims, while the days, their focus and the keys keep working.
   */
  loading?: boolean;
  /**
   * Days can be focused and read but not picked, and the grids are
   * `aria-readonly`. For a calendar that only shows things.
   */
  readOnly?: boolean | undefined;
  /**
   * Nothing can be focused or picked, and the month can't change. A
   * `<Fieldset disabled>` around it does the same.
   */
  disabled?: boolean | undefined;
  /** Stretches the grid to the width of its container (Bulma's `is-fullwidth`). */
  isFullwidth?: boolean;
  /**
   * Earliest day that can be picked. Its time of day doesn't count, so
   * `min={new Date()}` allows today. Days before it show disabled, and a
   * `value` before it opens on its month rather than the value's, unless
   * `month` or `defaultMonth` says otherwise. One before year 1, or none,
   * counts as the start of year 1.
   */
  min?: Date | undefined;
  /**
   * Latest day that can be picked. Days after it show disabled, and a
   * `value` after it opens on its month rather than the value's, as the last
   * month on show with `monthsToShow`, unless `month` or `defaultMonth` says
   * otherwise.
   */
  max?: Date | undefined;
  /** Rules days out, such as weekends. They show disabled and can't be picked. */
  shouldDisableDate?: (date: Date) => boolean;
  /** Days that can't be picked, matched by calendar day. Merged with `shouldDisableDate`. */
  unselectableDates?: Date[];
  /**
   * BCP-47 locale for the day and month names, the digits the days and
   * years are written in, and the days' accessible names. Unset, it's a
   * `LocaleProvider`'s, and with neither, the runtime's, while the days and
   * years keep plain digits. On a server render that is the server's, so the server and the browser
   * can name the month and the weekdays in different languages: give a
   * locale, here or through a `LocaleProvider`, where the two can differ.
   * A `LocaleProvider` drops a tag `Intl` refuses, such as `"en_US"`, with
   * a development warning, but this `locale` isn't checked, and formatting
   * with such a tag can throw `Intl`'s `RangeError`. Write tags with a
   * hyphen, `"en-US"`.
   */
  locale?: string;
  /**
   * Day the week starts on (0 = Sunday). Unset inside a `LocaleProvider`,
   * it's the first day of the week in the Calendar's locale, and elsewhere,
   * or with seven `dayNames` of your own, Sunday.
   * @defaultValue 0
   */
  firstDayOfWeek?: DayOfWeek;
  /**
   * The seven day names, shown exactly as given from the first column, so
   * they start on the day the week does, as on `DateInput`.
   */
  dayNames?: string[];
  /** The twelve month names. */
  monthNames?: string[];
  /** Shows the dimmed days of the months before and after, to fill each week. */
  nearbyMonthDays?: boolean;
  /**
   * Adds a column of week numbers before the days of each month on show. A
   * week that starts on Monday is numbered as ISO 8601 numbers it, where
   * week 1 is the one holding 4 January, so the first days of January can
   * fall in week 52 or 53. With any other `firstDayOfWeek`, week 1 is the
   * one holding 1 January. The numbers aren't buttons: at
   * `granularity="week"` a week is picked by any of its days.
   * @defaultValue false
   */
  weekNumbers?: boolean;
  /**
   * Bulma color for the picked days. Today and the focus ring take its
   * `-on-scheme` variant. Unset, the `--bulma-dateinput-*` variables decide,
   * and they follow `primary`. Forced colors (Windows' contrast themes)
   * replaces the fill, so there the picked days are drawn in the system's
   * highlight colors instead, whatever the color, which needs bestax's CSS.
   */
  color?:
    'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger' | undefined;
  /** Size of the cells and their text. */
  size?: 'small' | 'medium' | 'large' | undefined;
  /**
   * `'week'` keeps the day grid, where a pick takes the whole week and every
   * day of the picked week is selected, `'month'` shows a year's months,
   * `'quarter'` its four quarters and `'year'` the year list. A pick is the
   * first day of that period, as on `DateInput`: for a week, the day it
   * starts on by `firstDayOfWeek`. A week can be picked while any day in it
   * can, so a day that is disabled on its own still picks its week. With
   * `selectionMode="multiple"` the list holds each period's first day. With
   * `selectionMode="range"` a range runs from one period to another, and both
   * its ends are first days: June to August is 1 June and 1 August, so the
   * end is the first day of the last period, not the range's last day.
   * @defaultValue 'day'
   */
  granularity?: DateGranularity;
  /** The visible and accessible strings, in your app's language, as on the date pickers. */
  labels?: PickerLabels;
  /** Text color helper. */
  textColor?: (typeof validColors)[number] | 'inherit' | 'current';
  /** Background color helper. */
  bgColor?: (typeof validColors)[number] | 'inherit' | 'current';
  /** Additional CSS classes. */
  className?: string | undefined;
}

/** Props for a Calendar that picks one day, or one week, month, quarter or year with `granularity`. */
export interface CalendarSingleProps extends CalendarBaseProps {
  /**
   * How a click, Enter or Space picks: `'single'` picks one day,
   * `'multiple'` adds a day to a list or takes it back out, and `'range'`
   * picks a range's start and then its end. With `granularity` each picks
   * weeks, months, quarters or years the same way. The value's type follows
   * it.
   * @defaultValue 'single'
   */
  selectionMode?: 'single';
  /**
   * The picked day when you hold the state, or `null` for none: a `Date`,
   * with `selectionMode="multiple"` a list of them, where `[]` is empty, or
   * with `selectionMode="range"` a `[start, end]` pair, start first, where
   * `[null, null]` is empty. Picking then only calls `onChange`, and nothing
   * changes until you pass the new value. With neither this nor
   * `defaultValue`, nothing shows as picked. A new value from outside
   * doesn't turn the month on show: hold `month` to show it.
   */
  value?: Date | null | undefined;
  /** The value to begin with, when the Calendar holds its own state. */
  defaultValue?: Date | null | undefined;
  /**
   * Called with what was picked: the day, typed as `DateInput`'s so one
   * handler fits both, with `selectionMode="multiple"` the new list, earliest
   * first, or with `selectionMode="range"` both ends in one call, start
   * first, once the second is picked.
   */
  onChange?: ((value: Date | null) => void) | undefined;
  /**
   * Ready-made days, such as "Today", to pick from a list of buttons beside the calendar, above
   * it on a narrow screen. A click picks through `onChange` and turns to the
   * month it's in. `null` picks nothing. One the calendar can't pick is disabled. Give `value` a
   * function for a day that moves, so it's worked out on the click.
   */
  presets?: PickerPreset<Date | null>[];
  /** Only a Calendar that picks several days takes it. */
  maxSelected?: never;
}

/** Props for a Calendar that picks several days, or several weeks, months, quarters or years with `granularity`. */
export interface CalendarMultipleProps extends CalendarBaseProps {
  /** A pick adds a day to the list, and a pick of a day in it takes it out. */
  selectionMode: 'multiple';
  /**
   * The picked days when you hold the state, in any order. `[]` is empty.
   * Days given twice count once.
   */
  value?: Date[] | undefined;
  /** The days picked to begin with, when the Calendar holds its own state. */
  defaultValue?: Date[] | undefined;
  /**
   * Called with the whole new list after each pick, earliest first and each
   * at local midnight. At a coarser `granularity` it holds the first day of
   * each period.
   */
  onChange?: ((value: Date[]) => void) | undefined;
  /**
   * With `selectionMode="multiple"`, how many days can be picked. Once that
   * many are, the others show disabled and can't be picked, though the keys
   * still move through them, until one is taken out. A `value` with more
   * keeps them all. A picked day that `min`, `max` or a disabled-day prop
   * rules out counts too, and can't be taken out here, so leave room for any
   * your `value` starts with.
   */
  maxSelected?: number;
  /**
   * Ready-made lists of days to pick from a list of buttons beside the calendar, above
   * it on a narrow screen. A click picks
   * the whole list, in place of what is picked, through `onChange` and turns to the
   * month it's in. `[]` picks nothing.
   * One with more than `maxSelected`, counted by period, is disabled too. One the calendar can't pick is disabled. Give `value` a
   * function for days that move, so it's worked out on the click.
   */
  presets?: PickerPreset<Date[]>[];
}

/** Props for a Calendar that picks a range of days, or of weeks, months, quarters or years with `granularity`. */
export interface CalendarRangeProps extends CalendarBaseProps {
  /**
   * A first pick marks the start, a second the end, and Escape drops a start
   * that has no end yet.
   */
  selectionMode: 'range';
  /**
   * The picked range when you hold the state, start first. `[null, null]` is
   * empty. With `granularity`, an end anywhere in a period reads as that
   * period.
   */
  value?: DateRangeValue | undefined;
  /** The range picked to begin with, when the Calendar holds its own state. */
  defaultValue?: DateRangeValue | undefined;
  /**
   * Called once both ends are picked, in one call, start first, as
   * `DateRangeInput`'s calendar commits. With `granularity`, each end is the
   * first day of its period.
   */
  onChange?: ((value: DateRangeValue) => void) | undefined;
  /**
   * Ready-made ranges, such as "This week", to pick from a list of buttons beside the calendar, above
   * it on a narrow screen. A click picks
   * both ends through `onChange` and turns to the
   * month it's in. `[null, null]` picks nothing. With `granularity`, an end
   * anywhere in a period picks that period. One the calendar can't pick, or
   * with only one end, is disabled. Give `value` a
   * function for a range that moves, so it's worked out on the click.
   */
  presets?: PickerPreset<DateRangeValue>[];
  /** Only a Calendar that picks several days takes it. */
  maxSelected?: never;
}

/** Props for the Calendar component. */
export type CalendarProps =
  CalendarSingleProps | CalendarMultipleProps | CalendarRangeProps;

const EMPTY_RANGE: DateRangeValue = [null, null];
const NO_DATES: Date[] = [];

/** Warns once about a value whose shape doesn't fit `selectionMode`. */
function warnMismatch(
  given: unknown,
  mode: CalendarSelectionMode,
  prop: string
) {
  if (given === undefined || given === null) return;
  if (mode === 'multiple') {
    if (Array.isArray(given)) return;
    warnOnce(
      `calendar-${prop}-not-list`,
      `[bestax-bulma] Calendar with selectionMode="multiple" was given a ` +
        `${prop} that isn't an array of Dates, so it shows nothing as ` +
        'picked. Pass an array, [] for none.'
    );
  } else if (mode === 'range' && !Array.isArray(given)) {
    warnOnce(
      `calendar-${prop}-not-range`,
      `[bestax-bulma] Calendar with selectionMode="range" was given a ` +
        `${prop} that isn't a [start, end] pair, so it shows nothing as ` +
        'picked. Pass [start, end], with null for a missing end.'
    );
  } else if (mode === 'single' && !(given instanceof Date)) {
    warnOnce(
      `calendar-${prop}-not-date`,
      `[bestax-bulma] Calendar was given a ${prop} that isn't a Date, so it ` +
        'shows nothing as picked. Pass a Date, or set selectionMode="range" ' +
        'to pick a [start, end] pair, or "multiple" to pick a list.'
    );
  }
}

/**
 * The `Calendar` component shows months on the page, not behind an input,
 * where a click picks a day, several days or a range and each day can show
 * what's on it.
 *
 * It's the grid the date pickers draw, with no `Field`, label or hidden
 * input: a form that posts a date uses `DateInput inline` instead.
 *
 * @function
 * @param {CalendarProps} props - Props for the Calendar component.
 * @returns {JSX.Element} The rendered calendar.
 *
 * @example
 * <Calendar aria-label="Pick a day" value={day} onChange={setDay} />
 *
 * @example
 * // Up to three days, one click each
 * <Calendar
 *   aria-label="Days you can make"
 *   selectionMode="multiple"
 *   maxSelected={3}
 *   value={days}
 *   onChange={setDays}
 * />
 *
 * @example
 * // A stay that crosses a month's end
 * <Calendar
 *   aria-label="Your stay"
 *   selectionMode="range"
 *   monthsToShow={2}
 *   value={stay}
 *   onChange={setStay}
 * />
 */
export const Calendar = forwardRef<HTMLDivElement, CalendarProps>(
  (props, ref) => {
    const {
      selectionMode = 'single',
      value: valueProp,
      defaultValue,
      onChange,
      granularity = 'day',
      maxSelected,
      month: monthProp,
      defaultMonth,
      onMonthChange,
      monthsToShow = 1,
      dayTemplate,
      getDayLabel,
      loading = false,
      readOnly = false,
      disabled: disabledProp,
      isFullwidth = false,
      min,
      max,
      shouldDisableDate,
      unselectableDates,
      locale: localeProp,
      firstDayOfWeek: firstDayOfWeekProp,
      dayNames,
      monthNames,
      nearbyMonthDays = true,
      weekNumbers = false,
      color,
      size,
      labels,
      presets,
      textColor,
      bgColor,
      className,
      ...props_
    } = props;
    const isRange = selectionMode === 'range';
    const isMultiple = selectionMode === 'multiple';

    const { bulmaHelperClasses, rest } = useBulmaClasses({
      color: textColor,
      backgroundColor: bgColor,
      ...props_,
    });
    const focusWithin = useFocusWithin(rest.onFocus, rest.onBlur);

    // A LocaleProvider around it sets its default locale and, through that,
    // the day its week starts on, as it does for the pickers.
    const locale = usePickerLocale(localeProp);
    const localeScope = usePickerLocaleScope(localeProp, props_.dir);
    const firstDayOfWeek = usePickerFirstDayOfWeek(
      firstDayOfWeekProp,
      locale,
      hasOwnDayNames(dayNames)
    );
    const disabled = useFieldsetDisabled(disabledProp);

    warnMismatch(valueProp, selectionMode, 'value');
    warnMismatch(defaultValue, selectionMode, 'defaultValue');

    const [presetPicks, setPresetPicks] = useState(0);
    const [held, setHeld] = useControlled<CalendarValue>(
      valueProp,
      defaultValue ?? null
    );
    // The value in the shape the mode reads, where one that doesn't fit
    // shows nothing as picked.
    const single =
      selectionMode === 'single' && held instanceof Date ? held : null;
    const range =
      isRange && Array.isArray(held) ? (held as DateRangeValue) : EMPTY_RANGE;
    const picked = useMemo(
      () =>
        isMultiple && Array.isArray(held)
          ? pickedPeriods(held, granularity, firstDayOfWeek)
          : NO_DATES,
      [isMultiple, held, granularity, firstDayOfWeek]
    );
    // The day itself rather than its period's first, which for a week can be
    // in the month before.
    const firstPicked = useMemo(
      () =>
        isMultiple && Array.isArray(held) ? pickedPeriods(held)[0] : undefined,
      [isMultiple, held]
    );
    const valueStart = isRange
      ? (range[0] ?? range[1])
      : (single ?? firstPicked ?? null);

    // Nothing before year 1 is in range, as in HTML's date inputs.
    const lowerBound = useMemo(() => floorMin(min), [min]);

    // The first month on show, held here unless `month` is given: a
    // `defaultMonth` as given, else the month of the value or of today, as
    // the first of a page inside `min` and `max` where they leave room for
    // it, the way the grid pages, so a value outside them doesn't open on
    // months whose days are all disabled.
    const firstMonth = () => {
      if (defaultMonth) return startOfMonth(defaultMonth);
      const start = valueStart ?? clampDate(new Date(), lowerBound, max);
      const showsDays = granularity === 'day' || granularity === 'week';
      const count = showsDays ? pageMonthCount(monthsToShow) : 1;
      return monthFromIndex(fitPage(monthIndex(start), count, lowerBound, max));
    };
    const [month, setOwnMonth] = useControlled<Date>(monthProp, firstMonth());

    // The day the keys move from: the value, else the month on show. The
    // grid keeps it on the months on show, so a value in another month reads
    // as the nearest day of them. The year list has no month on show, and
    // opens on the year of `month` before the value's. A new granularity
    // starts the grid over, so focus starts over too.
    // It has no time of day, which the keys would carry from day to day, and
    // which would put the last day of `max` past it.
    const startingFocus = () =>
      startOfDay(
        clampDate(
          granularity === 'year' ? month : (valueStart ?? month),
          lowerBound,
          max
        )
      );
    const [focusedDate, setFocusedDate] = useState<Date>(startingFocus);
    const [focusGranularity, setFocusGranularity] = useState(granularity);
    if (focusGranularity !== granularity) {
      setFocusGranularity(granularity);
      setFocusedDate(startingFocus());
    }
    // Bounds that change after mount pull the focused day back inside them.
    // A day already inside them stays the same Date, so bounds written inline
    // cost no extra render.
    useEffect(() => {
      setFocusedDate(prev => {
        const next = startOfDay(
          clampFocus(prev, min, max, granularity, firstDayOfWeek)
        );
        return next.getTime() === prev.getTime() ? prev : next;
      });
    }, [min, max, granularity, firstDayOfWeek]);

    const handleMonthChange = useCallback(
      (next: Date) => {
        setOwnMonth(next);
        onMonthChange?.(next);
      },
      [setOwnMonth, onMonthChange]
    );

    // A pick is the day at midnight, as a click on its cell gives. Enter
    // hands over the focused day, which can carry a time of day.
    const handleSelect = useCallback(
      (date: Date) => {
        const day = startOfDay(date);
        if (isMultiple) {
          const next = togglePicked(picked, day);
          setHeld(next);
          (onChange as CalendarMultipleProps['onChange'])?.(next);
        } else {
          setHeld(day);
          (onChange as CalendarSingleProps['onChange'])?.(day);
        }
      },
      [setHeld, onChange, isMultiple, picked]
    );

    const handleRangeSelect = useCallback(
      (start: Date, end: Date) => {
        const next: DateRangeValue = [start, end];
        setHeld(next);
        (onChange as CalendarRangeProps['onChange'])?.(next);
      },
      [setHeld, onChange]
    );

    // A preset holds a value in the shape the mode picks, judged as the
    // calendar judges the picks it's made of, and picked whole.
    const isPresetRuledOut = (value: CalendarValue) => {
      const list = Array.isArray(value) ? value : [value];
      const constraints = { shouldDisableDate, unselectableDates };
      if (
        list.some(
          d =>
            d &&
            isPickRuledOut(
              d,
              granularity,
              { min, max, ...constraints },
              firstDayOfWeek
            )
        )
      ) {
        return true;
      }
      if (isMultiple) {
        const count = pickedPeriods(list, granularity, firstDayOfWeek).length;
        return count > (maxSelected ?? Infinity);
      }
      const [from, to] = list;
      // `onChange` promises both ends, so half a range isn't one to pick.
      if (isRange && !from !== !to) return true;
      return (
        !!from &&
        !!to &&
        !canCloseRange(
          from,
          to,
          constraints,
          false,
          granularity,
          firstDayOfWeek
        )
      );
    };
    const handlePreset = (value: CalendarValue) => {
      setPresetPicks(n => n + 1);
      const list = Array.isArray(value) ? value : [value];
      const first = pickedPeriods(list)[0];
      if (isMultiple) {
        const next = pickedPeriods(list, granularity, firstDayOfWeek);
        setHeld(next);
        (onChange as CalendarMultipleProps['onChange'])?.(next);
      } else if (isRange) {
        const next = list.map(
          d => d && startOfPeriod(d, granularity, firstDayOfWeek)
        ) as DateRangeValue;
        setHeld(next);
        (onChange as CalendarRangeProps['onChange'])?.(next);
      } else {
        const next =
          first === undefined
            ? null
            : startOfPeriod(first, granularity, firstDayOfWeek);
        setHeld(next);
        (onChange as CalendarSingleProps['onChange'])?.(next);
      }
      if (!first) return;
      // The calendar turns to it, by the year over months and quarters.
      setFocusedDate(first);
      if (granularity === 'month' || granularity === 'quarter') {
        if (first.getFullYear() !== month.getFullYear()) {
          handleMonthChange(makeDate(first.getFullYear()));
        }
      } else if (granularity !== 'year') {
        const shown = monthIndex(month);
        const count = pageMonthCount(monthsToShow);
        const page = pageHolding(first, shown, count, lowerBound, max, 'first');
        if (page !== shown) handleMonthChange(monthFromIndex(page));
      }
    };

    const rootClass = usePrefixedClassNames('calendar', {
      'is-fullwidth': isFullwidth,
    });
    const gridId = `calendar-${useId()}`;

    // Named, the root is a group, as `DateRangeInput inline`'s is: by your
    // `aria-label` or `aria-labelledby`, else by a labeled Field around it.
    const { ariaLabelledBy } = useAutoLabelledBy({
      label: undefined,
      rendersLabel: false,
      callerProps: rest,
    });
    const named =
      !!ariaLabelledBy ||
      rest['aria-label'] !== undefined ||
      rest['aria-labelledby'] !== undefined;

    const shared = {
      id: gridId,
      granularity,
      focusedDate,
      onFocusedDateChange: setFocusedDate,
      month,
      monthsToShow,
      onMonthChange: handleMonthChange,
      min,
      max,
      shouldDisableDate,
      unselectableDates,
      firstDayOfWeek,
      locale,
      dayNames,
      monthNames,
      nearbyMonthDays,
      weekNumbers,
      color,
      size,
      labels,
      disabled,
      readOnly,
      fullDateNames: true,
      getDayLabel,
      dayContent: dayTemplate,
      busy: loading,
      outsidePicks: presetPicks,
    };

    return (
      <div
        role={named ? 'group' : undefined}
        aria-labelledby={ariaLabelledBy}
        {...localeScope.rootAttrs}
        {...rest}
        {...focusWithin}
        ref={ref}
        className={classNames(rootClass, bulmaHelperClasses, className)}
      >
        <PickerPresets
          presets={presets as PickerPreset<CalendarValue>[] | undefined}
          isRuledOut={isPresetRuledOut}
          onPick={handlePreset}
          disabled={disabled || readOnly}
          label={mergeLabels(labels).presets}
          size={size}
        >
          {isRange ? (
            <CalendarGrid
              // A new granularity starts the grid over on its own view.
              key={`range-${granularity}`}
              {...shared}
              range={range}
              onRangeSelect={handleRangeSelect}
            />
          ) : (
            <CalendarGrid
              key={granularity}
              {...shared}
              {...(isMultiple
                ? { values: picked, maxSelected }
                : { value: single })}
              onSelect={handleSelect}
            />
          )}
        </PickerPresets>
      </div>
    );
  }
);

Calendar.displayName = 'Calendar';

export default Calendar;
