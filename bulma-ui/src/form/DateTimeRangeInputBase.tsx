import React, {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react';
import { classNames, usePrefixedClassNames } from '../helpers/classNames';
import { useMergedRef } from '../helpers/mergeRefs';
import { useControlled } from '../helpers/useControlled';
import { useFormReset } from '../helpers/useFormReset';
import { useFieldHelperClasses } from '../helpers/useFieldHelperClasses';
import { getActiveElementInTree } from '../helpers/shadowDom';
import { inertProps } from '../helpers/inertProps';
import {
  DateTimeRangeValue,
  HourFormat,
  PickerLabels,
  mergeLabels,
} from './_pickerInternals/pickerTypes';
import {
  DEFAULT_DATETIME_FORMAT,
  DateFormatOption,
  defaultDateTimeFormat,
  defaultTimeFormat,
  formatDateTime,
  formatTime,
  fromIsoDateTime,
  hourCycleFromFormat,
  parseDate,
  toIsoDateTime,
} from './_pickerInternals/formatters';
import {
  canCloseRange,
  clampDate,
  floorMin,
  isSameDay,
  isWithin,
  pickFrom,
  momentCount,
  setTimeOfDay,
  startOfDay,
} from './_pickerInternals/dateUtils';
import { Calendar, CALENDAR_FOCUSED_CELL } from './_pickerInternals/Calendar';
import { TimeWheels, TimeWheelsValue } from './_pickerInternals/TimeWheels';
import { PickerClear } from './_pickerInternals/PickerClear';
import { useStartOver } from './_pickerInternals/useStartOver';
import { PickerPopover } from './_pickerInternals/PickerPopover';
import { useHeldEnd } from './_pickerInternals/useHeldEnd';
import { useFollowValue } from './_pickerInternals/useFollowValue';
import { useNativeMobilePicker } from './_pickerInternals/useNativeMobilePicker';
import { useRangeCalendarPage } from './_pickerInternals/useRangeCalendarPage';
import { useRangeField } from './_pickerInternals/useRangeField';
import { useSegmentedEntry } from './_pickerInternals/useSegmentedEntry';
import {
  hasOwnDayNames,
  usePickerFirstDayOfWeek,
  usePickerLocale,
  usePickerLocaleScope,
} from './_pickerInternals/useLocaleDefaults';
import { useControlLoading } from './controlLoading';
import { useAutoLabelledBy } from './useAutoLabelId';
import { splitControlState } from './useFieldMessage';
import { useFieldsetDisabled } from './FormContext';
import { Icon } from '../elements/Icon';
import type { DateRangeInputBaseProps } from './DateRangeInputBase';

export type { DateTimeRangeValue };

const EMPTY_RANGE: DateTimeRangeValue = [null, null];

/** Which end's time wheels are open over the calendar. */
type RangeEnd = 'start' | 'end';

/** A `Date`'s whole time of day, or midnight for none. */
const timeOf = (d: Date | null) => ({
  hours: d?.getHours() ?? 0,
  minutes: d?.getMinutes() ?? 0,
  seconds: d?.getSeconds() ?? 0,
  milliseconds: d?.getMilliseconds() ?? 0,
});

/**
 * Props for the raw DateTimeRangeInput base. Use the higher-level
 * `DateTimeRangeInput` for Field/Control composition;
 * `DateTimeRangeInputBase` is the two inputs and the popover only. It takes
 * `DateRangeInputBase`'s props for the field and the calendar, and
 * `DateTimeInputBase`'s for the time. `aria-invalid` and `aria-errormessage`,
 * which report the inputs' state, go on both `<input>`s, so they mark the
 * range as a whole, and inline, where there are none, on the root.
 *
 * @helperProps Helper props go on the root `.datetimerangeinput` `<div>`,
 * with `className` and the other attributes, except that the background
 * helpers go on the `.input` `<div>` that draws the field around the two
 * `<input>`s, since Bulma's `.input` sets its own background. The text
 * helpers go on the root and on both `<input>`s too, which take no alignment
 * or case from around them. Inline they all go on the root.
 * @extraProp {React.FocusEventHandler<HTMLDivElement>} [onFocus] - Called once, as focus comes into the control from outside it, and not as it moves between its parts: both inputs, the button and the popover, or the inline picker.
 * @extraProp {React.FocusEventHandler<HTMLDivElement>} [onBlur] - Called once, as focus leaves the control as a whole, and not as it moves between its parts: both inputs, the button and the popover, or the inline picker.
 */
export interface DateTimeRangeInputBaseProps extends Omit<
  DateRangeInputBaseProps,
  | 'value'
  | 'defaultValue'
  | 'onChange'
  | 'min'
  | 'max'
  | 'format'
  | 'mobileNative'
  | 'closeOnSelect'
  | 'inline'
  | 'labels'
  | 'name'
  // Each end is a day and a time, so there is no coarser period to pick.
  | 'granularity'
  // `DateRangeInput`'s ready-made ranges are days, which carry no times.
  | 'presets'
> {
  /**
   * Controlled range, start first, each end a date and time. Either end may
   * be `null`, and `[null, null]` is empty. A typed change you turn down, by
   * leaving `value` as it was, stays on show while the user is in that input,
   * and the input shows its end of `value` again once they leave it. Moving
   * to the other input counts as leaving it, though that isn't a blur of the
   * range. When focus leaves the range from an input, the text is put right
   * after `onBlur` has run, so the input still holds the typed text in a blur
   * handler. Go by the `value` you hold there. The calendar turns to an end
   * of the range you set later, or once the user has left the calendar if
   * they're in it then.
   */
  value?: DateTimeRangeValue | undefined;
  /**
   * Initial range for uncontrolled usage. A reset of the control's form puts
   * the value back to this, and calls `onChange` with it when that changes the
   * value. A `value` you hold is left as it is, and `onChange` isn't called.
   */
  defaultValue?: DateTimeRangeValue | undefined;
  /**
   * Fired when the range changes, with the start first. Typing and the time
   * wheels commit one end at a time, so a range half entered arrives as
   * `[start, null]`. The calendar commits only a finished range of days: its
   * first pick marks the start inside the calendar and its second commits
   * both ends in one call, each day with the time its end had, or midnight.
   * The end never comes before the start, so a start moved past the end
   * clears the end, and where both ends fall on one day with the end's time
   * first, the calendar's pick ends the range at the start's time. A wheel or
   * a typed value passes through values on its way, so a cleared end comes
   * back when the start returns to before it, until the popover closes, the
   * start's wheels close or focus leaves the start input.
   */
  onChange?: ((range: DateTimeRangeValue) => void) | undefined;
  /**
   * Earliest selectable date and time, for either end. A `min` before year 1
   * is raised to 1 January of year 1. A day picked in the calendar whose time
   * would fall before it starts at it.
   */
  min?: Date | undefined;
  /**
   * Latest selectable date and time, for either end. A day picked in the
   * calendar whose time would fall after it ends at it.
   */
  max?: Date | undefined;
  /**
   * Token format string or `Intl.DateTimeFormat` options, used by both
   * inputs. An explicit format decides the hour cycle of the wheels.
   * @defaultValue 'YYYY-MM-DD HH:mm'
   */
  format?: DateFormatOption;
  /**
   * Render the calendar and its time buttons inline, with no inputs and no
   * popover. The hidden form inputs still carry the range. An inline picker
   * has no Reset or Done, which belong to the popover.
   * On a server-rendered page it marks today once the page hydrates, by
   * the browser's clock rather than the server's. With no `value` or
   * `defaultValue` it opens on the month the clock reads, and around the end
   * of a month the server's clock and the browser's can read different
   * months, so give it a date both render the same.
   */
  inline?: boolean;
  /**
   * Use two native `<input type="datetime-local">`s on coarse-pointer,
   * small-viewport devices (`'auto'`), always (`true`) or never (`false`).
   * The end input's `min` follows the start, and a change goes through the
   * same rules as typing.
   */
  mobileNative?: boolean | 'auto';
  /**
   * Disable both inputs and the launcher, or an `inline` calendar's days and
   * header buttons, and the time buttons with them. The hidden inputs are
   * disabled too, so a disabled picker submits nothing, in every mode.
   * `DateRangeInput`'s hidden inputs still submit while it is disabled.
   */
  disabled?: boolean | undefined;
  /**
   * Close the popover once the calendar has picked the range's days. Off by
   * default, as in `DateTimeInput`, since the times are still to set: Done
   * closes it. The first pick, which only marks the start, never closes it.
   */
  closeOnSelect?: boolean;
  /** Hour format. `'12'` adds an AM/PM column to the wheels. */
  hourFormat?: HourFormat;
  /**
   * Show a seconds column, and order the two ends to the second. Without it
   * they are ordered to the minute, so an end in the same minute as the
   * start is never before it. iOS Safari's native picker has no seconds
   * wheel; pass `mobileNative={false}` if you need one there.
   */
  enableSeconds?: boolean;
  /** Hour step for the wheels. */
  incrementHours?: number;
  /** Minute step for the wheels. */
  incrementMinutes?: number;
  /** Second step for the wheels. */
  incrementSeconds?: number;
  /**
   * Predicate returning `true` for times neither end can be. It's given the
   * whole date and time an end would have, by typing and by the wheels. The
   * wheels skip them and typing rejects them. A day picked in the calendar
   * keeps the time its end had without asking.
   */
  unselectableTimes?: (d: Date) => boolean;
  /**
   * Play a low thunk on each wheel tick, where the Web Audio API is
   * available. See `TimeInput`.
   */
  audioTick?: boolean;
  /**
   * Tactile feedback on each wheel tick where the browser can vibrate, and
   * the audio tick where it can't. See `TimeInput`.
   */
  haptics?: boolean;
  /**
   * Optional translatable string overrides. `rangeStart` and `rangeEnd` name
   * the two inputs and the range's ends in the calendar, `timeRangeStart` and
   * `timeRangeEnd` the two time buttons under it and the wheels each opens,
   * `rangeSeparator` sits between the inputs, and `chooseDateTimeRange` names
   * the launcher and the popover.
   */
  labels?: PickerLabels;
  /**
   * Form field name. Two hidden inputs submit the range as
   * `YYYY-MM-DDTHH:mm` (`YYYY-MM-DDTHH:mm:ss` with `enableSeconds`), named
   * `name[start]` and `name[end]`, in every mode. The visible inputs carry
   * no name.
   */
  name?: string | undefined;
}

/**
 * Raw DateTimeRangeInput: the two inputs and the popover, with its calendar
 * and a set of time wheels for each end, without Field/Control wrapping. Use
 * `DateTimeRangeInput` for the convenience wrapper. Composed in a labeled
 * `Field`, its `role="group"` root points `aria-labelledby` at that `Field`'s
 * label, `inline` too, as the wrapper's does, and each input keeps its own
 * name. An `aria-label` or `aria-labelledby` you give it wins over the label.
 *
 * @function
 * @param {DateTimeRangeInputBaseProps} props
 * @returns {JSX.Element}
 */
export const DateTimeRangeInputBase = forwardRef<
  HTMLInputElement,
  DateTimeRangeInputBaseProps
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
    position,
    appendToBody = false,
    color,
    size,
    isRounded,
    shouldDisableDate,
    unselectableDates,
    allowDisabledInRange = false,
    firstDayOfWeek: firstDayOfWeekProp,
    dayNames,
    monthNames,
    nearbyMonthDays = true,
    monthsToShow = 1,
    weekNumbers = false,
    hourFormat = '24',
    enableSeconds = false,
    incrementHours = 1,
    incrementMinutes = 1,
    incrementSeconds = 1,
    unselectableTimes,
    iconLeftName: _iconLeftName,
    clearable = false,
    triggerIcon: triggerIconProp,
    triggerIconName = 'chevron-down',
    audioTick = false,
    haptics = false,
    labels,
    name,
    startName,
    endName,
    form,
    required,
    id,
    className,
    onFocus,
    onFocusCapture,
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
  // The launcher gives way to the loading spinner of a Control this sits in.
  const controlLoading = useControlLoading();
  const triggerIcon = triggerIconProp ?? !controlLoading;

  // As in DateTimeInput: `haptics` adds the audio tick only where the runtime
  // can't vibrate, and `audioTick` always wins.
  const hasVibrate =
    typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
  const effectiveAudioTick = audioTick || (haptics && !hasVibrate);

  const t = mergeLabels(labels);
  const resolvedFormat: DateFormatOption =
    format ?? defaultDateTimeFormat(hourFormat, enableSeconds);
  // The displayed format decides the hour cycle, as in DateTimeInput.
  const effectiveHourFormat = hourCycleFromFormat(resolvedFormat) ?? hourFormat;
  // The time alone, for the footer's buttons.
  const timeDisplayFormat = defaultTimeFormat(
    effectiveHourFormat,
    enableSeconds
  );

  const [range, setOwnRange] = useControlled<DateTimeRangeValue>(
    controlledValue,
    defaultValue ?? EMPTY_RANGE
  );
  const [start, end] = range;

  // Nothing before year 1 is in range, as in HTML's date inputs.
  const lowerBound = useMemo(() => floorMin(min), [min]);

  const [focusedDate, setFocusedDate] = useState<Date>(() =>
    clampDate(start ?? end ?? new Date(), lowerBound, max)
  );
  // Re-clamp the focused day if the bounds change after mount, so the
  // calendar never shows a month outside them.
  useEffect(() => {
    setFocusedDate(prev => clampDate(prev, lowerBound, max));
  }, [lowerBound, max]);

  // With several months the picker holds the first month on show, as
  // DateRangeInput does.
  const { monthCount, month, handleMonthChange, showTypedDay, showPageFrom } =
    useRangeCalendarPage({
      monthsToShow,
      focusedDate,
      endsOnFocused: !start && !!end,
      lowerBound,
      max,
    });

  const [open, setOpenState] = useState(false);
  // The time wheels are closed until a time button in the footer opens one
  // end's, as in DateTimeInput.
  const [timeOpen, setTimeOpen] = useState<RangeEnd | null>(null);
  const [startText, setStartText] = useState(() =>
    start ? formatDateTime(start, resolvedFormat, locale) : ''
  );
  const [endText, setEndText] = useState(() =>
    end ? formatDateTime(end, resolvedFormat, locale) : ''
  );
  // Each input shows its end of the range as it changes from outside.
  useEffect(() => {
    setStartText(start ? formatDateTime(start, resolvedFormat, locale) : '');
  }, [start, resolvedFormat, locale]);
  useEffect(() => {
    setEndText(end ? formatDateTime(end, resolvedFormat, locale) : '');
  }, [end, resolvedFormat, locale]);

  const containerRef = useRef<HTMLDivElement>(null);
  // The range as the popover opened, which Reset puts back.
  const rangeAtOpenRef = useRef<DateTimeRangeValue>(EMPTY_RANGE);
  const reactId = useId();
  const popoverId = id ? `${id}-popover` : `picker-${reactId}`;
  const timeWheelsId = `${popoverId}-time`;

  // Both inputs take `aria-invalid` and `aria-errormessage`, which report
  // their state, and the group the rest, as DateRangeInput's do. Inline,
  // with no input, the group keeps them.
  const { control: controlState, rest: groupRest } = splitControlState(rest);
  // The field takes the background helpers, since Bulma's `.input` sets its
  // own background. The text helpers stay on the root, which the popover and
  // the separator take them from, and go on both inputs too.
  const {
    bulmaHelperClasses,
    backgroundClasses,
    textClasses,
    otherClasses,
    rest: cleanRest,
  } = useFieldHelperClasses(groupRest);
  // Two inputs can't share a labeled Field's `for`, so inside one the group
  // points `aria-labelledby` at that Field's label, in every mode.
  const { ariaLabelledBy } = useAutoLabelledBy({
    label: undefined,
    rendersLabel: false,
    callerProps: rest,
  });

  const { shouldUseNative, isSmallViewport } = useNativeMobilePicker({
    force: mobileNative === 'auto' ? undefined : mobileNative,
  });
  const useNative = !inline && shouldUseNative;
  const wheelItemHeight = isSmallViewport ? 40 : 32;

  // The field is the range pickers' own, DateRangeInput's, so the root
  // carries that picker's class for the field's variables. It borrows
  // DateTimeInput's container class too, which places the launcher and sizes
  // a Control's icons around the field.
  const containerClass = usePrefixedClassNames(
    'datetimerangeinput',
    'daterangeinput',
    'datetimeinput-container'
  );
  const fieldClass = usePrefixedClassNames('input', 'daterangeinput-field', {
    [`is-${color}`]: !!color,
    [`is-${size}`]: !!size,
    'is-rounded': isRounded,
    'is-disabled': disabled,
  });
  const inputClass = usePrefixedClassNames('daterangeinput-input');
  const separatorClass = usePrefixedClassNames('daterangeinput-separator');
  const triggerClass = usePrefixedClassNames('datetimeinput-trigger');
  // The panel is DateTimeInput's, with a time button in its footer for each
  // end, so it needs no styles of its own.
  const panelClass = usePrefixedClassNames('datetimeinput');
  const calendarWrapClass = usePrefixedClassNames(
    'datetimeinput-calendar-wrap'
  );
  const timeOverlayClass = usePrefixedClassNames('datetimeinput-time-overlay');
  const timeCardClass = usePrefixedClassNames('datetimeinput-time-card');
  const footerClass = usePrefixedClassNames('datetimeinput-footer');
  const footerTimeClass = usePrefixedClassNames('datetimeinput-footer-time');
  const footerTimePillClass = usePrefixedClassNames(
    'datetimeinput-footer-time-pill'
  );
  const footerActionsClass = usePrefixedClassNames(
    'datetimeinput-footer-actions'
  );
  const footerResetClass = usePrefixedClassNames('datetimeinput-footer-reset');
  const footerDoneClass = usePrefixedClassNames('datetimeinput-footer-done');

  // What the latest request asked for, so a second request in the same event
  // sees it before React renders. The callbacks fire here rather than in a
  // state updater, which StrictMode calls twice.
  const requestedOpenRef = useRef(false);
  const setOpen = useCallback(
    (next: boolean) => {
      if (requestedOpenRef.current === next) return;
      requestedOpenRef.current = next;
      setOpenState(next);
      if (next) {
        rangeAtOpenRef.current = range;
        onOpen?.();
      } else {
        onClose?.();
      }
    },
    [onOpen, onClose, range]
  );
  // The wheels close whenever the popover does.
  useEffect(() => {
    if (!open) setTimeOpen(null);
  }, [open]);

  const canOpen = !!popover && !disabled && !readOnly;
  // The focus and pointer rules the range pickers' fields share.
  const {
    startRef,
    endRef,
    requestOpen,
    rootHandlers,
    noteStartFocus,
    noteEndFocus,
    restoreFocusRef,
    handleFieldMouseDown,
  } = useRangeField({
    setOpen,
    opensOnPress: openOnFocus && canOpen,
    disabled,
    popoverId,
    onFocus,
    onBlur: cleanRest.onBlur,
    onFocusCapture,
  });

  // The turns below and the presses of the footer's Reset, which the calendar
  // counts.
  const [turns, countTurn] = useReducer((count: number) => count + 1, 0);
  // The calendar turns to a date the user didn't pick or type, as typing one
  // turns it: a start as the first month on show, and an end as the last.
  const { noteOwn, noteStart, noteReset } = useFollowValue({
    dates: range,
    isRange: true,
    inline,
    open,
    containerRef,
    turnTo: (date, place) => {
      const shown = clampDate(date, lowerBound, max);
      setFocusedDate(shown);
      showTypedDay(shown, place === 0 ? 'first' : 'last');
      countTurn();
    },
  });

  const commitRange = useCallback(
    (next: DateTimeRangeValue) => {
      noteOwn(next);
      setOwnRange(next);
      onChange?.(next);
    },
    [setOwnRange, onChange, noteOwn]
  );

  const constraints = useMemo(
    () => ({ shouldDisableDate, unselectableDates }),
    [shouldDisableDate, unselectableDates]
  );
  // Whether `to` can end a range that starts at `from`: it isn't before it,
  // at the precision the picker shows, and its day closes a range of days
  // from the start's, which it can't over a disabled day unless allowed.
  const closesRange = useCallback(
    (from: Date, to: Date) =>
      momentCount(to, enableSeconds) >= momentCount(from, enableSeconds) &&
      canCloseRange(from, to, constraints, allowDisabledInRange),
    [enableSeconds, constraints, allowDisabledInRange]
  );
  // A date and time neither end can be: on a day the calendar disables, or
  // at a time `unselectableTimes` blocks. Typing and the native inputs check
  // the bounds alongside it.
  const isBlockedDay = useCallback(
    (d: Date) =>
      // As its cell is judged, at midnight.
      !!shouldDisableDate?.(startOfDay(d)) ||
      !!unselectableDates?.some(u => isSameDay(u, d)),
    [shouldDisableDate, unselectableDates]
  );
  const isBlockedMoment = useCallback(
    (d: Date) => isBlockedDay(d) || !!unselectableTimes?.(d),
    [isBlockedDay, unselectableTimes]
  );
  const isBlockedEnd = useCallback(
    (d: Date) => isBlockedMoment(d) || (!!start && !closesRange(start, d)),
    [isBlockedMoment, start, closesRange]
  );

  // A new start keeps the end only while the two still make a range, so a
  // start moved past the end clears it, and the end is held in case the
  // start comes back to before it. Kept until the edit settles: the popover
  // or the start's wheels close, focus leaves the start input, or the end is
  // set.
  const isStillAllowed = useCallback(
    (d: Date) => isWithin(d, lowerBound, max) && !isBlockedMoment(d),
    [lowerBound, max, isBlockedMoment]
  );
  const { endFor, forgetHeldEnd } = useHeldEnd(
    start,
    end,
    closesRange,
    isStillAllowed
  );
  // The popover closing settles the edit. An effect rather than the close
  // itself, which is declared before the range's rules are in hand.
  useEffect(() => {
    if (!open) forgetHeldEnd();
  }, [open, forgetHeldEnd]);
  // The wheels change an end's time and leave the calendar where it is: its
  // focused day and the months it shows, which the user may have turned to
  // another page. A typed or natively picked end can land on any day, so
  // those bring the calendar to it.
  // A typed start refused as a whole comes back with the end from before it,
  // `endBefore`, where a part typed on the way cleared that.
  const setStartTo = useCallback(
    (next: Date | null, endBefore: Date | null = null) => {
      const before = endBefore && isStillAllowed(endBefore) ? endBefore : null;
      const left = endFor(next) ?? before;
      commitRange([next, left]);
      return left;
    },
    [endFor, isStillAllowed, commitRange]
  );
  const commitStart = useCallback(
    (next: Date | null, endBefore?: Date | null) => {
      const left = setStartTo(next, endBefore);
      if (next) {
        setFocusedDate(next);
        showTypedDay(next, 'first');
      }
      return left;
    },
    [setStartTo, showTypedDay]
  );
  // Every digit typed into the start commits, so a start passes through
  // values on its way to the one being typed. A value that would cost the
  // end waits for the segment's next digit rather than clearing an end the
  // finished start may keep.
  const startCostsEnd = useCallback(
    (d: Date) => !!end && !closesRange(d, end),
    [end, closesRange]
  );
  const setEndTo = useCallback(
    (next: Date | null) => {
      forgetHeldEnd();
      commitRange([start, next]);
    },
    [start, commitRange, forgetHeldEnd]
  );
  const commitEnd = useCallback(
    (next: Date | null) => {
      setEndTo(next);
      if (next) {
        setFocusedDate(next);
        showTypedDay(next, 'last');
      }
    },
    [setEndTo, showTypedDay]
  );

  // The calendar picks the range's days. Each takes the whole time of day
  // its end had, or midnight, moved into the bounds. Two ends on one day
  // with the end's time first would run backwards, so that range ends at
  // the start's time.
  const handleRangeSelect = useCallback(
    (from: Date, to: Date) => {
      const nextStart = clampDate(
        setTimeOfDay(from, timeOf(start)),
        lowerBound,
        max
      );
      const endAt = clampDate(setTimeOfDay(to, timeOf(end)), lowerBound, max);
      const nextEnd =
        momentCount(endAt, enableSeconds) <
        momentCount(nextStart, enableSeconds)
          ? new Date(nextStart)
          : endAt;
      forgetHeldEnd();
      commitRange([nextStart, nextEnd]);
      setFocusedDate(to);
      if (closeOnSelect) setOpen(false);
    },
    [
      start,
      end,
      lowerBound,
      max,
      enableSeconds,
      forgetHeldEnd,
      commitRange,
      closeOnSelect,
      setOpen,
    ]
  );

  // The day a turn of each end's wheels lands on, which they ask
  // `unselectableTimes` about: the end's own. An empty start begins on the
  // focused day and an empty end on the start's day, or the focused one with
  // no start, at the whole minute or second the wheels show.
  const startWheelDay = useMemo(
    () => start ?? setTimeOfDay(focusedDate, { seconds: 0, milliseconds: 0 }),
    [start, focusedDate]
  );
  const endWheelDay = useMemo(
    () =>
      end ??
      setTimeOfDay(start ?? focusedDate, { seconds: 0, milliseconds: 0 }),
    [end, start, focusedDate]
  );
  // The wheels set one end's time.
  const turnWheels = useCallback(
    (day: Date, commit: (d: Date) => void, parts: TimeWheelsValue) => {
      const next = setTimeOfDay(day, parts);
      // An empty end begins on the focused day, which may be one the caller
      // disabled. The wheels pick a time and never a day nothing else could.
      // The wheels skip a time `unselectableTimes` blocks themselves. This
      // holds for a turn they let through all the same.
      if (!isWithin(next, lowerBound, max) || isBlockedMoment(next)) return;
      commit(next);
    },
    [lowerBound, max, isBlockedMoment]
  );
  const handleStartWheels = useCallback(
    (parts: TimeWheelsValue) => turnWheels(startWheelDay, setStartTo, parts),
    [turnWheels, startWheelDay, setStartTo]
  );
  const handleEndWheels = useCallback(
    (parts: TimeWheelsValue) => turnWheels(endWheelDay, setEndTo, parts),
    [turnWheels, endWheelDay, setEndTo]
  );
  // The end's wheels skip the times that would put it before the start too,
  // which only a time on the start's own day can.
  const endRest = end ?? start;
  const endWheelBlocked = useMemo(() => {
    if (!start || !endRest || !isSameDay(start, endRest)) {
      return unselectableTimes;
    }
    return (d: Date) =>
      !!unselectableTimes?.(d) ||
      momentCount(d, enableSeconds) < momentCount(start, enableSeconds);
  }, [start, endRest, enableSeconds, unselectableTimes]);

  const tryParse = useCallback(
    (s: string): Date | null => {
      const trimmed = s.trim();
      if (!trimmed) return null;
      if (parse) return parse(trimmed);
      const fmt =
        typeof resolvedFormat === 'string' ? resolvedFormat : undefined;
      return parseDate(trimmed, fmt ?? DEFAULT_DATETIME_FORMAT, locale);
    },
    [parse, resolvedFormat, locale]
  );

  // Typing into an empty start begins from now, at the whole minute, or the
  // whole second with `enableSeconds`, as in DateTimeInput. An empty end
  // begins from the start, so only what differs needs typing.
  const makeStartBase = useCallback(
    (): Date =>
      setTimeOfDay(new Date(), {
        seconds: enableSeconds ? undefined : 0,
        milliseconds: 0,
      }),
    [enableSeconds]
  );
  const makeEndBase = useCallback(
    () => (start ? new Date(start) : makeStartBase()),
    [start, makeStartBase]
  );

  const shared = {
    format: resolvedFormat,
    formatFn: formatDateTime,
    tryParse,
    locale,
    min: lowerBound,
    max,
    disabled,
    readOnly,
    editable,
    popover,
    openOnFocus,
    isOpen: open,
    setOpen: requestOpen,
  };
  // Each input is its own picker field. Its blur counts focus leaving it,
  // even for the other input, so text typed into one is read as focus moves
  // to the other.
  const {
    inputHandlers: startHandlers,
    dropTyped: dropStart,
    clearWith,
  } = useSegmentedEntry({
    ...shared,
    value: start,
    commitValue: commitStart,
    otherEnd: end,
    closesRange,
    text: startText,
    setText: setStartText,
    makeBaseDate: makeStartBase,
    isBlocked: isBlockedMoment,
    isUnfinishedBlocked: startCostsEnd,
    inputRef: startRef,
    containerRef: startRef,
    onFocus: noteStartFocus,
    onBlur: forgetHeldEnd,
  });
  const {
    inputHandlers: endHandlers,
    dropTyped: dropEnd,
    discardOn: discardEnd,
  } = useSegmentedEntry({
    ...shared,
    value: end,
    commitValue: commitEnd,
    text: endText,
    setText: setEndText,
    makeBaseDate: makeEndBase,
    isBlocked: isBlockedEnd,
    inputRef: endRef,
    containerRef: endRef,
    onFocus: noteEndFocus,
  });

  // A reset of the form puts the range back to `defaultValue` and drops what
  // wasn't committed: typed text, an end held for a start on its way back, and
  // a start picked in the calendar with no end yet, which a calendar started
  // over forgets. A held range stays as its owner has it.
  const [resets, countReset] = useReducer((count: number) => count + 1, 0);
  useFormReset(
    containerRef,
    () => {
      setStartText(start ? formatDateTime(start, resolvedFormat, locale) : '');
      setEndText(end ? formatDateTime(end, resolvedFormat, locale) : '');
      dropStart();
      dropEnd();
      forgetHeldEnd();
      countReset();
      if (controlledValue !== undefined) return;
      const back = defaultValue ?? EMPTY_RANGE;
      if (
        !Object.is(back[0]?.getTime(), start?.getTime()) ||
        !Object.is(back[1]?.getTime(), end?.getTime())
      ) {
        commitRange(back);
        noteReset(back);
      }
    },
    { form }
  );

  // The wheels put a time on the focused day, so an emptied picker goes back
  // to today's, as an empty one starts.
  useStartOver({
    clearable: clearable && !inline,
    isEmpty: !start && !end,
    open,
    startOver: () => {
      const next = clampDate(new Date(), lowerBound, max);
      setFocusedDate(next);
      showPageFrom(next);
    },
  });
  const handleClear = () => {
    // The owner may turn the clear down, and the start can then step back.
    forgetHeldEnd();
    discardEnd(() => clearWith(() => commitRange([null, null])));
  };

  const combinedRef = useMergedRef(startRef, ref);

  const handlePopoverClose = useCallback(() => setOpen(false), [setOpen]);

  // A time button opens its end's wheels, and the hours wheel takes focus so
  // the keys turn it straight away. The calendar they cover is inert
  // meanwhile. Closing the wheels hands focus back to the button that opened
  // them, unless the keys have moved it on to another part of the panel.
  const panelRef = useRef<HTMLDivElement>(null);
  const startTimeRef = useRef<HTMLButtonElement>(null);
  const endTimeRef = useRef<HTMLButtonElement>(null);
  const timeOverlayRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!timeOpen) return;
    timeOverlayRef.current
      ?.querySelector<HTMLElement>('[role="spinbutton"]')
      ?.focus();
  }, [timeOpen]);
  const closeTime = useCallback(() => {
    const panel = panelRef.current;
    const active = getActiveElementInTree(panel);
    const movedOn =
      !!panel?.contains(active) && !timeOverlayRef.current?.contains(active);
    if (!movedOn) {
      (timeOpen === 'end' ? endTimeRef : startTimeRef).current?.focus();
    }
    forgetHeldEnd();
    setTimeOpen(null);
  }, [timeOpen, forgetHeldEnd]);
  const toggleTime = (which: RangeEnd) => {
    if (timeOpen === which) closeTime();
    else {
      forgetHeldEnd();
      setTimeOpen(which);
    }
  };

  const isoMoment = (d: Date | null): string =>
    d ? toIsoDateTime(d, enableSeconds) : '';
  const startField = startName ?? (name ? `${name}[start]` : undefined);
  const endField = endName ?? (name ? `${name}[end]` : undefined);
  const hiddenInputs = (
    <>
      {startField && (
        <input
          type="hidden"
          name={startField}
          form={form}
          value={isoMoment(start)}
          disabled={disabled}
        />
      )}
      {endField && (
        <input
          type="hidden"
          name={endField}
          form={form}
          value={isoMoment(end)}
          disabled={disabled}
        />
      )}
    </>
  );

  const separator = (
    <span className={separatorClass} aria-hidden="true">
      {t.rangeSeparator}
    </span>
  );

  // Native mobile path: two <input type="datetime-local">s, held to the same
  // rules as typing. A change the rules refuse leaves the input showing the
  // range.
  if (useNative) {
    const nativeChange =
      (commit: (d: Date | null) => void, isBlocked: (d: Date) => boolean) =>
      (e: React.ChangeEvent<HTMLInputElement>) => {
        // An empty value is the end cleared. The input gives nothing else
        // that doesn't read as a date and time.
        const parsed = fromIsoDateTime(e.target.value);
        const next = parsed && pickFrom(lowerBound, parsed, enableSeconds);
        if (!next) commit(null);
        else if (isWithin(next, lowerBound, max) && !isBlocked(next)) {
          commit(next);
        }
      };
    const minIso = min ? isoMoment(lowerBound) : undefined;
    const maxIso = max ? isoMoment(max) : undefined;
    const nativeProps = {
      type: 'datetime-local',
      step: enableSeconds ? incrementSeconds : incrementMinutes * 60,
      className: classNames(inputClass, textClasses),
      max: maxIso,
      disabled,
      readOnly,
      required,
      ...controlState,
    };
    return (
      <div
        aria-labelledby={ariaLabelledBy}
        {...localeScope.rootAttrs}
        {...cleanRest}
        ref={containerRef}
        role="group"
        className={classNames(
          containerClass,
          otherClasses,
          textClasses,
          className
        )}
        {...rootHandlers}
      >
        <div className={classNames(fieldClass, backgroundClasses)}>
          <input
            {...nativeProps}
            ref={combinedRef}
            id={id}
            aria-label={t.rangeStart}
            value={isoMoment(start)}
            onChange={nativeChange(commitStart, isBlockedMoment)}
            onBlur={forgetHeldEnd}
            min={minIso}
          />
          {separator}
          <input
            {...nativeProps}
            ref={endRef}
            id={id ? `${id}-end` : undefined}
            aria-label={t.rangeEnd}
            value={isoMoment(end)}
            onChange={nativeChange(commitEnd, isBlockedEnd)}
            min={start ? isoMoment(start) : minIso}
          />
        </div>
        {hiddenInputs}
      </div>
    );
  }

  const wheelsValue = (d: Date | null): TimeWheelsValue => ({
    hours: d?.getHours() ?? 0,
    minutes: d?.getMinutes() ?? 0,
    seconds: enableSeconds ? (d?.getSeconds() ?? 0) : undefined,
  });
  const timeButton = (which: RangeEnd) => {
    const value = which === 'start' ? start : end;
    return (
      <button
        ref={which === 'start' ? startTimeRef : endTimeRef}
        type="button"
        className={footerTimeClass}
        onClick={() => toggleTime(which)}
        aria-expanded={timeOpen === which}
        // The wheels exist only while open, so only then is there an element
        // for the button to name.
        aria-controls={timeOpen === which ? timeWheelsId : undefined}
        disabled={disabled || readOnly}
        data-range-end={which}
      >
        <span>{which === 'start' ? t.timeRangeStart : t.timeRangeEnd}</span>
        <span className={footerTimePillClass}>
          {value ? formatTime(value, timeDisplayFormat, locale) : '—'}
        </span>
      </button>
    );
  };

  const panel = (
    <div
      ref={panelRef}
      className={panelClass}
      onKeyDown={e => {
        // The first Escape closes the wheels, and the popover's own handler,
        // which closes the whole panel, sees only the second.
        if (timeOpen && e.key === 'Escape') {
          e.stopPropagation();
          closeTime();
        }
      }}
    >
      <div className={calendarWrapClass}>
        <div {...inertProps(!!timeOpen)}>
          <Calendar
            // A reset of the form starts it over without a start picked.
            key={resets}
            // A first pick waits in the calendar for its second. A change made
            // to the range another way meanwhile, on the wheels or by typing,
            // starts the calendar over from the range, as it does in
            // DateRangeInput.
            range={range}
            onRangeSelect={handleRangeSelect}
            onRangeStart={noteStart}
            allowDisabledInRange={allowDisabledInRange}
            focusedDate={focusedDate}
            onFocusedDateChange={setFocusedDate}
            outsidePicks={turns}
            min={min}
            max={max}
            shouldDisableDate={shouldDisableDate}
            unselectableDates={unselectableDates}
            firstDayOfWeek={firstDayOfWeek}
            locale={locale}
            dayNames={dayNames}
            monthNames={monthNames}
            nearbyMonthDays={nearbyMonthDays}
            month={month}
            monthsToShow={monthCount}
            weekNumbers={weekNumbers}
            onMonthChange={handleMonthChange}
            color={color}
            size={size}
            id={`${popoverId}-cal`}
            autoFocusCell={open}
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
              // A press on the covered calendar closes the wheels without
              // picking a day.
              if (e.target === e.currentTarget) closeTime();
            }}
          >
            {/* The wheels are a group named for the end they set, so "hours"
                reads as the start's or the end's. */}
            <div
              role="group"
              className={timeCardClass}
              aria-label={
                timeOpen === 'start' ? t.timeRangeStart : t.timeRangeEnd
              }
            >
              <TimeWheels
                // An empty end's wheels rest on the start, where its range
                // begins.
                value={wheelsValue(timeOpen === 'start' ? start : endRest)}
                onChange={
                  timeOpen === 'start' ? handleStartWheels : handleEndWheels
                }
                hourFormat={effectiveHourFormat}
                enableSeconds={enableSeconds}
                incrementHours={incrementHours}
                incrementMinutes={incrementMinutes}
                incrementSeconds={incrementSeconds}
                unselectableTimes={
                  timeOpen === 'start' ? unselectableTimes : endWheelBlocked
                }
                day={timeOpen === 'start' ? startWheelDay : endWheelDay}
                color={color}
                size={size}
                disabled={disabled || readOnly}
                id={timeWheelsId}
                labels={labels}
                locale={locale}
                itemHeight={wheelItemHeight}
                audioTick={effectiveAudioTick}
                // Enter on a wheel closes: the popover, or inline, where
                // there is none, the wheels, as Escape does.
                onCommit={() => (inline ? closeTime() : setOpen(false))}
              />
            </div>
          </div>
        )}
      </div>
      <div className={footerClass}>
        {timeButton('start')}
        {timeButton('end')}
        {!inline && (
          <div className={footerActionsClass}>
            <button
              type="button"
              className={footerResetClass}
              onClick={() => {
                // It takes back a start still waiting for its end in the
                // calendar too, and an end held for the start.
                countTurn();
                forgetHeldEnd();
                commitRange(rangeAtOpenRef.current);
              }}
              disabled={disabled || readOnly}
            >
              {t.reset}
            </button>
            <button
              type="button"
              className={footerDoneClass}
              aria-label={t.done}
              onClick={handlePopoverClose}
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
        )}
      </div>
    </div>
  );

  if (inline) {
    return (
      <div
        aria-labelledby={ariaLabelledBy}
        {...localeScope.rootAttrs}
        {...cleanRest}
        {...controlState}
        ref={containerRef}
        role="group"
        className={classNames(containerClass, bulmaHelperClasses, className)}
        {...rootHandlers}
      >
        {panel}
        {hiddenInputs}
      </div>
    );
  }

  // A browser leaves a read-only input out of constraint validation, so a
  // required non-editable field drops native readOnly while staying
  // non-typeable with aria-readonly and inputMode="none" (#3349). Only when
  // the picker can open, so popover={false} never blocks a form for good.
  const takesFocusAsText = !editable && !!required && canOpen;
  const inputReadOnly = !takesFocusAsText && (!!readOnly || !editable);

  const comboboxProps = {
    type: 'text',
    role: 'combobox',
    'aria-haspopup': 'dialog' as const,
    'aria-expanded': open,
    'aria-controls': popoverId,
    autoComplete: 'off',
    className: classNames(inputClass, textClasses),
    placeholder,
    disabled,
    readOnly: inputReadOnly,
    inputMode: takesFocusAsText ? ('none' as const) : undefined,
    'aria-readonly': takesFocusAsText || undefined,
    required,
    ...controlState,
  };

  return (
    <div
      aria-labelledby={ariaLabelledBy}
      {...localeScope.rootAttrs}
      {...cleanRest}
      ref={containerRef}
      role="group"
      className={classNames(
        containerClass,
        otherClasses,
        textClasses,
        className
      )}
      {...rootHandlers}
    >
      <div
        className={classNames(fieldClass, backgroundClasses)}
        onMouseDown={handleFieldMouseDown}
      >
        <input
          {...comboboxProps}
          ref={combinedRef}
          id={id}
          aria-label={t.rangeStart}
          value={startText}
          {...startHandlers}
        />
        {separator}
        <input
          {...comboboxProps}
          ref={endRef}
          id={id ? `${id}-end` : undefined}
          aria-label={t.rangeEnd}
          value={endText}
          {...endHandlers}
        />
      </div>
      <PickerClear
        clearable={clearable}
        hasValue={!!start || !!end}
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
          // Disabled whenever the popover can't open, so a click can.
          onClick={() => setOpen(!open)}
          disabled={!canOpen}
          aria-label={t.chooseDateTimeRange}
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
          ariaLabel={t.chooseDateTimeRange}
          id={popoverId}
          restoreFocusRef={restoreFocusRef}
          initialFocusSelector={CALENDAR_FOCUSED_CELL}
        >
          {panel}
        </PickerPopover>
      )}
      {hiddenInputs}
    </div>
  );
});

DateTimeRangeInputBase.displayName = 'DateTimeRangeInputBase';

export default DateTimeRangeInputBase;
