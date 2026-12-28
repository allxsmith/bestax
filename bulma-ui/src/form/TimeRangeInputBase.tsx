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
import { useFormReset } from '../helpers/useFormReset';
import { BulmaClassesProps } from '../helpers/useBulmaClasses';
import { useFieldHelperClasses } from '../helpers/useFieldHelperClasses';
import {
  HourFormat,
  PickerLabels,
  PickerPosition,
  TimeRangeValue,
  mergeLabels,
} from './_pickerInternals/pickerTypes';
import {
  DEFAULT_TIME_FORMAT_24,
  DateFormatOption,
  defaultTimeFormat,
  formatTime,
  hourCycleFromFormat,
  parseTime,
} from './_pickerInternals/formatters';
import { fromIsoTime, toIsoTime } from './_pickerInternals/isoTime';
import {
  floorMin,
  isSameDay,
  isWithin,
  pickFrom,
  setTimeOfDay,
  timeOfDayCount,
} from './_pickerInternals/dateUtils';
import { TimeWheels, TimeWheelsValue } from './_pickerInternals/TimeWheels';
import { PickerClear } from './_pickerInternals/PickerClear';
import { PickerPopover } from './_pickerInternals/PickerPopover';
import { useNativeMobilePicker } from './_pickerInternals/useNativeMobilePicker';
import { useHeldEnd } from './_pickerInternals/useHeldEnd';
import { useRangeField } from './_pickerInternals/useRangeField';
import { useSegmentedEntry } from './_pickerInternals/useSegmentedEntry';
import {
  usePickerLocale,
  usePickerLocaleScope,
} from './_pickerInternals/useLocaleDefaults';
import { useControlLoading } from './controlLoading';
import { useAutoLabelledBy } from './useAutoLabelId';
import { splitControlState } from './useFieldMessage';
import { useFieldsetDisabled } from './FormContext';
import { Icon } from '../elements/Icon';
import { Buttons } from '../elements/Buttons';

export type { TimeRangeValue };

const EMPTY_RANGE: TimeRangeValue = [null, null];

/** Each end's first wheel, for the popover to put focus on as it opens. */
const START_FIRST_WHEEL = '[data-range-end="start"] [role="spinbutton"]';
const END_FIRST_WHEEL = '[data-range-end="end"] [role="spinbutton"]';

/** The Date typing into an empty start edits: today at noon, as in TimeInput. */
const todayAtNoon = (): Date => {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  return d;
};

/**
 * Props for the raw TimeRangeInput base. Use the higher-level
 * `TimeRangeInput` for Field/Control composition; `TimeRangeInputBase` is the
 * two inputs and the popover only. `aria-invalid` and `aria-errormessage`,
 * which report the inputs' state, go on both `<input>`s, so they mark the
 * range as a whole, and inline, where there are none, on the root.
 *
 * @helperProps Helper props go on the root `.timerangeinput` `<div>`, with
 * `className` and the other attributes, except that the background helpers
 * go on the `.input` `<div>` that draws the field around the two `<input>`s,
 * since Bulma's `.input` sets its own background. The text helpers go on the
 * root and on both `<input>`s too, which take no alignment or case from
 * around them. Inline they all go on the root.
 * @extraProp {React.FocusEventHandler<HTMLDivElement>} [onFocus] - Called once, as focus comes into the control from outside it, and not as it moves between its parts: both inputs, the button and the popover, or the inline wheels.
 * @extraProp {React.FocusEventHandler<HTMLDivElement>} [onBlur] - Called once, as focus leaves the control as a whole, and not as it moves between its parts: both inputs, the button and the popover, or the inline wheels.
 */
export interface TimeRangeInputBaseProps
  extends
    Omit<
      React.HTMLAttributes<HTMLDivElement>,
      'defaultValue' | 'onChange' | 'color' | 'placeholder' | 'popover'
    >,
    Omit<BulmaClassesProps, 'color'> {
  /**
   * Controlled range, start first. Either end may be `null`, and
   * `[null, null]` is empty. Each end is a `Date` whose time of day is the
   * time, as `TimeInput`'s value is. The date part of each is kept and never
   * compared: the two ends are ordered by time of day alone, so they needn't
   * be on the same day. A typed change you turn down, by leaving `value` as
   * it was, stays on show while the user is in that input, and the input
   * shows its end of `value` again once they leave it. Moving to the other
   * input counts as leaving it, though that isn't a blur of the range. When
   * focus leaves the range from an input, the text is put right after
   * `onBlur` has run, so the input still holds the typed text in a blur
   * handler. Go by the `value` you hold there.
   */
  value?: TimeRangeValue | undefined;
  /**
   * Initial range for uncontrolled usage. A reset of the control's form puts
   * the value back to this, and calls `onChange` with it when that changes the
   * value. A `value` you hold is left as it is, and `onChange` isn't called.
   */
  defaultValue?: TimeRangeValue | undefined;
  /**
   * Fired when the range changes, with the start first. Typing and the
   * wheels commit one end at a time, so a range half entered arrives as
   * `[start, null]`. An end entered into an empty field takes the start's
   * date, or today's with no start. The end never comes before the start in
   * the day unless `allowOvernight` is set, so a start moved past the end
   * clears the end. A wheel or a typed time passes through values on its
   * way, so that can report `[start, null]` and then the end again: the end
   * comes back when the start returns to before it, until the popover
   * closes or focus leaves the start's input or wheels.
   */
  onChange?: ((range: TimeRangeValue) => void) | undefined;
  /** Fired when the popover opens. */
  onOpen?: () => void;
  /** Fired when the popover closes. */
  onClose?: () => void;
  /**
   * Earliest selectable time, for either end, compared with its date as
   * `TimeInput`'s is. A `min` before year 1 is raised to midnight on
   * 1 January of year 1.
   */
  min?: Date | undefined;
  /** Latest selectable time, for either end, compared with its date. */
  max?: Date | undefined;
  /**
   * Disable both inputs and the launcher. An `inline` picker's wheels leave
   * the tab order and carry `aria-disabled`, and nothing turns them. The
   * hidden inputs are disabled too, so a disabled picker submits nothing,
   * in every mode.
   */
  disabled?: boolean | undefined;
  /**
   * Make both inputs read-only and keep the popover closed. An `inline`
   * picker's wheels keep their tab stops and carry `aria-readonly`, but no
   * key, scroll, drag or click turns them.
   */
  readOnly?: boolean | undefined;
  /** Placeholder text, shown in both inputs while they are empty. */
  placeholder?: string | undefined;
  /**
   * Token format string or `Intl.DateTimeFormat` options, used by both
   * inputs. Unset, it follows `hourFormat` and `enableSeconds`: `'HH:mm'`,
   * `'hh:mm A'`, `'HH:mm:ss'` or `'hh:mm:ss A'`.
   * @defaultValue 'HH:mm'
   */
  format?: DateFormatOption;
  /**
   * Custom parser (use when `format` is `Intl.DateTimeFormatOptions`).
   * Enter and leaving an input call it only if the user changed its text.
   */
  parse?: (s: string) => Date | null;
  /**
   * BCP-47 locale tag for Intl formatting, the digits the wheels write
   * their hours, minutes and seconds in, and the words a 12-hour wheel shows
   * for AM and PM. Unset, it is the `locale` of a `LocaleProvider` around
   * the picker, and with neither, `Intl` uses the runtime's own locale and
   * the wheels keep plain digits and AM and PM.
   * A `LocaleProvider` drops a tag `Intl` refuses, such as `"en_US"`, with
   * a development warning, but this `locale` isn't checked, and formatting
   * with such a tag can throw `Intl`'s `RangeError`. Write tags with a
   * hyphen, `"en-US"`.
   */
  locale?: string;
  /**
   * Render the two sets of wheels inline, with no inputs and no popover. The
   * hidden form inputs still carry the range.
   */
  inline?: boolean;
  /**
   * Use two native `<input type="time">`s on coarse-pointer, small-viewport
   * devices (`'auto'`), always (`true`) or never (`false`). The end input's
   * `min` follows the start unless `allowOvernight` is set, and a change goes
   * through the same rules as typing.
   */
  mobileNative?: boolean | 'auto';
  /** Allow segmented keyboard typing in both inputs. `false` makes the field picker-only. */
  editable?: boolean;
  /** Whether the popover with the wheels exists. `false` makes the field input-only. */
  popover?: boolean | undefined;
  /**
   * Open the popover when focus arrives in the field. Moving focus between
   * the two inputs, or back from the launcher, leaves it closed, and so does
   * the focus a closing popover hands back. A click on either input opens it.
   * With it off, the launcher or Alt+ArrowDown opens it.
   */
  openOnFocus?: boolean;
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
   * such as a `Modal`, else `document.body`. On a narrow screen an in-place
   * popover spans the bottom of the viewport, while a portaled one stays on
   * its `position` corner.
   */
  appendToBody?: boolean;
  /**
   * Bulma color modifier for the field, also carried by the wheels, where it
   * colors the selection band, as in `TimeInput`.
   */
  color?:
    'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger' | undefined;
  /** Size variant. */
  size?: 'small' | 'medium' | 'large' | undefined;
  /** Render the field with rounded corners. */
  isRounded?: boolean;
  /** Hour format. `'12'` adds an AM/PM column to each set of wheels. */
  hourFormat?: HourFormat;
  /**
   * Show a seconds column, and order the two ends to the second. Without it
   * they are ordered to the minute, so an end in the same minute as the
   * start is never before it. iOS Safari's native time picker has no seconds
   * wheel; pass `mobileNative={false}` if you need one there.
   */
  enableSeconds?: boolean;
  /** Hour step for the wheels. */
  incrementHours?: number;
  /** Minute step. Combine with `min`/`max` for slot-style pickers. */
  incrementMinutes?: number;
  /** Second step. */
  incrementSeconds?: number;
  /**
   * Predicate returning `true` for times neither end can be. The wheels skip
   * them and typing rejects them. The range may still run over one.
   */
  unselectableTimes?: (d: Date) => boolean;
  /**
   * Let the end come before the start in the day, for a range that runs
   * over midnight, such as a 22:00 to 06:00 shift. Off, an end before the
   * start is refused: the end wheels skip those times, typing rejects them,
   * and a start moved past the end clears it. A typed hour is read in the
   * half of the day the end is in, an empty end's in the start's, so in a
   * 12-hour picker the P comes before an afternoon hour that would fall
   * before the start in the morning. On, the two ends are free of
   * each other, and an end at or before the start reads as the next day's.
   * The component adds no day to it: both ends keep the dates they have.
   */
  allowOvernight?: boolean;
  /** Decorative left icon glyph for the wrapping `Control` (shown by default). Set `''` to hide. */
  iconLeftName?: string;
  /**
   * Show a clear button in the field while it holds a value. A press empties
   * the picker, calls `onChange` with `[null, null]`, closes the popover and
   * puts focus on the start input. It isn't shown while the picker is disabled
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
  /**
   * Optional translatable string overrides. `timeRangeStart` and
   * `timeRangeEnd` name the two inputs and the two sets of wheels,
   * `rangeSeparator` sits between the inputs, and `chooseTimeRange` names
   * the launcher and the popover.
   */
  labels?: PickerLabels;
  /** Play a short audible click on each wheel-item crossing, as in `TimeInput`. */
  audioTick?: boolean;
  /** Auto-route platform-appropriate feedback, as in `TimeInput`: an audio tick where the runtime can't vibrate. `audioTick={true}` always wins. */
  haptics?: boolean;
  /**
   * Form field name. Two hidden inputs submit the range as `HH:mm`, or
   * `HH:mm:ss` with `enableSeconds`, named `name[start]` and `name[end]`, in
   * every mode. The visible inputs carry no name.
   */
  name?: string | undefined;
  /** Name of the hidden input carrying the start, in place of `name[start]`. */
  startName?: string;
  /** Name of the hidden input carrying the end, in place of `name[end]`. */
  endName?: string;
  /** Form id the hidden inputs belong to. */
  form?: string | undefined;
  /**
   * Mark both visible inputs required, so a form won't submit with either
   * end empty. An `inline` picker has no visible input, so it is not checked
   * there.
   */
  required?: boolean | undefined;
  /** Id of the start input. The end input takes `${id}-end`. */
  id?: React.HTMLAttributes<HTMLElement>['id'];
}

/**
 * Raw TimeRangeInput: the two inputs and the popover's wheels without
 * Field/Control wrapping. Use `TimeRangeInput` for the convenience wrapper.
 * Composed in a labeled `Field`, its `role="group"` root points
 * `aria-labelledby` at that `Field`'s label, `inline` too, as the wrapper's
 * does, and each input keeps its own name. An `aria-label` or
 * `aria-labelledby` you give it wins over the label, and an `aria-labelledby`
 * key counts even when undefined, since it is spread over the group's own.
 *
 * @function
 * @param {TimeRangeInputBaseProps} props
 * @returns {JSX.Element}
 */
export const TimeRangeInputBase = forwardRef<
  HTMLInputElement,
  TimeRangeInputBaseProps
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
    position,
    appendToBody = false,
    color,
    size,
    isRounded,
    hourFormat = '24',
    enableSeconds = false,
    incrementHours = 1,
    incrementMinutes = 1,
    incrementSeconds = 1,
    unselectableTimes,
    allowOvernight = false,
    iconLeftName: _iconLeftName,
    clearable = false,
    triggerIcon: triggerIconProp,
    triggerIconName = 'chevron-down',
    labels,
    audioTick = false,
    haptics = false,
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
  // A LocaleProvider around the picker sets its default locale.
  const locale = usePickerLocale(localeProp);
  // Its own language and direction, which its root and a portaled panel
  // carry inside a provider.
  const localeScope = usePickerLocaleScope(localeProp, props.dir);
  const disabled = useFieldsetDisabled(disabledProp);
  // The launcher gives way to the loading spinner of a Control this sits in.
  const controlLoading = useControlLoading();
  const triggerIcon = triggerIconProp ?? !controlLoading;

  // As in TimeInput: `haptics` adds the audio tick only where the runtime
  // can't vibrate, and `audioTick` always wins.
  const hasVibrate =
    typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
  const effectiveAudioTick = audioTick || (haptics && !hasVibrate);

  const t = mergeLabels(labels);
  const resolvedFormat: DateFormatOption =
    format ?? defaultTimeFormat(hourFormat, enableSeconds);
  // The displayed format decides the hour cycle, as in TimeInput.
  const effectiveHourFormat = hourCycleFromFormat(resolvedFormat) ?? hourFormat;

  const [range, setOwnRange] = useControlled<TimeRangeValue>(
    controlledValue,
    defaultValue ?? EMPTY_RANGE
  );
  const [start, end] = range;

  // A value's date before year 1 is out of range, as in the date pickers.
  const lowerBound = useMemo(() => floorMin(min), [min]);

  const [open, setOpenState] = useState(false);
  const [startText, setStartText] = useState(() =>
    start ? formatTime(start, resolvedFormat, locale) : ''
  );
  const [endText, setEndText] = useState(() =>
    end ? formatTime(end, resolvedFormat, locale) : ''
  );
  // Each input shows its end of the range as it changes from outside.
  useEffect(() => {
    setStartText(start ? formatTime(start, resolvedFormat, locale) : '');
  }, [start, resolvedFormat, locale]);
  useEffect(() => {
    setEndText(end ? formatTime(end, resolvedFormat, locale) : '');
  }, [end, resolvedFormat, locale]);

  const containerRef = useRef<HTMLDivElement>(null);
  // The range as the popover opened, which Cancel puts back.
  const rangeAtOpenRef = useRef<TimeRangeValue>(EMPTY_RANGE);
  const reactId = useId();
  const popoverId = id ? `${id}-popover` : `picker-${reactId}`;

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
  // TimeInput's container class too, which places the launcher and sizes a
  // Control's icons around the field.
  const containerClass = usePrefixedClassNames(
    'timerangeinput',
    'daterangeinput',
    'timeinput-container'
  );
  const fieldClass = usePrefixedClassNames('input', 'daterangeinput-field', {
    [`is-${color}`]: !!color,
    [`is-${size}`]: !!size,
    'is-rounded': isRounded,
    'is-disabled': disabled,
  });
  const inputClass = usePrefixedClassNames('daterangeinput-input');
  const separatorClass = usePrefixedClassNames('daterangeinput-separator');
  const triggerClass = usePrefixedClassNames('timeinput-trigger');
  // A panel portaled out of the root says so, since that is where the
  // stylesheet declares the picker's variables a second time.
  const panelClass = usePrefixedClassNames(
    'timeinput-panel',
    'timerangeinput-panel',
    { 'is-portal': appendToBody && !inline }
  );
  const endsClass = usePrefixedClassNames('timerangeinput-ends');
  const endClass = usePrefixedClassNames('timerangeinput-end');
  const headingClass = usePrefixedClassNames('timerangeinput-heading');
  const footerClass = usePrefixedClassNames('timeinput-footer');
  const footerButton = usePrefixedClassNames('button', 'is-small');
  const footerOkClass = usePrefixedClassNames(
    'button',
    'is-small',
    'timeinput-footer-ok'
  );
  const mobileFooterClass = usePrefixedClassNames('timeinput-footer-mobile');
  const mobileFooterResetClass = usePrefixedClassNames(
    'timeinput-footer-reset'
  );
  const mobileFooterDoneClass = usePrefixedClassNames('timeinput-footer-done');

  // What the latest request asked for, so a second request in the same event
  // sees it before React renders. The callbacks fire here rather than in a
  // state updater, which StrictMode calls twice.
  const requestedOpenRef = useRef(false);
  // Which input had focus last, and the one the popover opens on, below.
  const endFocusedRef = useRef(false);
  const [endFocusedLast, setEndFocusedLast] = useState(false);
  const setOpen = useCallback(
    (next: boolean) => {
      if (requestedOpenRef.current === next) return;
      requestedOpenRef.current = next;
      setOpenState(next);
      if (next) {
        rangeAtOpenRef.current = range;
        onOpen?.();
      } else {
        // Focus that moved between the inputs while it was open counts now.
        setEndFocusedLast(endFocusedRef.current);
        onClose?.();
      }
    },
    [onOpen, onClose, range]
  );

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

  // The popover opens with focus on the wheels of the input focused last, so
  // one opened from the end input starts on the end's hours. Only a focus
  // while it is closed counts: one while it is open would move the popover's
  // first focus, and send focus there, out of the input being typed into.
  const handleStartFocus = useCallback(() => {
    noteStartFocus();
    endFocusedRef.current = false;
    if (!open) setEndFocusedLast(false);
  }, [noteStartFocus, open]);
  const handleEndFocus = useCallback(() => {
    noteEndFocus();
    endFocusedRef.current = true;
    if (!open) setEndFocusedLast(true);
  }, [noteEndFocus, open]);

  const commitRange = useCallback(
    (next: TimeRangeValue) => {
      setOwnRange(next);
      onChange?.(next);
    },
    [setOwnRange, onChange]
  );

  // Whether `to` can end a range that starts at `from`: it isn't before it in
  // the day, at the precision the picker shows, unless the range may run
  // over midnight.
  const closesRange = useCallback(
    (from: Date, to: Date) =>
      allowOvernight ||
      timeOfDayCount(to, enableSeconds) >= timeOfDayCount(from, enableSeconds),
    [allowOvernight, enableSeconds]
  );
  const isBlockedTime = useCallback(
    (d: Date) => !!unselectableTimes?.(d),
    [unselectableTimes]
  );
  const isBlockedEnd = useCallback(
    (d: Date) => isBlockedTime(d) || (!!start && !closesRange(start, d)),
    [isBlockedTime, start, closesRange]
  );

  // A new start keeps the end only while the two still make a range, so a
  // start moved past the end clears it, and the end is held in case the
  // start comes back to before it. Kept until the edit settles: the popover
  // closes, focus leaves the start's input or wheels, or the end is set.
  const isStillAllowed = useCallback(
    (d: Date) => isWithin(d, lowerBound, max) && !isBlockedTime(d),
    [lowerBound, max, isBlockedTime]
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
  // A typed start refused as a whole comes back with the end from before it,
  // `endBefore`, where a part typed on the way cleared that.
  const commitStart = useCallback(
    (next: Date | null, endBefore: Date | null = null) => {
      const before = endBefore && isStillAllowed(endBefore) ? endBefore : null;
      const left = endFor(next) ?? before;
      commitRange([next, left]);
      return left;
    },
    [endFor, isStillAllowed, commitRange]
  );
  // Every digit typed into the start commits, so a start passes through
  // values on its way to the one being typed: the first digit of 18 is hour
  // 1. A value that would cost the end waits for the segment's next digit
  // rather than clearing an end the finished start may keep.
  const startCostsEnd = useCallback(
    (d: Date) => !!end && !closesRange(d, end),
    [end, closesRange]
  );
  const commitEnd = useCallback(
    (next: Date | null) => {
      forgetHeldEnd();
      commitRange([start, next]);
    },
    [start, commitRange, forgetHeldEnd]
  );

  // The wheels of an empty end start from the start, on its date, and those
  // of an empty start from today, at the whole minute or second they show.
  const turnWheels = useCallback(
    (
      current: Date | null,
      base: Date | null,
      commit: (d: Date) => void,
      parts: TimeWheelsValue
    ) => {
      const from = current ?? base;
      const next = from
        ? setTimeOfDay(from, parts)
        : setTimeOfDay(new Date(), {
            ...parts,
            seconds: parts.seconds ?? 0,
            milliseconds: 0,
          });
      // The wheels skip a blocked time themselves. This holds for a turn
      // they let through all the same.
      if (!isWithin(next, lowerBound, max) || isBlockedTime(next)) return;
      commit(next);
    },
    [lowerBound, max, isBlockedTime]
  );
  const handleStartWheels = useCallback(
    (parts: TimeWheelsValue) => turnWheels(start, null, commitStart, parts),
    [turnWheels, start, commitStart]
  );
  const handleEndWheels = useCallback(
    (parts: TimeWheelsValue) => turnWheels(end, start, commitEnd, parts),
    [turnWheels, end, start, commitEnd]
  );

  const tryParse = useCallback(
    (s: string): Date | null => {
      const trimmed = s.trim();
      if (!trimmed) return null;
      return parse
        ? parse(trimmed)
        : parseTime(
            trimmed,
            typeof resolvedFormat === 'string'
              ? resolvedFormat
              : DEFAULT_TIME_FORMAT_24
          );
    },
    [parse, resolvedFormat]
  );

  // Typing into an empty end starts from the start, so only what differs
  // needs typing, and the end lands on the start's date.
  const makeEndBase = useCallback(
    () => (start ? new Date(start) : todayAtNoon()),
    [start]
  );
  // Parsed text is a time on today's date. It lands on the date its end
  // has, or an empty end's on the start's, as a typed segment does.
  const parseOnto = useCallback(
    (s: string, day: Date | null): Date | null => {
      const parsed = tryParse(s);
      if (!parsed || !day) return parsed;
      return setTimeOfDay(day, {
        hours: parsed.getHours(),
        minutes: parsed.getMinutes(),
        seconds: parsed.getSeconds(),
        milliseconds: parsed.getMilliseconds(),
      });
    },
    [tryParse]
  );
  const tryParseStart = useCallback(
    (s: string) => parseOnto(s, start),
    [parseOnto, start]
  );
  const tryParseEnd = useCallback(
    (s: string) => parseOnto(s, end ?? start),
    [parseOnto, end, start]
  );

  const shared = {
    format: resolvedFormat,
    formatFn: formatTime,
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
    tryParse: tryParseStart,
    onBlur: forgetHeldEnd,
    text: startText,
    setText: setStartText,
    makeBaseDate: todayAtNoon,
    isBlocked: isBlockedTime,
    isUnfinishedBlocked: startCostsEnd,
    inputRef: startRef,
    containerRef: startRef,
    onFocus: handleStartFocus,
  });
  const {
    inputHandlers: endHandlers,
    dropTyped: dropEnd,
    discardOn: discardEnd,
  } = useSegmentedEntry({
    ...shared,
    value: end,
    commitValue: commitEnd,
    tryParse: tryParseEnd,
    text: endText,
    setText: setEndText,
    makeBaseDate: makeEndBase,
    isBlocked: isBlockedEnd,
    inputRef: endRef,
    containerRef: endRef,
    onFocus: handleEndFocus,
  });

  // A reset of the form puts the range back to `defaultValue` and drops what
  // wasn't committed: typed text, and an end held for a start on its way
  // back. A held range stays as its owner has it.
  useFormReset(
    containerRef,
    () => {
      setStartText(start ? formatTime(start, resolvedFormat, locale) : '');
      setEndText(end ? formatTime(end, resolvedFormat, locale) : '');
      dropStart();
      dropEnd();
      forgetHeldEnd();
      if (controlledValue !== undefined) return;
      const back = defaultValue ?? EMPTY_RANGE;
      if (
        !Object.is(back[0]?.getTime(), start?.getTime()) ||
        !Object.is(back[1]?.getTime(), end?.getTime())
      ) {
        commitRange(back);
      }
    },
    { form }
  );

  const handleClear = () => {
    // The owner may turn the clear down, and the start can then step back.
    forgetHeldEnd();
    discardEnd(() => clearWith(() => commitRange([null, null])));
  };

  const combinedRef = useMergedRef(startRef, ref);

  const handlePopoverClose = useCallback(() => setOpen(false), [setOpen]);

  const isoTime = (d: Date | null): string =>
    d ? toIsoTime(d, enableSeconds) : '';
  const startField = startName ?? (name ? `${name}[start]` : undefined);
  const endField = endName ?? (name ? `${name}[end]` : undefined);
  const hiddenInputs = (
    <>
      {startField && (
        <input
          type="hidden"
          name={startField}
          form={form}
          value={isoTime(start)}
          disabled={disabled}
        />
      )}
      {endField && (
        <input
          type="hidden"
          name={endField}
          form={form}
          value={isoTime(end)}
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

  // Native mobile path: two <input type="time">s, held to the same rules as
  // typing. A change the rules refuse leaves the input showing the range.
  if (useNative) {
    const nativeChange =
      (
        current: Date | null,
        base: Date | null,
        commit: (d: Date | null) => void,
        isBlocked: (d: Date) => boolean
      ) =>
      (e: React.ChangeEvent<HTMLInputElement>) => {
        // An empty value is the end cleared. A time input gives nothing else
        // that doesn't read as a time. The time lands on the date the end
        // has, or an empty end's base, as typing puts it.
        const parsed = fromIsoTime(
          e.target.value,
          current ?? base ?? undefined
        );
        const next = parsed && pickFrom(lowerBound, parsed, enableSeconds);
        if (!next) commit(null);
        else if (isWithin(next, lowerBound, max) && !isBlocked(next)) {
          commit(next);
        }
      };
    const nativeStep = enableSeconds ? incrementSeconds : incrementMinutes * 60;
    // A time input compares times of day, and `min` and `max` are whole
    // dates. So each input takes a bound only while the bound is on the day
    // its own time is on, where the two comparisons agree. On another day
    // the bound would refuse times the picker takes, and fail the form's
    // validity check with them. The handler above holds every change to the
    // whole dates either way.
    const startDay = start ?? new Date();
    const endDay = end ?? start ?? new Date();
    const boundOn = (bound: Date | undefined, day: Date) =>
      bound && isSameDay(bound, day) ? isoTime(bound) : undefined;
    const nativeProps = {
      type: 'time',
      step: nativeStep,
      className: classNames(inputClass, textClasses),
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
            aria-label={t.timeRangeStart}
            value={isoTime(start)}
            onChange={nativeChange(start, null, commitStart, isBlockedTime)}
            onBlur={forgetHeldEnd}
            min={boundOn(min, startDay)}
            max={boundOn(max, startDay)}
          />
          {separator}
          <input
            {...nativeProps}
            ref={endRef}
            id={id ? `${id}-end` : undefined}
            aria-label={t.timeRangeEnd}
            value={isoTime(end)}
            onChange={nativeChange(end, start, commitEnd, isBlockedEnd)}
            min={
              start && !allowOvernight
                ? boundOn(start, endDay)
                : boundOn(min, endDay)
            }
            max={boundOn(max, endDay)}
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
  // The popover panel takes `popoverId`, so what is inside it builds on it.
  const startWheelsId = `${popoverId}-start`;
  const endWheelsId = `${popoverId}-end`;
  const wheelsProps = {
    hourFormat: effectiveHourFormat,
    enableSeconds,
    incrementHours,
    incrementMinutes,
    incrementSeconds,
    color,
    size,
    disabled,
    readOnly,
    labels,
    locale,
    itemHeight: wheelItemHeight,
    audioTick: effectiveAudioTick,
    onCommit: handlePopoverClose,
  };
  const revert = () => {
    commitRange(rangeAtOpenRef.current);
    setOpen(false);
  };

  const panel = (
    <div className={panelClass}>
      <div className={endsClass}>
        {/* Each set of wheels is a group named for its end, so two "hours"
            wheels read as the start's and the end's. */}
        <div
          role="group"
          className={endClass}
          aria-labelledby={`${startWheelsId}-label`}
          data-range-end="start"
          onBlur={e => {
            if (!e.currentTarget.contains(e.relatedTarget)) forgetHeldEnd();
          }}
        >
          <div id={`${startWheelsId}-label`} className={headingClass}>
            {t.timeRangeStart}
          </div>
          <TimeWheels
            {...wheelsProps}
            value={wheelsValue(start)}
            onChange={handleStartWheels}
            unselectableTimes={unselectableTimes}
            // Where a turn lands. With no day to keep that's today.
            day={start ?? undefined}
            id={startWheelsId}
          />
        </div>
        <div
          role="group"
          className={endClass}
          aria-labelledby={`${endWheelsId}-label`}
          data-range-end="end"
        >
          <div id={`${endWheelsId}-label`} className={headingClass}>
            {t.timeRangeEnd}
          </div>
          <TimeWheels
            {...wheelsProps}
            // An empty end's wheels rest on the start, where its range begins.
            value={wheelsValue(end ?? start)}
            onChange={handleEndWheels}
            unselectableTimes={
              unselectableTimes || (start && !allowOvernight)
                ? isBlockedEnd
                : undefined
            }
            day={end ?? start ?? undefined}
            id={endWheelsId}
          />
        </div>
      </div>
      {/* The footer is the popover's. It has no Now button, TimeInput's
          third, since now is one time and the range has two. */}
      {!inline && !isSmallViewport && (
        <Buttons className={footerClass} hasAddons>
          <button
            type="button"
            className={footerOkClass}
            onClick={handlePopoverClose}
          >
            {t.ok}
          </button>
          <button type="button" className={footerButton} onClick={revert}>
            {t.cancel}
          </button>
        </Buttons>
      )}
      {!inline && isSmallViewport && (
        <div className={mobileFooterClass}>
          <button
            type="button"
            className={mobileFooterResetClass}
            onClick={revert}
          >
            {t.reset}
          </button>
          <button
            type="button"
            className={mobileFooterDoneClass}
            aria-label={t.done}
            onClick={handlePopoverClose}
          >
            <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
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
          aria-label={t.timeRangeStart}
          value={startText}
          {...startHandlers}
        />
        {separator}
        <input
          {...comboboxProps}
          ref={endRef}
          id={id ? `${id}-end` : undefined}
          aria-label={t.timeRangeEnd}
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
          aria-label={t.chooseTimeRange}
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
          ariaLabel={t.chooseTimeRange}
          id={popoverId}
          restoreFocusRef={restoreFocusRef}
          initialFocusSelector={
            endFocusedLast ? END_FIRST_WHEEL : START_FIRST_WHEEL
          }
        >
          {panel}
        </PickerPopover>
      )}
      {hiddenInputs}
    </div>
  );
});

TimeRangeInputBase.displayName = 'TimeRangeInputBase';

export default TimeRangeInputBase;
