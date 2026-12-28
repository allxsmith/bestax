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
  PickerLabels,
  mergeLabels,
} from './_pickerInternals/pickerTypes';
import {
  defaultTimeFormat,
  formatTime,
  hourCycleFromFormat,
  parseTime,
  DateFormatOption,
  DEFAULT_TIME_FORMAT_24,
} from './_pickerInternals/formatters';
import {
  setTimeOfDay,
  floorMin,
  isWithin,
  snapTimeToIncrement,
} from './_pickerInternals/dateUtils';
import { fromIsoTime, toIsoTime } from './_pickerInternals/isoTime';
import { TimeWheels } from './_pickerInternals/TimeWheels';
import { PickerClear } from './_pickerInternals/PickerClear';
import { PickerPopover } from './_pickerInternals/PickerPopover';
import { useNativeMobilePicker } from './_pickerInternals/useNativeMobilePicker';
import { useSegmentedEntry } from './_pickerInternals/useSegmentedEntry';
import {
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
import { Buttons } from '../elements/Buttons';

/**
 * Props for the raw TimeInput base. Use the higher-level `TimeInput` for
 * Field/Control composition; `TimeInputBase` is the input + popover only.
 * `aria-invalid` and `aria-errormessage`, which report the input's state,
 * go on the `<input>`, and inline, where there is none, on the `<div>`.
 * `autoComplete` goes on the `<input>` too, the text field's `off` unless
 * you give one, and inline nowhere.
 *
 * @helperProps Helper props go on the `.timeinput-container` `<div>`, with
 * `className` and the other attributes, except that the background helpers
 * go on the `<input>`, and the text helpers on both, since Bulma's `.input`
 * sets its own background and font, and the popover inside the `<div>`
 * takes the text ones. Inline they all go on the `<div>`, and on the native
 * mobile input, on the `<input>`.
 *
 * Among the other attributes, `aria-label`, `aria-labelledby` and
 * `aria-describedby` go on the `<div>` too, so they don't name or describe
 * the `<input>`, except the native one `mobileNative` renders. Name it with
 * `TimeInput`'s `label`; with a labeled `Field` that isn't `grouped` or
 * `hasAddons`, if you give it no `id`; or with an `id` and a
 * `<label htmlFor>` of your own. Describe it with `TimeInput`'s `message`:
 * `TimeInputBase` on its own has no way to describe it. Inline there is no
 * `<input>` to name.
 * @extraProp {React.FocusEventHandler<HTMLInputElement>} [onFocus] - Called once, as focus comes into the control from outside it, and not as it moves between its parts: the field, its button and the popover, or the inline wheels. With `inline` there's no input, and the event's `currentTarget` is the picker's `<div>`.
 * @extraProp {React.FocusEventHandler<HTMLInputElement>} [onBlur] - Called once, as focus leaves the control as a whole, and not as it moves between its parts: the field, its button and the popover, or the inline wheels. With `inline` there's no input, and the event's `currentTarget` is the picker's `<div>`.
 */
export interface TimeInputBaseProps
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
   * Controlled selected time (date portion is preserved). A typed change you
   * turn down, by leaving `value` as it was, stays on show while the user is
   * in the field, and the field shows `value` again once they leave it.
   * That happens after `onBlur` has run, so in a blur handler
   * `event.target.value` is still the typed text. Go by the `value` you hold
   * there.
   */
  value?: Date | null | undefined;
  /**
   * Initial value for uncontrolled usage. A reset of the control's form puts
   * the value back to this, and calls `onChange` with it when that changes the
   * value. A `value` you hold is left as it is, and `onChange` isn't called.
   */
  defaultValue?: Date | null | undefined;
  /**
   * Fired when the value changes. Typing with a token `format` commits on
   * each key, and in an empty field it starts from noon today: hours typed
   * and left are a whole value, on the hour.
   */
  onChange?: ((d: Date | null) => void) | undefined;
  /** Fired when the popover opens. */
  onOpen?: () => void;
  /** Fired when the popover closes. */
  onClose?: () => void;
  /**
   * Earliest selectable time. A `min` before year 1 is raised to midnight on
   * 1 January of year 1, and a `value` dated before then is out of range, so
   * the wheels and typing change nothing on it, as in the date pickers.
   */
  min?: Date | undefined;
  /** Latest selectable time. */
  max?: Date | undefined;
  /**
   * Disable the input. An `inline` picker's wheels leave the tab order and
   * carry `aria-disabled`, and nothing turns them.
   */
  disabled?: boolean | undefined;
  /**
   * Make the input read-only. An `inline` picker's wheels keep their tab
   * stops and carry `aria-readonly`, but no key, scroll, drag or click turns
   * them, so the time can't change.
   */
  readOnly?: boolean | undefined;
  /** Placeholder text for the input. */
  placeholder?: string | undefined;
  /**
   * Token format string or `Intl.DateTimeFormat` options.
   * @defaultValue (see below)
   */
  format?: DateFormatOption;
  /**
   * Custom parser. Enter and leaving the field call it only if the user
   * changed the text, so focus passing through commits nothing and the value
   * keeps what the format leaves out, such as seconds and the date.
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
   * Render the spinner inline (no popover).
   * Inline, the root is a `role="group"` when something names it: a labeled
   * `Field` around it that isn't `grouped` or `hasAddons` and has no
   * `labelProps.htmlFor`, or an `aria-label` or `aria-labelledby` you give
   * it. The `message` of a wrapper around it describes it then.
   */
  inline?: boolean;
  /** Use `<input type="time">` on coarse-pointer + small-viewport devices. */
  mobileNative?: boolean | 'auto';
  /** Allow segmented keyboard typing in the input (type the time directly, auto-advancing across segments). `false` makes the field picker-only. */
  editable?: boolean;
  /** Whether the spinner popover exists. `false` makes the field input-only (segmented typing, no popover). */
  popover?: boolean | undefined;
  /**
   * Open the popover when the input is focused. Focus that a closing popover
   * hands back to the input leaves it closed. Dismissing it commits nothing:
   * an empty field stays empty, and leaving afterwards commits only what was
   * typed since. With it off, the launcher or Alt+ArrowDown opens it.
   */
  openOnFocus?: boolean;
  /** Close the popover after a time is selected (off by default). */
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
   * such as a `Modal`, else `document.body`. On a narrow screen
   * an in-place popover spans the bottom of the viewport, while a portaled
   * one stays on its `position` corner.
   */
  appendToBody?: boolean;
  /**
   * Bulma color modifier for the input, also carried by the wheels, where it
   * colors the selection band. A focused wheel's keyboard focus ring is drawn
   * inside the band in the color's `-invert`, like the selected value, so it
   * shows on the fill. Unset, the wheels use
   * `--bulma-timeinput-wheel-selected-bg`, which defaults to `primary`.
   * Forced colors (Windows' contrast themes) replaces the band, so there it's
   * drawn in the system's highlight color instead, with the ring in the color
   * made to read on it, or in its color for a disabled control while the
   * picker is disabled, whatever the color, which needs bestax's CSS.
   */
  color?:
    'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger' | undefined;
  /** Size variant. */
  size?: 'small' | 'medium' | 'large' | undefined;
  /** Render the input with rounded corners. */
  isRounded?: boolean;
  /** Hour format. `'12'` adds an AM/PM column to the wheels. */
  hourFormat?: HourFormat;
  /** Show a seconds column. Note: iOS Safari's native time picker UI does not include a seconds wheel; pass `mobileNative={false}` if you need one on iOS. */
  enableSeconds?: boolean;
  /** Hour step for the spinner. */
  incrementHours?: number;
  /** Minute step. Combine with `min`/`max` for slot-style pickers. */
  incrementMinutes?: number;
  /** Second step. Default `1`. */
  incrementSeconds?: number;
  /**
   * Predicate returning `true` for times that should be skipped. Blocked
   * times are also rejected during manual typing. The wheels ask it about
   * each time on the value's date, or on today's with no value.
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
  /**
   * Optional translatable string overrides. In a 12-hour picker, `ampm`
   * names the AM/PM column, `'AM/PM'` by default.
   */
  labels?: PickerLabels;
  /** Play a short audible click on each wheel-item crossing. Substitute for haptic feedback on iOS Safari (which has no web haptic API as of May 2026); on Android, `navigator.vibrate(5)` fires automatically regardless. */
  audioTick?: boolean;
  /** Auto-route platform-appropriate feedback: vibrate on Android (already happening), audio thunk on iOS (where vibrate is unavailable). One switch instead of platform-sniffing on the consumer side. `audioTick={true}` always wins. */
  haptics?: boolean;
}

/**
 * Raw TimeInput — input + popover spinner without Field/Control wrapping.
 * Use `TimeInput` for the convenience wrapper.
 *
 * @function
 * @param {TimeInputBaseProps} props
 * @returns {JSX.Element}
 */
export const TimeInputBase = forwardRef<HTMLInputElement, TimeInputBaseProps>(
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
      hourFormat = '24',
      enableSeconds = false,
      incrementHours = 1,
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
      labels,
      audioTick = false,
      haptics = false,
      ...rest
    } = props;
    // A LocaleProvider around the picker sets its default locale.
    const locale = usePickerLocale(localeProp);
    // Its own language and direction, which its root and a portaled panel
    // carry inside a provider.
    const localeScope = usePickerLocaleScope(localeProp, props.dir);
    const disabled = useFieldsetDisabled(disabledProp);
    // Inside a labeled Field the input takes the id the label points at
    // when the caller set none, as InputBase does, and the popover's ids
    // follow it. Inline there is no input to name, so nothing takes the
    // Field's id or builds on it.
    const id = useFieldLabelTarget(idProp, !inline);
    // The launcher gives way to the loading spinner of a Control this sits in.
    const controlLoading = useControlLoading();
    const triggerIcon = triggerIconProp ?? !controlLoading;

    // Platform-appropriate feedback routing: when `haptics` is opted in and
    // the runtime has no Vibration API (notably iOS Safari), enable the
    // audio thunk so the user still gets *some* tactile cue. When vibrate
    // is available (Android Chrome etc.), the existing unconditional
    // `navigator.vibrate(5)` carries the haptic — no audio added unless
    // the consumer explicitly set `audioTick`. `audioTick` always wins.
    const hasVibrate =
      typeof navigator !== 'undefined' &&
      typeof navigator.vibrate === 'function';
    const effectiveAudioTick = audioTick || (haptics && !hasVibrate);
    const t = mergeLabels(labels);

    const [value, setOwnValue] = useControlled<Date | null>(
      controlledValue,
      defaultValue ?? null
    );

    const defaultFormat: DateFormatOption =
      format ?? defaultTimeFormat(hourFormat, enableSeconds);

    // The displayed format is the source of truth for the hour cycle: an
    // explicit 12-hour `format` must drive a 12-hour wheel even when
    // `hourFormat` was left at its default. Fall back to the raw prop only when
    // the cycle can't be read from the format (an Intl-options object, or no
    // hour token).
    const effectiveHourFormat =
      hourCycleFromFormat(defaultFormat) ?? hourFormat;

    const [open, setOpenState] = useState(false);
    const [text, setText] = useState<string>(
      value ? formatTime(value, defaultFormat, locale) : ''
    );

    const inputRef = useRef<HTMLInputElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    // Snapshot of value at the moment the popover opens, used by Cancel.
    const valueAtOpenRef = useRef<Date | null>(null);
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

    const { shouldUseNative, isSmallViewport } = useNativeMobilePicker({
      force: mobileNative === 'auto' ? undefined : mobileNative,
    });
    const useNative = !inline && shouldUseNative;
    const wheelItemHeight = isSmallViewport ? 40 : 32;

    const inputClass = usePrefixedClassNames('input', {
      [`is-${color}`]: !!color,
      [`is-${size}`]: !!size,
      'is-rounded': isRounded,
    });
    const containerClass = usePrefixedClassNames('timeinput-container');
    const triggerClass = usePrefixedClassNames('timeinput-trigger');
    const panelClass = usePrefixedClassNames('timeinput-panel');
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
    const mobileFooterDoneClass = usePrefixedClassNames(
      'timeinput-footer-done'
    );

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
      setText(value ? formatTime(value, defaultFormat, locale) : '');
    }, [value, defaultFormat, locale]);

    // A value's date before year 1 is out of range, as in the date pickers.
    const lowerBound = useMemo(() => floorMin(min), [min]);

    const commitValue = useCallback(
      (next: Date | null) => {
        setOwnValue(next);
        onChange?.(next);
      },
      [setOwnValue, onChange]
    );

    // A reset of the form puts the value back to `defaultValue` and drops text
    // that was typed and not committed. A held value stays as its owner has it.
    useFormReset(
      containerRef,
      () => {
        setText(value ? formatTime(value, defaultFormat, locale) : '');
        dropTyped();
        if (controlledValue !== undefined) return;
        const back = defaultValue ?? null;
        if (!Object.is(back?.getTime(), value?.getTime())) {
          commitValue(back);
        }
      },
      { otherRef: inputRef, form }
    );

    // An empty field starts from today, at the whole minute or second the
    // wheels show.
    const handleSpinnerChange = useCallback(
      (parts: { hours: number; minutes: number; seconds?: number }) => {
        const next = value
          ? setTimeOfDay(value, parts)
          : setTimeOfDay(new Date(), {
              ...parts,
              seconds: parts.seconds ?? 0,
              milliseconds: 0,
            });
        // The wheels skip a blocked time themselves. This holds for a turn
        // they let through all the same.
        if (!isWithin(next, lowerBound, max) || unselectableTimes?.(next)) {
          return;
        }
        commitValue(next);
      },
      [value, lowerBound, max, unselectableTimes, commitValue]
    );

    const tryParse = useCallback(
      (s: string): Date | null => {
        const trimmed = s.trim();
        if (!trimmed) return null;
        const fmt = typeof format === 'string' ? format : undefined;
        return parse
          ? parse(trimmed)
          : parseTime(
              trimmed,
              fmt ??
                (typeof defaultFormat === 'string'
                  ? defaultFormat
                  : DEFAULT_TIME_FORMAT_24)
            );
      },
      [parse, format, defaultFormat]
    );

    // The Date the user edits when starting without a current value. Noon so
    // the 12h / 24h hour calculations are unambiguous.
    const makeBaseDate = useCallback((): Date => {
      const d = new Date();
      d.setHours(12, 0, 0, 0);
      return d;
    }, []);

    const canOpen = !!popover && !disabled && !readOnly;
    // A browser leaves a read-only input out of constraint validation, so a
    // required non-editable field drops native readOnly while staying
    // non-typeable with aria-readonly and inputMode="none" (#3349). Only when
    // the picker can open, so popover={false} never blocks a form for good.
    const takesFocusAsText = !editable && !!required && canOpen;
    const inputReadOnlyAttr = !takesFocusAsText && (!!readOnly || !editable);

    const { inputHandlers, leave, dropTyped, clearWith } = useSegmentedEntry({
      format: defaultFormat,
      value,
      commitValue,
      formatFn: formatTime,
      tryParse,
      text,
      setText,
      makeBaseDate,
      locale,
      min: lowerBound,
      max,
      isBlocked: unselectableTimes,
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
      const nativeStep = enableSeconds
        ? incrementSeconds
        : incrementMinutes * 60;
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
          type="time"
          step={nativeStep}
          className={classNames(inputClass, bulmaHelperClasses, className)}
          value={value ? toIsoTime(value, enableSeconds) : ''}
          onChange={e => {
            const parsed = e.target.value ? fromIsoTime(e.target.value) : null;
            commitValue(parsed);
          }}
          min={min ? toIsoTime(min, enableSeconds) : undefined}
          max={max ? toIsoTime(max, enableSeconds) : undefined}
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

    const panel = (
      <div className={panelClass}>
        <TimeWheels
          value={spinnerValue}
          onChange={handleSpinnerChange}
          hourFormat={effectiveHourFormat}
          enableSeconds={enableSeconds}
          incrementHours={incrementHours}
          incrementMinutes={incrementMinutes}
          incrementSeconds={incrementSeconds}
          unselectableTimes={unselectableTimes}
          // Where a turn lands. With no value that's today, the default.
          day={value ?? undefined}
          color={color}
          size={size}
          disabled={disabled}
          readOnly={readOnly}
          // The popover panel takes `popoverId`, so the wheels inside it take
          // one of their own. Inline there is no panel, and the wheels keep
          // the id they released with.
          id={inline ? popoverId : `${popoverId}-time`}
          labels={labels}
          locale={locale}
          itemHeight={wheelItemHeight}
          audioTick={effectiveAudioTick}
          onCommit={() => setOpen(false)}
        />
        {/* Footer is popover-only. Desktop gets the OK / Now / Cancel triad;
            mobile drops to an iOS-style "Reset / ✓" pair to match the OS
            picker's footer affordances and free up vertical space on small
            screens. */}
        {!inline && !isSmallViewport && (
          <Buttons className={footerClass} hasAddons>
            <button
              type="button"
              className={footerOkClass}
              onClick={() => setOpen(false)}
            >
              {t.ok}
            </button>
            <button
              type="button"
              className={footerButton}
              onClick={() => {
                commitValue(
                  snapTimeToIncrement(new Date(), {
                    incrementHours,
                    incrementMinutes,
                    incrementSeconds,
                    enableSeconds,
                  })
                );
                setOpen(false);
              }}
            >
              {t.now}
            </button>
            <button
              type="button"
              className={footerButton}
              onClick={() => {
                commitValue(valueAtOpenRef.current);
                setOpen(false);
              }}
            >
              {t.cancel}
            </button>
          </Buttons>
        )}
        {!inline && isSmallViewport && (
          <div className={mobileFooterClass}>
            <button
              type="button"
              className={mobileFooterResetClass}
              onClick={() => {
                commitValue(valueAtOpenRef.current);
                setOpen(false);
              }}
            >
              {t.reset}
            </button>
            <button
              type="button"
              className={mobileFooterDoneClass}
              aria-label={t.done}
              onClick={() => setOpen(false)}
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
          {panel}
          {name && (
            <input
              type="hidden"
              name={name}
              form={form}
              value={value ? toIsoTime(value, enableSeconds) : ''}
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
            aria-label={t.chooseTime}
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
            ariaLabel={t.chooseTime}
            id={popoverId}
            restoreFocusRef={inputRef}
          >
            {panel}
          </PickerPopover>
        )}
      </div>
    );
  }
);

TimeInputBase.displayName = 'TimeInputBase';

export default TimeInputBase;
