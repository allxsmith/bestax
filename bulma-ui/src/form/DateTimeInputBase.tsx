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
  HourFormat,
  DayOfWeek,
  PickerLabels,
  mergeLabels,
} from './_pickerInternals/pickerTypes';
import {
  formatDateTime,
  formatTime,
  hourCycleFromFormat,
  parseDate,
  DateFormatOption,
  DEFAULT_DATETIME_FORMAT,
  defaultDateTimeFormat,
  fromIsoDateTime,
  toIsoDateTime,
} from './_pickerInternals/formatters';
import {
  isDayUnselectable,
  startOfDay,
  isWithin,
  setTimeOfDay,
  clampDate,
  floorMin,
  isSameDay,
} from './_pickerInternals/dateUtils';
import { Calendar, CALENDAR_FOCUSED_CELL } from './_pickerInternals/Calendar';
import {
  PickerPresets,
  type PickerPreset,
} from './_pickerInternals/PickerPresets';
import { TimeWheels } from './_pickerInternals/TimeWheels';
import { PickerClear } from './_pickerInternals/PickerClear';
import { useStartOver } from './_pickerInternals/useStartOver';
import { PickerPopover } from './_pickerInternals/PickerPopover';
import { useNativeMobilePicker } from './_pickerInternals/useNativeMobilePicker';
import { useFollowValue } from './_pickerInternals/useFollowValue';
import { useSegmentedEntry } from './_pickerInternals/useSegmentedEntry';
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
import { getActiveElementInTree } from '../helpers/shadowDom';
import { inertProps } from '../helpers/inertProps';

/**
 * Props for the raw DateTimeInput base. Use the higher-level `DateTimeInput`
 * for Field/Control composition. Combines the prop set of `DateInputBaseProps`
 * and `TimeInputBaseProps`. `aria-invalid` and `aria-errormessage`, which
 * report the input's state, go on the `<input>`, and inline, where there is
 * none, on the `<div>`. `autoComplete` goes on the `<input>` too, the text
 * field's `off` unless you give one, and inline nowhere.
 *
 * @helperProps Helper props go on the `.datetimeinput-container` `<div>`, with
 * `className` and the other attributes, except that the background helpers
 * go on the `<input>`, and the text helpers on both, since Bulma's `.input`
 * sets its own background and font, and the popover inside the `<div>`
 * takes the text ones. Inline they all go on the `<div>`, and on the native
 * mobile input, on the `<input>`.
 *
 * Among the other attributes, `aria-label`, `aria-labelledby` and
 * `aria-describedby` go on the `<div>` too, so they don't name or describe
 * the `<input>`, except the native one `mobileNative` renders. Name it with
 * `DateTimeInput`'s `label`; with a labeled `Field` that isn't `grouped` or
 * `hasAddons`, if you give it no `id`; or with an `id` and a
 * `<label htmlFor>` of your own. Describe it with `DateTimeInput`'s
 * `message`: `DateTimeInputBase` on its own has no way to describe it.
 * Inline there is no `<input>` to name.
 * @extraProp {React.FocusEventHandler<HTMLInputElement>} [onFocus] - Called once, as focus comes into the control from outside it, and not as it moves between its parts: the field, its button and the popover, or the inline picker. With `inline` there's no input, and the event's `currentTarget` is the picker's `<div>`.
 * @extraProp {React.FocusEventHandler<HTMLInputElement>} [onBlur] - Called once, as focus leaves the control as a whole, and not as it moves between its parts: the field, its button and the popover, or the inline picker. With `inline` there's no input, and the event's `currentTarget` is the picker's `<div>`.
 */
export interface DateTimeInputBaseProps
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
   * Controlled selected date-time. A typed change you turn down, by leaving
   * `value` as it was, stays on show while the user is in the field, and the
   * field shows `value` again once they leave it. That happens after `onBlur`
   * has run, so in a blur handler `event.target.value` is still the typed
   * text. Go by the `value` you hold there. The calendar turns to a `value`
   * you set later, or once the user has left the calendar if they're in it
   * then.
   */
  value?: Date | null | undefined;
  /**
   * Initial value for uncontrolled usage. A reset of the control's form puts
   * the value back to this, and calls `onChange` with it when that changes the
   * value. A `value` you hold is left as it is, and `onChange` isn't called.
   */
  defaultValue?: Date | null | undefined;
  /**
   * Fired when either the date or time portion changes. Picking a day keeps
   * the value's whole time of day, down to seconds and milliseconds the field
   * doesn't show, and an empty field's day is picked at midnight. Where that
   * is earlier than `min` on the day `min` falls on, the pick takes `min`'s
   * own time instead. One later than `max` isn't picked. Typing with a token
   * `format` commits on each key, so a year arrives digit by digit, and in an
   * empty field the parts not typed yet are the clock's now: a date typed
   * halfway and left is a whole value.
   */
  onChange?: ((d: Date | null) => void) | undefined;
  /** Fired when the popover opens. */
  onOpen?: () => void;
  /** Fired when the popover closes. */
  onClose?: () => void;
  /**
   * Lower bound for the combined date-time. The calendar allows the day it
   * falls on, from its time on. A `min` before year 1 is raised to midnight
   * on 1 January of year 1, where the range starts without one too: HTML's
   * datetime-local input holds no earlier year, so the calendar, the time
   * wheels and typing stop there.
   */
  min?: Date | undefined;
  /** Upper bound for the combined date-time. */
  max?: Date | undefined;
  /**
   * Disable the input. An `inline` panel disables its days, header buttons,
   * Time, Reset and ✓, but its hidden input still submits the value, where a
   * disabled input submits nothing.
   */
  disabled?: boolean | undefined;
  /**
   * Read-only input. An `inline` panel still moves through the dates by key
   * and by its header, but a click, Enter or Space picks nothing, and Time
   * and Reset are disabled, so the time can't change either.
   */
  readOnly?: boolean | undefined;
  /** Placeholder text. */
  placeholder?: string | undefined;
  /**
   * Token format string or `Intl.DateTimeFormat` options. Default `'YYYY-MM-DD HH:mm'`.
   * @defaultValue 'YYYY-MM-DD HH:mm'
   */
  format?: DateFormatOption;
  /**
   * Custom parser. Enter and leaving the field call it only if the user
   * changed the text, so focus passing through commits nothing and the value
   * keeps what the format leaves out, such as seconds.
   */
  parse?: (s: string) => Date | null;
  /**
   * BCP-47 locale tag for day/month names, the digits the calendar and the
   * time wheels write their numbers in, the words a 12-hour wheel shows for
   * AM and PM, and Intl formatting. Unset, it is the `locale` of a
   * `LocaleProvider` around the picker, and with neither, `Intl` uses the
   * runtime's own locale and the calendar and the wheels keep plain digits
   * and AM and PM. On a server render that locale is the server's, so an `inline`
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
   * Render the panel inline (no popover).
   * On a server-rendered page it marks today once the page hydrates, by
   * the browser's clock rather than the server's. With no `value` or
   * `defaultValue` it opens on the month the clock reads, and around the end
   * of a month the server's clock and the browser's can read different
   * months, so give it a date both render the same.
   * Reset in its footer goes back to the value it mounted with, or, when
   * controlled, to the latest `value` the parent set other than an echo of
   * `onChange`. The ✓ beside it has no popover to close.
   * Inline, the root is a `role="group"` when something names it: a labeled
   * `Field` around it that isn't `grouped` or `hasAddons` and has no
   * `labelProps.htmlFor`, or an `aria-label` or `aria-labelledby` you give
   * it. The `message` of a wrapper around it describes it then.
   */
  inline?: boolean;
  /** Use `<input type="datetime-local">` on coarse-pointer devices. */
  mobileNative?: boolean | 'auto';
  /** Allow segmented keyboard typing (type the date-time directly across all segments). `false` makes the field picker-only. */
  editable?: boolean;
  /** Whether the calendar + time popover exists. `false` makes the field input-only (segmented typing with no popover). Default `true`. */
  popover?: boolean | undefined;
  /**
   * Open the popover on focus. Default `true`. Focus that a closing popover
   * hands back to the input leaves it closed. Dismissing it commits nothing:
   * an empty field stays empty, and leaving afterwards commits only what was
   * typed since. With it off, the launcher or Alt+ArrowDown opens it.
   */
  openOnFocus?: boolean;
  /** Off by default — users typically tweak both halves before committing. */
  closeOnSelect?: boolean;
  /**
   * Ready-made dates and times to pick from a list of buttons, such as
   * "Tomorrow at 9". Each is picked with its own time of day, as given: it
   * goes through `onChange` and follows `closeOnSelect`. `null` clears the
   * field. One outside `min` and `max`, on a disabled day or at a time
   * `unselectableTimes` rules out is disabled. They sit in the popover, or
   * beside an `inline` picker, and above it on a narrow screen, so a native
   * input (`mobileNative`) has none. Give `value` a function for a time that
   * moves, so it's worked out on the click.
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
   * Bulma color modifier for the input, also carried by the calendar and the
   * time wheels, where it colors the selected date and the selection band.
   * Today's date and the calendar's keyboard focus ring take the color's
   * `-on-scheme` variant, which Bulma adjusts to contrast with the background,
   * so pale colors stay readable. A focused wheel's ring is
   * drawn inside the band in the color's `-invert`, like the selected value,
   * so it shows on the fill. Unset, they use their
   * `--bulma-dateinput-*` and `--bulma-timeinput-wheel-*` variables, which
   * follow `primary` by default. The footer's time pill and Done button do not
   * follow `color`. Forced colors (Windows' contrast themes) replaces the
   * calendar's fill and the wheels' band, so there the selected date is drawn
   * in the system's highlight colors and the band in its highlight color
   * instead, whatever the color, which needs bestax's CSS.
   */
  color?:
    'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger' | undefined;
  /** Size variant. */
  size?: 'small' | 'medium' | 'large' | undefined;
  /** Rounded input corners. */
  isRounded?: boolean;
  // date subset
  /** Disable specific dates. Blocked dates are also rejected during manual typing (the predicate receives the full candidate date-time — prefer day-based checks). */
  shouldDisableDate?: (d: Date) => boolean;
  /** Convenience array of disabled dates, matched by calendar day; also rejected by manual typing. */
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
  /** Show dimmed dates from adjacent months. */
  nearbyMonthDays?: boolean;
  /**
   * Add a column of week numbers before the days. A week that starts on
   * Monday is numbered as ISO 8601 numbers it, where week 1 is the one
   * holding 4 January, so the first days of January can fall in week 52 or
   * 53. With any other `firstDayOfWeek`, week 1 is the one holding
   * 1 January. The numbers aren't buttons.
   * @defaultValue false
   */
  weekNumbers?: boolean;
  // time subset
  /** Time format. */
  hourFormat?: HourFormat;
  /** Show seconds column. Note: iOS Safari's native datetime-local picker UI does not include a seconds wheel; pass `mobileNative={false}` if you need one on iOS. */
  enableSeconds?: boolean;
  /** Hour step. */
  incrementHours?: number;
  /** Step between minute-wheel values (`1` = every minute, iOS-style). */
  incrementMinutes?: number;
  /** Step between second-wheel values (only with `enableSeconds`). */
  incrementSeconds?: number;
  /**
   * Block specific times. Blocked times are also rejected during manual
   * typing. The wheels ask it about each time on the value's day, or with no
   * value on the day the calendar is on.
   */
  unselectableTimes?: (d: Date) => boolean;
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
  /** Play a short audible tick on each time-wheel crossing. Default `false`. */
  audioTick?: boolean;
  /** Auto-route tactile feedback per wheel tick (vibrate on Android, audio thunk on iOS). Default `false`. */
  haptics?: boolean;
  /**
   * Optional translatable string overrides. In a 12-hour picker, `ampm`
   * names the AM/PM column, `'AM/PM'` by default.
   */
  labels?: PickerLabels;
}

/**
 * Raw DateTimeInput — combined input + calendar + time spinner without
 * Field/Control wrapping. Use `DateTimeInput` for the convenience wrapper.
 *
 * @function
 * @param {DateTimeInputBaseProps} props
 * @returns {JSX.Element}
 */
export const DateTimeInputBase = forwardRef<
  HTMLInputElement,
  DateTimeInputBaseProps
>((props, ref) => {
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
    format,
    parse,
    locale: localeProp,
    inline = false,
    mobileNative = 'auto',
    editable = true,
    popover = true,
    openOnFocus = true,
    closeOnSelect = false,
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
    hourFormat = '24',
    enableSeconds = false,
    incrementHours = 1,
    // Step between visible wheel values; 1 gives the iOS-style every-minute wheel.
    incrementMinutes = 1,
    incrementSeconds = 1,
    unselectableTimes,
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
    audioTick = false,
    haptics = false,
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

  // Platform-appropriate feedback routing for the time wheel: on iOS (no
  // navigator.vibrate) the audio thunk fills in; on Android the real haptic
  // fires and no audio is layered on. `audioTick` always wins.
  const hasVibrate =
    typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
  const effectiveAudioTick = audioTick || (haptics && !hasVibrate);

  const isControlled = controlledValue !== undefined;
  const [value, setOwnValue] = useControlled<Date | null>(
    controlledValue,
    defaultValue ?? null
  );

  // Nothing before year 1 is in range, as in HTML's date inputs.
  const lowerBound = useMemo(() => floorMin(min), [min]);

  const initialFocused = useMemo(
    () => clampDate(value ?? new Date(), lowerBound, max),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );
  const [focusedDate, setFocusedDate] = useState<Date>(initialFocused);
  // Re-clamp focusedDate when min/max change so the focused cell stays valid.
  useEffect(() => {
    setFocusedDate(prev => clampDate(prev, lowerBound, max));
  }, [lowerBound, max]);

  const defaultFormat: DateFormatOption =
    format ?? defaultDateTimeFormat(hourFormat, enableSeconds);

  // The displayed format is the source of truth for the hour cycle: an explicit
  // 12-hour `format` must drive a 12-hour wheel + pill even when `hourFormat`
  // was left at its default. Fall back to the raw prop only when the cycle
  // can't be read from the format (an Intl-options object, or no hour token).
  const effectiveHourFormat = hourCycleFromFormat(defaultFormat) ?? hourFormat;

  const [open, setOpenState] = useState(false);
  // The time wheels are collapsed by default (iOS-style); the user reveals
  // them by clicking the time value in the footer.
  const [timeOpen, setTimeOpen] = useState(false);
  const [presetPicks, setPresetPicks] = useState(0);
  const [text, setText] = useState<string>(
    value ? formatDateTime(value, defaultFormat, locale) : ''
  );

  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  // What Reset goes back to. The popover takes it as it opens, so Reset
  // reverts the edits made since, to empty if it opened empty. An inline
  // panel has nothing to open, so it starts from the value it mounted with.
  const valueAtOpenRef = useRef<Date | null>(value);
  // The last value this picker committed, as a time or null for empty, so
  // a controlled parent echoing it back isn't taken for setting a new one.
  const committedTimeRef = useRef<number | null | undefined>(undefined);
  const reactId = useId();
  const popoverId = id ? `${id}-popover` : `picker-${reactId}`;
  const timeWheelsId = `${popoverId}-time`;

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

  const { shouldUseNative, isSmallViewport } = useNativeMobilePicker({
    force: mobileNative === 'auto' ? undefined : mobileNative,
  });
  const useNative = !inline && shouldUseNative;
  const wheelItemHeight = isSmallViewport ? 40 : 32;

  // Time-only format for the footer's "Time  5:07 PM" display.
  const timeDisplayFormat =
    effectiveHourFormat === '12'
      ? enableSeconds
        ? 'h:mm:ss A'
        : 'h:mm A'
      : enableSeconds
        ? 'HH:mm:ss'
        : 'HH:mm';

  const inputClass = usePrefixedClassNames('input', {
    [`is-${color}`]: !!color,
    [`is-${size}`]: !!size,
    'is-rounded': isRounded,
  });
  const containerClass = usePrefixedClassNames('datetimeinput-container');
  const triggerClass = usePrefixedClassNames('datetimeinput-trigger');
  const panelClass = usePrefixedClassNames('datetimeinput');
  const calendarWrapClass = usePrefixedClassNames(
    'datetimeinput-calendar-wrap'
  );
  const timeOverlayClass = usePrefixedClassNames('datetimeinput-time-overlay');
  const timeCardClass = usePrefixedClassNames('datetimeinput-time-card');
  const footerClass = usePrefixedClassNames('datetimeinput-footer');
  const footerTimeClass = usePrefixedClassNames('datetimeinput-footer-time');
  const footerActionsClass = usePrefixedClassNames(
    'datetimeinput-footer-actions'
  );
  const footerResetClass = usePrefixedClassNames('datetimeinput-footer-reset');
  const footerDoneClass = usePrefixedClassNames('datetimeinput-footer-done');
  const footerTimePillClass = usePrefixedClassNames(
    'datetimeinput-footer-time-pill'
  );

  // What the latest request asked for, so a second request in the same event
  // sees it before React renders. The callbacks fire here rather than in a
  // state updater, which StrictMode calls twice, and after the state is set,
  // so a request a callback makes is the one that lands last.
  const requestedOpenRef = useRef(false);
  const setOpen = useCallback(
    (next: boolean) => {
      if (requestedOpenRef.current === next) return;
      requestedOpenRef.current = next;
      setOpenState(next);
      if (next) {
        valueAtOpenRef.current = value;
        onOpen?.();
      } else {
        onClose?.();
      }
    },
    [onOpen, onClose, value]
  );

  useEffect(() => {
    setText(value ? formatDateTime(value, defaultFormat, locale) : '');
  }, [value, defaultFormat, locale]);

  // A controlled inline panel takes each value its parent sets as the one
  // Reset goes back to, so Reset never brings back a value the app has moved
  // past. Its own commits, echoed back, leave that value where it was. A
  // commit matches once: the next change of `value` uses it up, echo or not,
  // so the parent setting that same time later still counts as its own.
  const valueTime = value ? value.getTime() : null;
  useEffect(() => {
    if (!inline || !isControlled) return;
    const echo = valueTime === committedTimeRef.current;
    committedTimeRef.current = undefined;
    if (echo) return;
    valueAtOpenRef.current = valueTime === null ? null : new Date(valueTime);
  }, [inline, isControlled, valueTime]);

  // Collapse the time wheels whenever the popover closes.
  useEffect(() => {
    if (!open) setTimeOpen(false);
  }, [open]);

  // The footer's Time button opens the wheels, and the hours wheel takes
  // focus so the keys turn it straight away. The calendar they cover is
  // inert meanwhile, so no tab stop, pointer or screen reader reaches a day
  // behind them. Closing the wheels hands focus back to the button: focus
  // in them would fall to the page as they unmount, and a pointer press
  // outside them has already dropped it on the panel or the page. Focus the
  // keys moved on to the footer, such as Reset, stays there.
  const panelRef = useRef<HTMLDivElement>(null);
  const presetsRef = useRef<HTMLDivElement>(null);
  const timeButtonRef = useRef<HTMLButtonElement>(null);
  const timeOverlayRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!timeOpen) return;
    timeOverlayRef.current
      ?.querySelector<HTMLElement>('[role="spinbutton"]')
      ?.focus();
  }, [timeOpen]);
  const closeTime = useCallback(() => {
    const panel = presetsRef.current ?? panelRef.current;
    const active = getActiveElementInTree(panel);
    const movedOn =
      !!panel?.contains(active) && !timeOverlayRef.current?.contains(active);
    if (!movedOn) timeButtonRef.current?.focus();
    setTimeOpen(false);
  }, []);

  // The calendar turns to a value the user didn't pick or type, as a preset
  // turns it.
  const { noteOwn, noteReset } = useFollowValue({
    dates: [value],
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
      noteOwn([next]);
      committedTimeRef.current = next ? next.getTime() : null;
      setOwnValue(next);
      // Keep the calendar's focused cell tracking typed / parsed values.
      if (next) setFocusedDate(next);
      onChange?.(next);
    },
    [setOwnValue, onChange, noteOwn]
  );

  // A reset of the form puts the value back to `defaultValue` and drops text
  // that was typed and not committed. A held value stays as its owner has it.
  useFormReset(
    containerRef,
    () => {
      setText(value ? formatDateTime(value, defaultFormat, locale) : '');
      dropTyped();
      if (controlledValue !== undefined) return;
      const back = defaultValue ?? null;
      if (!Object.is(back?.getTime(), value?.getTime())) {
        commitValue(back);
        noteReset([back]);
      }
    },
    { otherRef: inputRef, form }
  );

  // A picked day takes the value's whole time of day, seconds and all, or
  // midnight in an empty field, moved up to `min` where that comes before it
  // on the day `min` falls on, which the calendar leaves enabled. The day
  // handed over by the keyboard is the calendar's focused date, which can
  // carry the time of the clock it started from, so none of its time is kept.
  const handleDateSelect = useCallback(
    (d: Date) => {
      const merged = clampDate(
        setTimeOfDay(d, {
          hours: value?.getHours() ?? 0,
          minutes: value?.getMinutes() ?? 0,
          seconds: value?.getSeconds() ?? 0,
          milliseconds: value?.getMilliseconds() ?? 0,
        }),
        lowerBound
      );
      if (!isWithin(merged, lowerBound, max)) return;
      commitValue(merged);
      setFocusedDate(d);
    },
    [value, lowerBound, max, commitValue]
  );

  // The day a turn of the wheels lands on: the value's, or with no value the
  // focused one, at the whole minute or second the wheels show.
  const wheelDay = useMemo(
    () => value ?? setTimeOfDay(focusedDate, { seconds: 0, milliseconds: 0 }),
    [value, focusedDate]
  );
  const handleTimeChange = useCallback(
    (parts: { hours: number; minutes: number; seconds?: number }) => {
      const next = setTimeOfDay(wheelDay, parts);
      // The wheels skip a blocked time themselves. This holds for a turn they
      // let through all the same.
      if (!isWithin(next, lowerBound, max) || unselectableTimes?.(next)) {
        return;
      }
      commitValue(next);
    },
    [wheelDay, lowerBound, max, unselectableTimes, commitValue]
  );

  const tryParse = useCallback(
    (s: string): Date | null => {
      const trimmed = s.trim();
      if (!trimmed) return null;
      if (parse) return parse(trimmed);
      const fmt = typeof defaultFormat === 'string' ? defaultFormat : undefined;
      return parseDate(trimmed, fmt ?? DEFAULT_DATETIME_FORMAT, locale);
    },
    [parse, defaultFormat, locale]
  );

  // The Date the user edits when starting without a current value: now, at
  // the whole minute, or the whole second with `enableSeconds`.
  const makeBaseDate = useCallback(
    (): Date =>
      setTimeOfDay(new Date(), {
        seconds: enableSeconds ? undefined : 0,
        milliseconds: 0,
      }),
    [enableSeconds]
  );

  const canOpen = !!popover && !disabled && !readOnly;
  // A browser leaves a read-only input out of constraint validation, so a
  // required non-editable field drops native readOnly while staying
  // non-typeable with aria-readonly and inputMode="none" (#3349). Only when
  // the picker can open, so popover={false} never blocks a form for good.
  const takesFocusAsText = !editable && !!required && canOpen;
  const inputReadOnlyAttr = !takesFocusAsText && (!!readOnly || !editable);

  // Blocking predicate for manual entry, combining the calendar's
  // disabled-day logic with the wheels' unselectable-times predicate. The
  // candidate passed in carries the full date-time, so date predicates
  // should use day-based checks.
  const isBlocked = useMemo(() => {
    if (!shouldDisableDate && !unselectableDates?.length && !unselectableTimes)
      return undefined;
    return (d: Date) =>
      !!shouldDisableDate?.(d) ||
      !!unselectableDates?.some(u => isSameDay(u, d)) ||
      !!unselectableTimes?.(d);
  }, [shouldDisableDate, unselectableDates, unselectableTimes]);

  const { inputHandlers, leave, dropTyped, clearWith } = useSegmentedEntry({
    format: defaultFormat,
    value,
    commitValue,
    formatFn: formatDateTime,
    tryParse,
    text,
    setText,
    makeBaseDate,
    locale,
    min: lowerBound,
    max,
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

  // The wheels put a time on the focused day, so an emptied picker goes back
  // to today's, as an empty one starts.
  useStartOver({
    clearable: clearable && !inline,
    isEmpty: !value,
    open,
    startOver: () => setFocusedDate(clampDate(new Date(), lowerBound, max)),
  });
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

  if (useNative) {
    const nativeStep = enableSeconds ? incrementSeconds : incrementMinutes * 60;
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
        type="datetime-local"
        step={nativeStep}
        className={classNames(inputClass, bulmaHelperClasses, className)}
        value={value ? toIsoDateTime(value, enableSeconds) : ''}
        onChange={e => {
          const parsed = e.target.value
            ? fromIsoDateTime(e.target.value)
            : null;
          commitValue(parsed);
        }}
        min={min ? toIsoDateTime(lowerBound, enableSeconds) : undefined}
        max={max ? toIsoDateTime(max, enableSeconds) : undefined}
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

  const spinnerValue = {
    hours: value?.getHours() ?? 0,
    minutes: value?.getMinutes() ?? 0,
    seconds: enableSeconds ? (value?.getSeconds() ?? 0) : undefined,
  };

  // First Escape collapses the floating time wheels; the popover's own Escape
  // handler (which closes the whole panel) only sees the second.
  const handlePanelKeyDown = (e: React.KeyboardEvent) => {
    if (timeOpen && e.key === 'Escape') {
      e.stopPropagation();
      closeTime();
    }
  };

  // A preset carries its own time of day, so it's judged to the moment, and
  // its day as the calendar judges the cell, at midnight.
  const isPresetRuledOut = (d: Date | null) =>
    !!d &&
    (Number.isNaN(d.getTime()) ||
      !isWithin(d, lowerBound, max) ||
      !!unselectableTimes?.(d) ||
      isDayUnselectable(startOfDay(d), {
        shouldDisableDate,
        unselectableDates,
      }));
  const handlePreset = (d: Date | null) => {
    // Text typed and not committed gives way to the pick, which can be the
    // value the picker has already and so change nothing itself.
    setText(value ? formatDateTime(value, defaultFormat, locale) : '');
    setPresetPicks(n => n + 1);
    commitValue(d);
    if (closeOnSelect) setOpen(false);
  };

  const panel = (
    <PickerPresets
      presets={presets}
      isRuledOut={isPresetRuledOut}
      onPick={handlePreset}
      disabled={disabled || readOnly}
      label={t.presets}
      size={size}
      wrapperRef={presetsRef}
      onKeyDown={handlePanelKeyDown}
    >
      <div ref={panelRef} className={panelClass} onKeyDown={handlePanelKeyDown}>
        <div className={calendarWrapClass}>
          <div {...inertProps(timeOpen)}>
            <Calendar
              value={value}
              focusedDate={focusedDate}
              onSelect={handleDateSelect}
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
              id={`${popoverId}-cal`}
              autoFocusCell={open}
              outsidePicks={presetPicks}
              labels={labels}
              disabled={disabled}
              readOnly={readOnly}
            />
          </div>
          {timeOpen && (
            <div
              ref={timeOverlayRef}
              className={timeOverlayClass}
              onClick={e => {
                // Tap outside the wheel card (on the covered calendar area)
                // collapses the wheels without selecting a date, matching the
                // native behavior.
                if (e.target === e.currentTarget) closeTime();
              }}
            >
              <div className={timeCardClass}>
                <TimeWheels
                  value={spinnerValue}
                  onChange={handleTimeChange}
                  hourFormat={effectiveHourFormat}
                  enableSeconds={enableSeconds}
                  incrementHours={incrementHours}
                  incrementMinutes={incrementMinutes}
                  incrementSeconds={incrementSeconds}
                  unselectableTimes={unselectableTimes}
                  day={wheelDay}
                  color={color}
                  size={size}
                  disabled={disabled || readOnly}
                  id={timeWheelsId}
                  labels={labels}
                  locale={locale}
                  itemHeight={wheelItemHeight}
                  audioTick={effectiveAudioTick}
                  // Enter on a wheel commits the time, which the wheels already
                  // did live, and closes: the popover, or inline, where there
                  // is no popover, the wheels, as Escape does.
                  onCommit={() => (inline ? closeTime() : setOpen(false))}
                />
              </div>
            </div>
          )}
        </div>
        <div className={footerClass}>
          <button
            ref={timeButtonRef}
            type="button"
            className={footerTimeClass}
            onClick={() => (timeOpen ? closeTime() : setTimeOpen(true))}
            aria-expanded={timeOpen}
            // The wheels exist only while open, so only then is there an
            // element for the button to name.
            aria-controls={timeOpen ? timeWheelsId : undefined}
            disabled={disabled || readOnly}
          >
            <span>{t.time}</span>
            <span className={footerTimePillClass}>
              {value ? formatTime(value, timeDisplayFormat, locale) : '—'}
            </span>
          </button>
          <div className={footerActionsClass}>
            <button
              type="button"
              className={footerResetClass}
              onClick={() => commitValue(valueAtOpenRef.current)}
              disabled={disabled || readOnly}
            >
              {t.reset}
            </button>
            <button
              type="button"
              className={footerDoneClass}
              aria-label={t.done}
              onClick={() => setOpen(false)}
              disabled={disabled}
            >
              <svg
                width="22"
                height="22"
                viewBox="0 0 22 22"
                aria-hidden="true"
              >
                <path
                  d="M5 11l4 4 8-8"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>
        </div>
      </div>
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
          'aria-describedby': joinIds(cleanRest['aria-describedby'], messageId),
        })}
        {...controlState}
        ref={containerRef}
        className={classNames(containerClass, bulmaHelperClasses, className)}
      >
        {panel}
        {name && (
          <input
            type="hidden"
            name={name}
            form={form}
            value={value ? toIsoDateTime(value, enableSeconds) : ''}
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
          aria-label={t.chooseDateTime}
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
          onClose={() => setOpen(false)}
          anchorRef={containerRef}
          position={position}
          appendToBody={appendToBody}
          ariaLabel={t.chooseDateTime}
          id={popoverId}
          restoreFocusRef={inputRef}
          initialFocusSelector={CALENDAR_FOCUSED_CELL}
        >
          {panel}
        </PickerPopover>
      )}
    </div>
  );
});

DateTimeInputBase.displayName = 'DateTimeInputBase';

export default DateTimeInputBase;
