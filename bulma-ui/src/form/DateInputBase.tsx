import React, {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { classNames, usePrefixedClassNames } from '../helpers/classNames';
import { useMergedRef } from '../helpers/mergeRefs';
import { useControlled } from '../helpers/useControlled';
import { useFocusWithin } from '../helpers/useFocusWithin';
import { useFormReset } from '../helpers/useFormReset';
import { BulmaClassesProps } from '../helpers/useBulmaClasses';
import { useFieldHelperClasses } from '../helpers/useFieldHelperClasses';
import {
  PickerPosition,
  DayOfWeek,
  DateGranularity,
  PickerLabels,
  mergeLabels,
} from './_pickerInternals/pickerTypes';
import {
  parseDate,
  DateFormatOption,
  fromIsoValue,
  toIsoValue,
} from './_pickerInternals/formatters';
import {
  isWithin,
  clampDate,
  clampFocus,
  floorMin,
  isSameDay,
  isPeriodUnselectable,
  startOfDay,
  startOfPeriod,
  endOfPeriod,
  isPickRuledOut,
} from './_pickerInternals/dateUtils';
import { Calendar, CALENDAR_FOCUSED_CELL } from './_pickerInternals/Calendar';
import {
  PickerPresets,
  type PickerPreset,
} from './_pickerInternals/PickerPresets';
import { PickerClear } from './_pickerInternals/PickerClear';
import { PickerPopover } from './_pickerInternals/PickerPopover';
import { useNativeMobilePicker } from './_pickerInternals/useNativeMobilePicker';
import { useFollowValue } from './_pickerInternals/useFollowValue';
import { useSegmentedEntry } from './_pickerInternals/useSegmentedEntry';
import {
  DEFAULT_FORMATS,
  SKIPPED_SEGMENTS,
  toFormValue,
  useNativeInputType,
  usePeriodFormat,
} from './_pickerInternals/granularity';
import {
  hasOwnDayNames,
  usePickerFirstDayOfWeek,
  usePickerLocale,
  usePickerLocaleScope,
} from './_pickerInternals/useLocaleDefaults';
import { useControlLoading } from './controlLoading';
import { useFieldLabelTarget, useFieldsetDisabled } from './FormContext';
import { useAutoLabelledBy } from './useAutoLabelId';
import {
  joinIds,
  splitControlState,
  useFieldMessageId,
} from './useFieldMessage';
import { Icon } from '../elements/Icon';

const CHOOSE_LABELS = {
  day: 'chooseDate',
  week: 'chooseWeek',
  month: 'chooseMonth',
  quarter: 'chooseQuarter',
  year: 'chooseYear',
} as const satisfies Record<DateGranularity, keyof PickerLabels>;

/**
 * Props for the raw DateInput base. Use the higher-level `DateInput` for
 * Field/Control composition; `DateInputBase` is the input + popover only.
 * `aria-invalid` and `aria-errormessage`, which report the input's state,
 * go on the `<input>`, and inline, where there is none, on the `<div>`.
 * `autoComplete` goes on the `<input>` too, the text field's `off` unless
 * you give one, and inline nowhere.
 *
 * @helperProps Helper props go on the `.dateinput-container` `<div>`, with
 * `className` and the other attributes, except that the background helpers
 * go on the `<input>`, and the text helpers on both, since Bulma's `.input`
 * sets its own background and font, and the popover inside the `<div>`
 * takes the text ones. Inline they all go on the `<div>`, and on the native
 * mobile input, on the `<input>`.
 *
 * Among the other attributes, `aria-label`, `aria-labelledby` and
 * `aria-describedby` go on the `<div>` too, so they don't name or describe
 * the `<input>`, except the native one `mobileNative` renders. Name it with
 * `DateInput`'s `label`; with a labeled `Field` that isn't `grouped` or
 * `hasAddons`, if you give it no `id`; or with an `id` and a
 * `<label htmlFor>` of your own. Describe it with `DateInput`'s `message`:
 * `DateInputBase` on its own has no way to describe it. Inline there is no
 * `<input>` to name.
 * @extraProp {React.FocusEventHandler<HTMLInputElement>} [onFocus] - Called once, as focus comes into the control from outside it, and not as it moves between its parts: the field, its button and the popover, or the inline calendar. With `inline` there's no input, and the event's `currentTarget` is the picker's `<div>`.
 * @extraProp {React.FocusEventHandler<HTMLInputElement>} [onBlur] - Called once, as focus leaves the control as a whole, and not as it moves between its parts: the field, its button and the popover, or the inline calendar. With `inline` there's no input, and the event's `currentTarget` is the picker's `<div>`.
 */
export interface DateInputBaseProps
  extends
    Omit<
      React.InputHTMLAttributes<HTMLInputElement>,
      | 'value'
      | 'defaultValue'
      | 'onChange'
      | 'size'
      | 'color'
      | 'min'
      | 'max'
      | 'type'
      | 'popover'
    >,
    Omit<BulmaClassesProps, 'color'> {
  /**
   * Controlled selected date. A typed change you turn down, by leaving
   * `value` as it was, stays on show while the user is in the field, and the
   * field shows `value` again once they leave it. That happens after `onBlur`
   * has run, so in a blur handler `event.target.value` is still the typed
   * text. Go by the `value` you hold there. The calendar turns to a `value`
   * you set later, or once the user has left the calendar if they're in it
   * then.
   */
  value?: Date | null | undefined;
  /**
   * Initial date for uncontrolled usage. A reset of the control's form puts the
   * value back to this, and calls `onChange` with it when that changes the
   * value. A `value` you hold is left as it is, and `onChange` isn't called.
   */
  defaultValue?: Date | null | undefined;
  /**
   * Fired when the value changes. A day picked in the calendar, by click or
   * by key, arrives at local midnight. Typing with a token `format` commits
   * on each key, so a year arrives digit by digit, and in an empty field the
   * parts not typed yet are today's: a date typed halfway and left is a whole
   * value.
   */
  onChange?: ((d: Date | null) => void) | undefined;
  /** Fired when the popover opens. */
  onOpen?: () => void;
  /** Fired when the popover closes. */
  onClose?: () => void;
  /**
   * Earliest selectable date. Its time of day doesn't count, so
   * `min={new Date()}` allows today, which commits as today at midnight. A
   * `min` before year 1 is raised to 1 January of year 1, where the range
   * starts without one too: HTML's date and month inputs hold no earlier
   * year, so the calendar and typing stop there.
   */
  min?: Date | undefined;
  /** Latest selectable date. */
  max?: Date | undefined;
  /**
   * Disable the input. An `inline` calendar disables its days and header
   * buttons, but its hidden input still submits the value, where a disabled
   * input submits nothing.
   */
  disabled?: boolean | undefined;
  /**
   * Make the input read-only. An `inline` calendar still moves through the
   * dates by key and by its header, but a click, Enter or Space picks
   * nothing.
   */
  readOnly?: boolean | undefined;
  /** Placeholder text for the input. */
  placeholder?: string | undefined;
  /**
   * What the calendar shows and what a selection means: `'day'` shows the
   * day grid, `'week'` the day grid too, where a pick takes the whole week,
   * `'month'` a grid of the focused year's months whose header steps a year
   * at a time, `'quarter'` that year's four quarters the same way, and
   * `'year'` the year list. A week, month, quarter or year value is the first
   * day of that period at local midnight, so `onChange` gets
   * `new Date(2026, 5, 1)` for June 2026, `new Date(2026, 3, 1)` for its
   * second quarter, and for a week the day it starts on by `firstDayOfWeek`.
   * A `value` elsewhere in the period shows as that period and stays as
   * given until the user picks a period or types a different one. `min`,
   * `max`, `shouldDisableDate` and `unselectableDates` judge whole periods: a
   * period can be picked while any day in it can, so a `min` of 15 June
   * still allows June, and June commits as 1 June, earlier than that `min`.
   * In a week picker a day that is disabled on its own still picks its week.
   * The default `format` follows the granularity (`'YYYY-MM'`, `'YYYY-Q'`,
   * `'YYYY'`); a custom `format` with finer tokens still renders them, but
   * typing skips them. A week is written as its first day, `'YYYY-MM-DD'`,
   * and `format` has no token for a week's number. Its field takes a typed
   * date as free text, with no segments, and reads it on Enter or as the
   * field is left, as the week holding that date. `firstDayOfWeek`,
   * `dayNames`, `nearbyMonthDays` and `weekNumbers` only affect the day
   * grid, and an `inline` calendar's hidden form value is `YYYY-MM` or
   * `YYYY`, or for a week or a quarter its first day, `YYYY-MM-DD`. The
   * `labels` keys `chooseWeek` / `chooseMonth` / `chooseQuarter` /
   * `chooseYear` name the launcher and popover, `prevYear` / `nextYear` the
   * month and quarter grids' header buttons, and `quarter` is what a
   * quarter's cell writes before its number.
   * @defaultValue 'day'
   */
  granularity?: DateGranularity;
  /**
   * Token format string or `Intl.DateTimeFormat` options. Defaults to
   * `'YYYY-MM-DD'`, or to `'YYYY-MM'` / `'YYYY-Q'` / `'YYYY'` when
   * `granularity` is `'month'` / `'quarter'` / `'year'`. At `'quarter'`
   * the `Q` token writes the quarter with its letter, `Q3`, so a quarter's
   * format can't hold a literal capital Q. At any other granularity `Q` is
   * the letter.
   * @defaultValue 'YYYY-MM-DD'
   */
  format?: DateFormatOption;
  /**
   * Custom parser (use when `format` is `Intl.DateTimeFormatOptions`).
   * Enter and leaving the field call it only if the user changed the text,
   * so focus passing through commits nothing and the value keeps what the
   * format leaves out, such as the time of day.
   */
  parse?: (s: string) => Date | null;
  /**
   * BCP-47 locale tag for day/month names, the digits the calendar numbers
   * its days and years in, and Intl formatting. Unset, it is the `locale` of
   * a `LocaleProvider` around the picker, and with neither, `Intl` uses the
   * runtime's own locale and the calendar numbers its days and years in plain
   * digits. On a server render that locale is the server's, so an `inline`
   * calendar rendered there names its days in the server's language and the
   * browser's own render names them in the browser's: give it a locale, here
   * or through a `LocaleProvider`, where the two can differ.
   * A `LocaleProvider` drops a tag `Intl` refuses, such as `"en_US"`, with
   * a development warning, but this `locale` isn't checked, and formatting
   * with such a tag can throw `Intl`'s `RangeError`. Write tags with a
   * hyphen, `"en-US"`.
   */
  locale?: string;
  /**
   * Render the calendar inline (no popover).
   * On a server-rendered page it marks today once the page hydrates, by
   * the browser's clock rather than the server's. With no `value` or
   * `defaultValue` it opens on the month the clock reads, and around the end
   * of a month the server's clock and the browser's can read different
   * months, so give it a date both render the same.
   * Inline, the root is a `role="group"` when something names it: a labeled
   * `Field` around it that isn't `grouped` or `hasAddons` and has no
   * `labelProps.htmlFor`, or an `aria-label` or `aria-labelledby` you give
   * it. The `message` of a wrapper around it describes it then.
   */
  inline?: boolean;
  /**
   * Use `<input type="date">` on coarse-pointer + small-viewport devices. At
   * `'month'` granularity it uses `<input type="month">` where the browser
   * implements one, as Chromium browsers, Safari on iOS and Firefox for
   * Android do, and the calendar where it doesn't, as in desktop Firefox.
   * Desktop Safari accepts the type but draws no month control, so forcing
   * `true` there shows a plain text box. At `'week'` granularity it uses
   * `<input type="week">` where the browser implements one, and only when
   * the week starts on Monday, since that input picks ISO 8601 weeks, which
   * do: with any other `firstDayOfWeek` it renders the calendar. HTML has no
   * quarter or year input, so those granularities always render the
   * calendar.
   */
  mobileNative?: boolean | 'auto';
  /** Allow segmented keyboard typing in the input (type the date directly, auto-advancing across segments). `false` makes the field picker-only. */
  editable?: boolean;
  /** Whether the calendar popover exists. `false` makes the field input-only (segmented typing, no popover). */
  popover?: boolean | undefined;
  /**
   * Open the popover when the input is focused. Focus that a closing popover
   * hands back to the input leaves it closed. Dismissing it commits nothing:
   * an empty field stays empty, and leaving afterwards commits only what was
   * typed since. With it off, the launcher or Alt+ArrowDown opens it.
   */
  openOnFocus?: boolean;
  /** Close the popover after a date is selected. */
  closeOnSelect?: boolean;
  /**
   * Ready-made dates to pick from a list of buttons, such as "Today".
   * They sit in the popover, or beside an `inline` calendar, and above it on
   * a narrow screen, so a native input (`mobileNative`) has none. A click
   * picks as a click on the calendar does: it goes through `onChange` and
   * follows `closeOnSelect`. `null` clears the field. One the calendar can't
   * pick, outside `min` and `max` or disabled, is disabled. Give `value` a
   * function for a date that moves, so it's worked out on the click.
   */
  presets?: PickerPreset<Date | null>[];
  /**
   * Where the popover opens against the field. Left out, it opens below and
   * lines up with the field's start edge, which is its right edge when the
   * picker reads right to left. A corner you pass stays physical, so
   * `bottom-left` lines up the left edges either way.
   * A panel that would run past the viewport's left or right edge keeps
   * its corner and moves sideways, just far enough to fit or, wider than
   * the viewport, to the edge its text starts from.
   * @defaultValue 'bottom-left'
   */
  position?: PickerPosition;
  /**
   * Render the popover through a portal, into the `portalContainer` a
   * `ConfigProvider` sets, else the overlay it's in that takes its popups,
   * such as a `Modal`, else `document.body`.
   */
  appendToBody?: boolean;
  /**
   * Bulma color modifier for the input, also carried by the calendar, where it
   * colors the selected date. Today's date and the keyboard focus ring take
   * the color's `-on-scheme` variant, which Bulma adjusts to contrast with the
   * background, so pale colors stay readable. Unset, the calendar uses its
   * `--bulma-dateinput-*` variables, which follow `primary` the same way by
   * default. Forced colors (Windows' contrast themes) replaces the fill, so
   * there the selected date is drawn in the system's highlight colors instead,
   * whatever the color, which needs bestax's CSS.
   */
  color?:
    'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger' | undefined;
  /** Size variant. */
  size?: 'small' | 'medium' | 'large' | undefined;
  /** Render the input with rounded corners. */
  isRounded?: boolean;
  /** Predicate to disable specific dates (e.g. weekends). Blocked dates are also rejected during manual typing. */
  shouldDisableDate?: (d: Date) => boolean;
  /** Convenience array of disabled dates; merged with `shouldDisableDate`. Matched by calendar day and also rejected during manual typing. */
  unselectableDates?: Date[];
  /**
   * Day the week starts on (0 = Sunday). Unset inside a `LocaleProvider`,
   * it is the first day of the week in the picker's locale, its own `locale`
   * or else the provider's, such as Monday for `"de"`. Elsewhere, with no
   * locale from either, or with seven `dayNames` of your own, it is Sunday:
   * set it with `dayNames` to start the week on another day.
   * @defaultValue 0
   */
  firstDayOfWeek?: DayOfWeek;
  /**
   * Override the 7 day-name labels (in calendar order, post-rotation). They
   * are shown exactly as given, from the first column, so they have to start
   * on the day the week does. With them, an unset `firstDayOfWeek` stays
   * Sunday even inside a `LocaleProvider`, so names written Sunday first keep
   * matching their columns; to start on the locale's day, set
   * `firstDayOfWeek` too and list the names from that day. They also name
   * the columns for assistive technology. Without them each column is named
   * by its full weekday in the picker's locale, which a server-rendered
   * calendar adds once the page hydrates.
   */
  dayNames?: string[];
  /**
   * Override the 12 month-name labels. With them the day grid's heading
   * reads the name, a space and the year, whatever order the locale writes
   * a month and its year in.
   */
  monthNames?: string[];
  /** Show dimmed dates from adjacent months in the grid. */
  nearbyMonthDays?: boolean;
  /**
   * Add a column of week numbers before the day grid's days, at any
   * granularity that shows it. A week that starts on Monday is numbered as
   * ISO 8601 numbers it, where week 1 is the one holding 4 January, so the
   * first days of January can fall in week 52 or 53. With any other
   * `firstDayOfWeek`, week 1 is the one holding 1 January. The numbers aren't
   * buttons: at `'week'` granularity a week is picked by any of its days.
   * @defaultValue false
   */
  weekNumbers?: boolean;
  /** Decorative left icon glyph for the wrapping `Control` (shown by default). Set `''` to hide. */
  iconLeftName?: string;
  /**
   * Show a clear button in the field while it holds a value. A press empties
   * the picker, calls `onChange` with `null`, closes the popover and
   * puts focus on the field. It isn't shown while the picker is disabled
   * or read-only, while a `Control` it sits in is loading, or with
   * `inline`, and a native mobile input gets none. `labels.clear` names it.
   * The button takes its room from the text, since the field grows no wider,
   * so a long value is cut off sooner in a narrow one.
   * @defaultValue false
   */
  clearable?: boolean;
  /**
   * Show a clickable launcher button on the right that toggles the popover.
   * Hidden by default while a `Control` it sits in shows its `isLoading`
   * spinner, which shares that right edge.
   * @defaultValue true
   */
  triggerIcon?: boolean;
  /** Glyph for the right launcher button. */
  triggerIconName?: string;
  /** Optional translatable string overrides (ARIA labels, button text). */
  labels?: PickerLabels;
}

/**
 * Raw DateInput — input + popover calendar without Field/Control wrapping.
 * Use `DateInput` for the convenience wrapper.
 *
 * @function
 * @param {DateInputBaseProps} props
 * @returns {JSX.Element}
 */
export const DateInputBase = forwardRef<HTMLInputElement, DateInputBaseProps>(
  (props, ref) => {
    const {
      value: controlledValue,
      defaultValue,
      onChange,
      onOpen,
      onClose,
      min,
      max,
      disabled: disabledProp,
      readOnly,
      placeholder,
      granularity = 'day',
      format,
      parse,
      locale: localeProp,
      inline = false,
      mobileNative = 'auto',
      editable = true,
      popover = true,
      openOnFocus = true,
      closeOnSelect = true,
      presets,
      position,
      appendToBody = false,
      color,
      size,
      isRounded,
      shouldDisableDate,
      unselectableDates,
      firstDayOfWeek: firstDayOfWeekProp,
      dayNames,
      monthNames,
      nearbyMonthDays = true,
      weekNumbers = false,
      className,
      name,
      form,
      autoComplete,
      required,
      id: idProp,
      onFocus,
      onClick,
      onKeyDown,
      onBlur,
      iconLeftName: _iconLeftName,
      clearable = false,
      triggerIcon: triggerIconProp,
      triggerIconName = 'chevron-down',
      labels,
      ...rest
    } = props;
    // A LocaleProvider around the picker sets its default locale and, through
    // that locale, the day its week starts on.
    const locale = usePickerLocale(localeProp);
    // Its own language and direction, which its root and a portaled panel
    // carry inside a provider.
    const localeScope = usePickerLocaleScope(localeProp, props.dir);
    const firstDayOfWeek = usePickerFirstDayOfWeek(
      firstDayOfWeekProp,
      locale,
      hasOwnDayNames(dayNames)
    );
    const disabled = useFieldsetDisabled(disabledProp);
    // Inside a labeled Field the input takes the id the label points at
    // when the caller set none, as InputBase does, and the popover's ids
    // follow it. Inline there is no input to name, so nothing takes the
    // Field's id or builds on it.
    const id = useFieldLabelTarget(idProp, !inline);
    // The launcher gives way to the loading spinner of a Control this sits in.
    const controlLoading = useControlLoading();
    const triggerIcon = triggerIconProp ?? !controlLoading;

    const t = mergeLabels(labels);
    const isDayGranularity = granularity === 'day';
    const resolvedFormat = format ?? DEFAULT_FORMATS[granularity];
    const { formatValue, quarterLetter } = usePeriodFormat(
      granularity,
      t.quarter
    );

    const [ownValue, setOwnValue] = useControlled<Date | null>(
      controlledValue,
      defaultValue ?? null
    );
    // A week or quarter is its first day, wherever in it the caller's date
    // falls, so the field and a form show the same day a pick commits.
    const ownTime = ownValue?.getTime();
    const value = useMemo(
      () =>
        ownTime !== undefined &&
        (granularity === 'week' || granularity === 'quarter')
          ? startOfPeriod(new Date(ownTime), granularity, firstDayOfWeek)
          : ownValue,
      // eslint-disable-next-line react-hooks/exhaustive-deps -- by its time
      [ownTime, granularity, firstDayOfWeek]
    );

    // Nothing before year 1 is in range, as in HTML's date inputs.
    const lowerBound = useMemo(() => floorMin(min), [min]);

    const initialFocused = useMemo(
      // The caller's own date, so a week that began in the month before
      // opens on the month the caller named.
      () => clampDate(ownValue ?? new Date(), lowerBound, max),
      // intentionally only on mount: keep focusedDate stable until value/open change
      // eslint-disable-next-line react-hooks/exhaustive-deps
      []
    );
    const [focusedDate, setFocusedDate] = useState<Date>(initialFocused);
    // Re-clamp focusedDate if min/max change after mount so the focused cell
    // never disappears outside the displayable range.
    useEffect(() => {
      setFocusedDate(prev =>
        clampFocus(prev, min, max, granularity, firstDayOfWeek)
      );
    }, [min, max, granularity, firstDayOfWeek]);
    const [open, setOpenState] = useState(false);
    const [presetPicks, setPresetPicks] = useState(0);
    const [text, setText] = useState<string>(
      value ? formatValue(value, resolvedFormat, locale) : ''
    );

    const inputRef = useRef<HTMLInputElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const reactId = useId();
    const popoverId = id ? `${id}-popover` : `picker-${reactId}`;

    // The input takes `aria-invalid` and `aria-errormessage`, which report
    // its state, and the container the rest (#2002). With no input, inline,
    // the container keeps them, as before.
    const { control: controlState, rest: containerRest } =
      splitControlState(rest);
    // The field takes the background and text helpers, since Bulma's `.input`
    // sets its own background and font. The container keeps the rest, and the
    // text helpers too where a popover inside it takes them.
    const {
      bulmaHelperClasses,
      backgroundClasses,
      textClasses,
      otherClasses,
      rest: cleanRest,
    } = useFieldHelperClasses(containerRest);

    // Inline there's no input for a label's `for` to name, so the picker is a
    // group, as DateRangeInputBase is, when something names it: a labeled
    // Field around it, or an `aria-label` or `aria-labelledby` you give it,
    // which wins. The wrapper's message describes the group then.
    const { ariaLabelledBy, named } = useAutoLabelledBy({
      label: undefined,
      rendersLabel: false,
      callerProps: rest,
    });

    const { shouldUseNative } = useNativeMobilePicker({
      force: mobileNative === 'auto' ? undefined : mobileNative,
    });
    const nativeType = useNativeInputType(granularity, firstDayOfWeek);
    const useNative = !inline && shouldUseNative && !!nativeType;

    const inputClass = usePrefixedClassNames('input', {
      [`is-${color}`]: !!color,
      [`is-${size}`]: !!size,
      'is-rounded': isRounded,
    });
    const containerClass = usePrefixedClassNames('dateinput-container');
    const triggerClass = usePrefixedClassNames('dateinput-trigger');

    // What the latest request asked for, so a second request in the same
    // event sees it before React renders. The callbacks fire here rather than
    // in a state updater, which StrictMode calls twice, and after the state
    // is set, so a request a callback makes is the one that lands last.
    const requestedOpenRef = useRef(false);
    const setOpen = useCallback(
      (next: boolean) => {
        if (requestedOpenRef.current === next) return;
        requestedOpenRef.current = next;
        setOpenState(next);
        if (next) onOpen?.();
        else onClose?.();
      },
      [onOpen, onClose]
    );

    // Sync displayed text with value when value changes externally.
    useEffect(() => {
      setText(value ? formatValue(value, resolvedFormat, locale) : '');
    }, [value, formatValue, resolvedFormat, locale]);

    // Moves the calendar's focused day to `d`. A week's value is its first
    // day, which can fall in the month before the one on show, so a focused
    // day already in that week stays where it is and the grid doesn't turn.
    const focusOn = useCallback(
      (d: Date) => {
        const weekOf = (day: Date) =>
          startOfPeriod(day, 'week', firstDayOfWeek).getTime();
        setFocusedDate(prev =>
          granularity === 'week' && weekOf(prev) === weekOf(d) ? prev : d
        );
      },
      [granularity, firstDayOfWeek]
    );

    // The calendar turns to a value the user didn't pick or type, as a preset
    // turns it.
    const { noteOwn, noteReset } = useFollowValue({
      dates: [ownValue],
      unitOf: d => startOfPeriod(d, granularity, firstDayOfWeek),
      inline,
      open,
      containerRef,
      turnTo: date => {
        setFocusedDate(clampDate(date, lowerBound, max));
        setPresetPicks(n => n + 1);
      },
    });

    const commitValue = useCallback(
      (next: Date | null) => {
        // A week, month, quarter or year value is its period's first day,
        // however the calendar, typing or parsing arrived at it.
        const committed =
          next && !isDayGranularity
            ? startOfPeriod(next, granularity, firstDayOfWeek)
            : next;
        noteOwn([committed]);
        setOwnValue(committed);
        // Keep the calendar's focused cell tracking typed / parsed values.
        // A week's focus goes to the date given, in the month it names.
        if (next && committed) {
          focusOn(granularity === 'week' ? next : committed);
        }
        onChange?.(committed);
      },
      [
        setOwnValue,
        onChange,
        isDayGranularity,
        granularity,
        firstDayOfWeek,
        focusOn,
        noteOwn,
      ]
    );

    // A reset of the form puts the value back to `defaultValue` and drops text
    // that was typed and not committed. A held value stays as its owner has it.
    useFormReset(
      containerRef,
      () => {
        setText(value ? formatValue(value, resolvedFormat, locale) : '');
        dropTyped();
        if (controlledValue !== undefined) return;
        // By the period each falls in, since a commit keeps its first day.
        const back = defaultValue ?? null;
        const periodOf = (date: Date | null) =>
          date &&
          (isDayGranularity
            ? date
            : startOfPeriod(date, granularity, firstDayOfWeek)
          ).getTime();
        if (!Object.is(periodOf(back), periodOf(value))) {
          commitValue(back);
          noteReset([back]);
        }
      },
      { otherRef: inputRef, form }
    );

    // The day, week, month, quarter or year containing `min` stays
    // reachable, whatever time or day in it `min` is. At a coarser
    // granularity `max` widens to its period's end the same way.
    const periodMin = useMemo(
      () => startOfPeriod(lowerBound, granularity, firstDayOfWeek),
      [lowerBound, granularity, firstDayOfWeek]
    );
    const periodMax = useMemo(
      () =>
        max && !isDayGranularity
          ? endOfPeriod(max, granularity, firstDayOfWeek)
          : max,
      [max, isDayGranularity, granularity, firstDayOfWeek]
    );

    // A pick is the day at midnight, as a click on its cell gives. Enter hands
    // over the focused date, which can carry a time of day from the clock, a
    // value or a bound, so its time is dropped here.
    const handleSelect = useCallback(
      (picked: Date) => {
        const d = startOfDay(picked);
        if (!isWithin(d, periodMin, periodMax)) return;
        commitValue(d);
        focusOn(d);
        if (closeOnSelect) setOpen(false);
      },
      [periodMin, periodMax, commitValue, focusOn, closeOnSelect, setOpen]
    );

    const tryParse = useCallback(
      (s: string): Date | null => {
        const trimmed = s.trim();
        if (!trimmed) return null;
        const fmt = typeof format === 'string' ? format : undefined;
        return parse
          ? parse(trimmed)
          : parseDate(
              trimmed,
              fmt ?? DEFAULT_FORMATS[granularity],
              locale,
              quarterLetter
            );
      },
      [parse, format, locale, granularity, quarterLetter]
    );

    // The Date the user edits when starting without a current value (today at
    // midnight, or the start of this week, month, quarter or year; the hook
    // clamps to min/max on commit).
    const makeBaseDate = useCallback((): Date => {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      return isDayGranularity
        ? d
        : startOfPeriod(d, granularity, firstDayOfWeek);
    }, [isDayGranularity, granularity, firstDayOfWeek]);

    const canOpen = !!popover && !disabled && !readOnly;
    // A browser leaves a read-only input out of constraint validation, so a
    // required non-editable field drops native readOnly while staying
    // non-typeable with aria-readonly and inputMode="none" (#3349). Only when
    // the picker can open, so popover={false} never blocks a form for good.
    const takesFocusAsText = !editable && !!required && canOpen;
    const inputReadOnlyAttr = !takesFocusAsText && (!!readOnly || !editable);

    // Blocking predicate for manual entry, matching the calendar's
    // disabled-cell logic (shouldDisableDate + unselectableDates by day, or
    // every day of the period blocked at a coarser granularity).
    const isBlocked = useMemo(() => {
      if (!isDayGranularity) {
        const constraints = { min, max, shouldDisableDate, unselectableDates };
        return (d: Date) =>
          isPeriodUnselectable(d, granularity, constraints, firstDayOfWeek);
      }
      if (!shouldDisableDate && !unselectableDates?.length) return undefined;
      return (d: Date) =>
        !!shouldDisableDate?.(d) ||
        !!unselectableDates?.some(u => isSameDay(u, d));
    }, [
      isDayGranularity,
      granularity,
      firstDayOfWeek,
      min,
      max,
      shouldDisableDate,
      unselectableDates,
    ]);

    // Typing, and the re-parse on blur or Enter, that lands in the period the
    // value already holds commits nothing, so a `value` elsewhere in its
    // period changes only when the user picks or types a different period.
    const commitTyped = useCallback(
      (next: Date | null) => {
        if (
          next &&
          value &&
          !isDayGranularity &&
          startOfPeriod(next, granularity, firstDayOfWeek).getTime() ===
            startOfPeriod(value, granularity, firstDayOfWeek).getTime()
        ) {
          setText(formatValue(value, resolvedFormat, locale));
          return;
        }
        commitValue(next);
      },
      [
        value,
        isDayGranularity,
        granularity,
        firstDayOfWeek,
        formatValue,
        resolvedFormat,
        locale,
        commitValue,
      ]
    );

    const { inputHandlers, leave, dropTyped, clearWith } = useSegmentedEntry({
      format: resolvedFormat,
      skipKinds: SKIPPED_SEGMENTS[granularity],
      quarter: quarterLetter,
      value,
      commitValue: commitTyped,
      formatFn: formatValue,
      tryParse,
      text,
      setText,
      makeBaseDate,
      locale,
      min: periodMin,
      max: periodMax,
      isBlocked,
      disabled,
      readOnly,
      editable,
      popover,
      openOnFocus,
      closeOnSelect,
      isOpen: open,
      setOpen,
      inputRef,
      containerRef,
      onClick,
      onKeyDown,
    });

    const handlePopoverClose = useCallback(() => setOpen(false), [setOpen]);

    const handleClear = () => clearWith(() => commitValue(null));

    const combinedRef = useMergedRef(inputRef, ref);

    // The wrapper's message describes the input (#1963). The native input
    // lists it after the caller's ids; the text input takes it alone, since
    // the caller's attributes go on the container.
    const messageId = useFieldMessageId();

    // The field, its button and the popover are one control, wherever the
    // popover renders: the caller hears focus enter and leave the whole.
    // Leaving from the button or a popover inside the picker sends the input
    // no blur, so the typed text is settled here, before the caller hears.
    const handleLeave = useCallback(
      (event: React.FocusEvent<HTMLElement>) => {
        leave();
        onBlur?.(event as React.FocusEvent<HTMLInputElement>);
      },
      [leave, onBlur]
    );
    const focusWithin = useFocusWithin<HTMLElement>(onFocus, handleLeave, {
      portaledId: popoverId,
      // The text field, which inline has none of.
      target: inputRef,
      currentTarget: inputRef,
    });

    // Native mobile path renders <input type="date"> (type="month" for a
    // month picker, type="week" for a week picker).
    if (useNative) {
      return (
        <input
          {...localeScope.rootAttrs}
          {...cleanRest}
          onFocus={onFocus}
          onBlur={onBlur}
          ref={combinedRef}
          autoComplete={autoComplete}
          aria-describedby={joinIds(cleanRest['aria-describedby'], messageId)}
          {...controlState}
          type={nativeType}
          className={classNames(inputClass, bulmaHelperClasses, className)}
          value={value ? toIsoValue(value, granularity) : ''}
          onChange={e => {
            const parsed = e.target.value
              ? fromIsoValue(e.target.value, granularity)
              : null;
            commitValue(parsed);
          }}
          min={min ? toIsoValue(lowerBound, granularity) : undefined}
          max={max ? toIsoValue(max, granularity) : undefined}
          disabled={disabled}
          readOnly={readOnly}
          placeholder={placeholder}
          name={name}
          form={form}
          required={required}
          id={id}
        />
      );
    }

    const chooseLabel = t[CHOOSE_LABELS[granularity]];

    // A preset is judged as its cell is, and picked as a click on it.
    const isPresetRuledOut = (d: Date | null) =>
      !!d &&
      isPickRuledOut(
        d,
        granularity,
        { min, max, shouldDisableDate, unselectableDates },
        firstDayOfWeek
      );
    const handlePreset = (d: Date | null) => {
      // Text typed and not committed gives way to the pick, which can be the
      // value the picker has already and so change nothing itself.
      setText(value ? formatValue(value, resolvedFormat, locale) : '');
      setPresetPicks(n => n + 1);
      if (d) {
        handleSelect(d);
        return;
      }
      commitValue(null);
      if (closeOnSelect) setOpen(false);
    };

    const calendar = (
      <PickerPresets
        presets={presets}
        isRuledOut={isPresetRuledOut}
        onPick={handlePreset}
        disabled={disabled || readOnly}
        label={t.presets}
        size={size}
      >
        <Calendar
          // A new granularity starts the calendar over on its own view.
          key={granularity}
          granularity={granularity}
          value={value}
          focusedDate={focusedDate}
          onSelect={handleSelect}
          onFocusedDateChange={setFocusedDate}
          min={min}
          max={max}
          shouldDisableDate={shouldDisableDate}
          unselectableDates={unselectableDates}
          firstDayOfWeek={firstDayOfWeek}
          locale={locale}
          dayNames={dayNames}
          monthNames={monthNames}
          nearbyMonthDays={nearbyMonthDays}
          weekNumbers={weekNumbers}
          color={color}
          size={size}
          // The popover panel takes `popoverId`, so the calendar inside it
          // takes one of its own. Inline there is no panel, and the calendar
          // keeps the id it released with.
          id={inline ? popoverId : `${popoverId}-cal`}
          autoFocusCell={open}
          outsidePicks={presetPicks}
          labels={labels}
          disabled={disabled}
          readOnly={readOnly}
        />
      </PickerPresets>
    );

    if (inline) {
      return (
        <div
          role={named ? 'group' : undefined}
          aria-labelledby={ariaLabelledBy}
          {...localeScope.rootAttrs}
          {...cleanRest}
          {...focusWithin}
          {...(named && {
            'aria-describedby': joinIds(
              cleanRest['aria-describedby'],
              messageId
            ),
          })}
          {...controlState}
          ref={containerRef}
          className={classNames(containerClass, bulmaHelperClasses, className)}
        >
          {calendar}
          {name && (
            <input
              type="hidden"
              name={name}
              form={form}
              value={toFormValue(value, granularity)}
              required={required}
            />
          )}
        </div>
      );
    }

    return (
      <div
        ref={containerRef}
        className={classNames(
          containerClass,
          otherClasses,
          textClasses,
          className
        )}
        {...localeScope.rootAttrs}
        {...cleanRest}
        {...focusWithin}
      >
        <input
          ref={combinedRef}
          type="text"
          role="combobox"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={popoverId}
          autoComplete={autoComplete || 'off'}
          aria-describedby={messageId}
          {...controlState}
          className={classNames(inputClass, textClasses, backgroundClasses)}
          value={text}
          placeholder={placeholder}
          disabled={disabled}
          readOnly={inputReadOnlyAttr}
          inputMode={takesFocusAsText ? 'none' : undefined}
          aria-readonly={takesFocusAsText || undefined}
          name={name}
          form={form}
          required={required}
          id={id}
          {...inputHandlers}
        />
        <PickerClear
          clearable={clearable}
          hasValue={!!value}
          disabled={disabled}
          readOnly={readOnly}
          label={t.clear}
          size={size}
          onClear={handleClear}
        />
        {popover && triggerIcon && (
          <button
            type="button"
            className={triggerClass}
            onClick={() => {
              if (canOpen) setOpen(!open);
            }}
            disabled={!canOpen}
            aria-label={chooseLabel}
            aria-haspopup="dialog"
            aria-controls={popoverId}
            aria-expanded={open}
            tabIndex={canOpen ? 0 : -1}
          >
            <Icon name={triggerIconName} size={size} />
          </button>
        )}
        {popover && (
          <PickerPopover
            localeScope={localeScope.panel}
            isOpen={open}
            onClose={handlePopoverClose}
            anchorRef={containerRef}
            position={position}
            appendToBody={appendToBody}
            ariaLabel={chooseLabel}
            id={popoverId}
            restoreFocusRef={inputRef}
            initialFocusSelector={CALENDAR_FOCUSED_CELL}
          >
            {calendar}
          </PickerPopover>
        )}
      </div>
    );
  }
);

DateInputBase.displayName = 'DateInputBase';

export default DateInputBase;
