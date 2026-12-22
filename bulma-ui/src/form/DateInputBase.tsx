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
  formatDate,
  parseDate,
  DateFormatOption,
  DEFAULT_DATE_FORMAT,
  DEFAULT_MONTH_FORMAT,
  DEFAULT_YEAR_FORMAT,
  fromIsoValue,
  toIsoValue,
} from './_pickerInternals/formatters';
import {
  isWithin,
  clampDate,
  floorMin,
  isSameDay,
  isPeriodUnselectable,
  startOfDay,
  startOfPeriod,
  endOfPeriod,
} from './_pickerInternals/dateUtils';
import { Calendar, CALENDAR_FOCUSED_CELL } from './_pickerInternals/Calendar';
import { PickerPopover } from './_pickerInternals/PickerPopover';
import { useNativeMobilePicker } from './_pickerInternals/useNativeMobilePicker';
import { useSegmentedEntry } from './_pickerInternals/useSegmentedEntry';
import { supportsInputType } from './_pickerInternals/nativeInputSupport';
import type { SegmentKind } from './_pickerInternals/segmentMap';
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
import { useIsHydrated } from '../helpers/useIsHydrated';
import { Icon } from '../elements/Icon';

const DEFAULT_FORMATS: Record<DateGranularity, string> = {
  day: DEFAULT_DATE_FORMAT,
  month: DEFAULT_MONTH_FORMAT,
  year: DEFAULT_YEAR_FORMAT,
};

// Segments finer than the granularity render but are never edited.
const SKIPPED_SEGMENTS: Record<
  DateGranularity,
  readonly SegmentKind[] | undefined
> = {
  day: undefined,
  month: ['day'],
  year: ['month', 'day'],
};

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
 * @extraProp {React.FocusEventHandler<HTMLInputElement>} [onFocus] - Called once, as focus comes into the control from outside it, and not as it moves between its parts: the field, its button and the popover, or the inline calendar.
 * @extraProp {React.FocusEventHandler<HTMLInputElement>} [onBlur] - Called once, as focus leaves the control as a whole, and not as it moves between its parts: the field, its button and the popover, or the inline calendar.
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
  /** Controlled selected date. */
  value?: Date | null | undefined;
  /** Initial date for uncontrolled usage. */
  defaultValue?: Date | null | undefined;
  /**
   * Fired when the value changes. A day picked in the calendar, by click or
   * by key, arrives at local midnight.
   */
  onChange?: ((d: Date | null) => void) | undefined;
  /** Fired when the popover opens. */
  onOpen?: () => void;
  /** Fired when the popover closes. */
  onClose?: () => void;
  /**
   * Earliest selectable date. A `min` before year 1 is raised to 1 January of
   * year 1, where the range starts without one too: HTML's date and month
   * inputs hold no earlier year, so the calendar and typing stop there.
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
   * day grid, `'month'` a grid of the focused year's months whose header
   * steps a year at a time, and `'year'` the year list. A month or year value
   * is the first day of that period at local midnight, so `onChange` gets
   * `new Date(2026, 5, 1)` for June 2026. A `value` elsewhere in the period
   * shows as that period and stays as given until the user picks a period or
   * types a different one. `min`, `max`,
   * `shouldDisableDate` and `unselectableDates` judge whole periods: a month
   * or year can be picked while any day in it can, so a `min` of 15 June
   * still allows June, and June commits as 1 June, earlier than that `min`.
   * The default `format` follows the granularity (`'YYYY-MM'`, `'YYYY'`); a
   * custom `format` with finer tokens still renders them, but typing skips
   * them. `firstDayOfWeek`, `dayNames` and `nearbyMonthDays` only affect the
   * day grid, and an `inline` calendar's hidden form value is `YYYY-MM` or
   * `YYYY`. The `labels` keys `chooseMonth` / `chooseYear` name the launcher
   * and popover, and `prevYear` / `nextYear` the month grid's header buttons.
   * @defaultValue 'day'
   */
  granularity?: DateGranularity;
  /**
   * Token format string or `Intl.DateTimeFormat` options. Defaults to
   * `'YYYY-MM-DD'`, or to `'YYYY-MM'` / `'YYYY'` when `granularity` is
   * `'month'` / `'year'`.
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
   * `true` there shows a plain text box. HTML has no year input, so `'year'`
   * granularity always renders the calendar.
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
  /** Decorative left icon glyph for the wrapping `Control` (shown by default). Set `''` to hide. */
  iconLeftName?: string;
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

    const [value, setOwnValue] = useControlled<Date | null>(
      controlledValue,
      defaultValue ?? null
    );

    // Nothing before year 1 is in range, as in HTML's date inputs.
    const lowerBound = useMemo(() => floorMin(min), [min]);

    const initialFocused = useMemo(
      () => clampDate(value ?? new Date(), lowerBound, max),
      // intentionally only on mount: keep focusedDate stable until value/open change
      // eslint-disable-next-line react-hooks/exhaustive-deps
      []
    );
    const [focusedDate, setFocusedDate] = useState<Date>(initialFocused);
    // Re-clamp focusedDate if min/max change after mount so the focused cell
    // never disappears outside the displayable range.
    useEffect(() => {
      setFocusedDate(prev => clampDate(prev, lowerBound, max));
    }, [lowerBound, max]);
    const [open, setOpenState] = useState(false);
    const [text, setText] = useState<string>(
      value ? formatDate(value, resolvedFormat, locale) : ''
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
    // The day picker goes native as it always has. A month picker does only
    // where the browser implements the month input, asked after hydration so
    // the server and the first client render agree. HTML has no year input,
    // so a year picker always renders the calendar.
    const hydrated = useIsHydrated();
    const hasNativeInput =
      isDayGranularity ||
      (granularity === 'month' && hydrated && supportsInputType('month'));
    const useNative = !inline && shouldUseNative && hasNativeInput;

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
      setText(value ? formatDate(value, resolvedFormat, locale) : '');
    }, [value, resolvedFormat, locale]);

    const commitValue = useCallback(
      (next: Date | null) => {
        // A month or year value is its period's first day, however the
        // calendar, typing or parsing arrived at it.
        const committed =
          next && !isDayGranularity ? startOfPeriod(next, granularity) : next;
        setOwnValue(committed);
        // Keep the calendar's focused cell tracking typed / parsed values.
        if (committed) setFocusedDate(committed);
        onChange?.(committed);
      },
      [setOwnValue, onChange, isDayGranularity, granularity]
    );

    // At month or year granularity the bounds widen to the periods holding
    // them, so the month or year containing `min` stays reachable.
    const periodMin = useMemo(
      () =>
        isDayGranularity ? lowerBound : startOfPeriod(lowerBound, granularity),
      [lowerBound, isDayGranularity, granularity]
    );
    const periodMax = useMemo(
      () => (max && !isDayGranularity ? endOfPeriod(max, granularity) : max),
      [max, isDayGranularity, granularity]
    );

    // A pick is the day at midnight, as a click on its cell gives. Enter hands
    // over the focused date, which can carry a time of day from the clock, a
    // value or a bound, so its time is dropped here.
    const handleSelect = useCallback(
      (picked: Date) => {
        const d = startOfDay(picked);
        if (!isWithin(d, periodMin, periodMax)) return;
        commitValue(d);
        setFocusedDate(d);
        if (closeOnSelect) setOpen(false);
      },
      [periodMin, periodMax, commitValue, closeOnSelect, setOpen]
    );

    const tryParse = useCallback(
      (s: string): Date | null => {
        const trimmed = s.trim();
        if (!trimmed) return null;
        const fmt = typeof format === 'string' ? format : undefined;
        return parse
          ? parse(trimmed)
          : parseDate(trimmed, fmt ?? DEFAULT_FORMATS[granularity], locale);
      },
      [parse, format, locale, granularity]
    );

    // The Date the user edits when starting without a current value (today at
    // midnight, or the start of this month or year; the hook clamps to
    // min/max on commit).
    const makeBaseDate = useCallback((): Date => {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      return isDayGranularity ? d : startOfPeriod(d, granularity);
    }, [isDayGranularity, granularity]);

    const inputReadOnlyAttr = !!readOnly || !editable;
    const canOpen = !!popover && !disabled && !readOnly;

    // Blocking predicate for manual entry, matching the calendar's
    // disabled-cell logic (shouldDisableDate + unselectableDates by day, or
    // every day of the month or year blocked at those granularities).
    const isBlocked = useMemo(() => {
      if (!isDayGranularity) {
        const constraints = { min, max, shouldDisableDate, unselectableDates };
        return (d: Date) => isPeriodUnselectable(d, granularity, constraints);
      }
      if (!shouldDisableDate && !unselectableDates?.length) return undefined;
      return (d: Date) =>
        !!shouldDisableDate?.(d) ||
        !!unselectableDates?.some(u => isSameDay(u, d));
    }, [
      isDayGranularity,
      granularity,
      min,
      max,
      shouldDisableDate,
      unselectableDates,
    ]);

    // Typing, and the re-parse on blur or Enter, that lands in the period the
    // value already holds commits nothing, so a `value` elsewhere in its month
    // or year changes only when the user picks or types a different period.
    const commitTyped = useCallback(
      (next: Date | null) => {
        if (
          next &&
          value &&
          !isDayGranularity &&
          startOfPeriod(next, granularity).getTime() ===
            startOfPeriod(value, granularity).getTime()
        ) {
          setText(formatDate(value, resolvedFormat, locale));
          return;
        }
        commitValue(next);
      },
      [
        value,
        isDayGranularity,
        granularity,
        resolvedFormat,
        locale,
        commitValue,
      ]
    );

    const { inputHandlers } = useSegmentedEntry({
      format: resolvedFormat,
      skipKinds: SKIPPED_SEGMENTS[granularity],
      value,
      commitValue: commitTyped,
      formatFn: formatDate,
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

    const combinedRef = useMergedRef(inputRef, ref);

    // The wrapper's message describes the input (#1963). The native input
    // lists it after the caller's ids; the text input takes it alone, since
    // the caller's attributes go on the container.
    const messageId = useFieldMessageId();

    // Native mobile path renders <input type="date"> (type="month" for a
    // month picker).
    // The field, its button and the popover are one control, wherever the
    // popover renders: the caller hears focus enter and leave the whole.
    const focusWithin = useFocusWithin<HTMLElement>(onFocus, onBlur, {
      portaledId: popoverId,
      // The text field, which inline has none of.
      field: inputRef,
    });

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
          type={isDayGranularity ? 'date' : 'month'}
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

    const chooseLabel =
      granularity === 'month'
        ? t.chooseMonth
        : granularity === 'year'
          ? t.chooseYear
          : t.chooseDate;

    const calendar = (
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
        color={color}
        size={size}
        // The popover panel takes `popoverId`, so the calendar inside it
        // takes one of its own. Inline there is no panel, and the calendar
        // keeps the id it released with.
        id={inline ? popoverId : `${popoverId}-cal`}
        autoFocusCell={open}
        labels={labels}
        disabled={disabled}
        readOnly={readOnly}
      />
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
              value={value ? toIsoValue(value, granularity) : ''}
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
          name={name}
          form={form}
          required={required}
          id={id}
          {...inputHandlers}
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
