import {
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
import { useFieldHelperClasses } from '../helpers/useFieldHelperClasses';
import type { DateInputBaseProps } from './DateInputBase';
import {
  DateGranularity,
  PickerLabels,
  mergeLabels,
} from './_pickerInternals/pickerTypes';
import type { DateFormatOption } from './_pickerInternals/formatters';
import {
  DEFAULT_FORMATS,
  toFormValue,
  usePeriodFormat,
} from './_pickerInternals/granularity';
import {
  clampFocus,
  pickedPeriods,
  startOfDay,
  startOfPeriod,
  togglePicked,
  isPickRuledOut,
} from './_pickerInternals/dateUtils';
import { Calendar, CALENDAR_FOCUSED_CELL } from './_pickerInternals/Calendar';
import {
  PickerPresets,
  type PickerPreset,
} from './_pickerInternals/PickerPresets';
import { PickerClear } from './_pickerInternals/PickerClear';
import { PickerPopover } from './_pickerInternals/PickerPopover';
import { useFollowValue } from './_pickerInternals/useFollowValue';
import { useSegmentedEntry } from './_pickerInternals/useSegmentedEntry';
import {
  hasOwnDayNames,
  usePickerFirstDayOfWeek,
  usePickerLocale,
  usePickerLocaleScope,
} from './_pickerInternals/useLocaleDefaults';
import { HiddenValues } from './_selectInternals/ValueTags';
import { useControlLoading } from './controlLoading';
import { useFieldLabelTarget, useFieldsetDisabled } from './FormContext';
import { useAutoLabelledBy } from './useAutoLabelId';
import {
  joinIds,
  splitControlState,
  useFieldMessageId,
} from './useFieldMessage';
import { Icon } from '../elements/Icon';

const NO_DATES: Date[] = [];

// The field holds a list, so nothing typed into it is read as a date.
const noDate = () => null;
const ignore = () => {};
const today = () => startOfDay(new Date());

/**
 * Props for the raw MultiDateInput base. Use the higher-level
 * `MultiDateInput` for Field/Control composition; `MultiDateInputBase` is the
 * field and the popover only. `aria-invalid` and `aria-errormessage`, which
 * report the field's state, go on the `<input>`, and inline, where there is
 * none, on the `<div>`.
 *
 * @helperProps Helper props go on the root `.multidateinput` `<div>`, with
 * `className` and the other attributes, except that the background helpers
 * go on the `<input>`, and the text helpers on both, since Bulma's `.input`
 * sets its own background and font. Inline they all go on the `<div>`.
 *
 * Among the other attributes, `aria-label`, `aria-labelledby` and
 * `aria-describedby` go on the `<div>` too, so they don't name or describe
 * the `<input>`. Name it with `MultiDateInput`'s `label`, with a labeled
 * `Field` around it, or with an `id` and a `<label htmlFor>` of your own.
 * @extraProp {React.FocusEventHandler<HTMLInputElement>} [onFocus] - Called once, as focus comes into the control from outside it, and not as it moves between its parts: the field, its button and the popover, or the inline calendar. With `inline` there's no input, and the event's `currentTarget` is the picker's `<div>`.
 * @extraProp {React.FocusEventHandler<HTMLInputElement>} [onBlur] - Called once, as focus leaves the control as a whole, and not as it moves between its parts: the field, its button and the popover, or the inline calendar. With `inline` there's no input, and the event's `currentTarget` is the picker's `<div>`.
 */
export interface MultiDateInputBaseProps extends Omit<
  DateInputBaseProps,
  | 'value'
  | 'defaultValue'
  | 'onChange'
  | 'granularity'
  | 'format'
  | 'parse'
  | 'editable'
  | 'popover'
  | 'mobileNative'
  | 'autoComplete'
  | 'presets'
> {
  /**
   * Show a clear button in the field while it holds a value. A press empties
   * the picker, calls `onChange` with `[]`, closes the popover and
   * puts focus on the field. It isn't shown while the picker is disabled
   * or read-only, while a `Control` it sits in is loading, or with
   * `inline`. `labels.clear` names it.
   * The button takes its room from the text, since the field grows no wider,
   * so a long value is cut off sooner in a narrow one.
   * @defaultValue false
   */
  clearable?: boolean;
  /**
   * The picked dates when you hold the state, in any order. `[]` is empty. A
   * date given twice counts once. The calendar turns to a date you add
   * later, or once the user has left the calendar if they're in it then.
   */
  value?: Date[] | undefined;
  /**
   * The dates picked to begin with, when the field holds its own state. A
   * reset of the control's form puts the list back to these, and calls
   * `onChange` with it when that changes the list. A `value` you hold is left
   * as it is, and `onChange` isn't called.
   */
  defaultValue?: Date[] | undefined;
  /**
   * Called with the whole new list after each pick, earliest first and each
   * at local midnight. A pick of a date in the list takes it out.
   */
  onChange?: ((dates: Date[]) => void) | undefined;
  /**
   * How many dates can be picked. Once that many are, the others show
   * disabled and can't be picked, though the keys still move through them,
   * until one is taken out. A `value` with more keeps them all. A picked
   * date that `min`, `max` or a disabled-date prop rules out counts too, and
   * can't be taken out here, so leave room for any your `value` starts with.
   */
  maxSelected?: number;
  /**
   * What the calendar shows and what a pick takes, as on `DateInput`: a day,
   * a whole week, a month, a quarter or a year. The list holds the first day
   * of each period, and for a week the day it starts on by `firstDayOfWeek`.
   * `min`, `max`, `shouldDisableDate` and `unselectableDates` judge whole
   * periods, so one can be picked while any day in it can.
   * @defaultValue 'day'
   */
  granularity?: DateGranularity;
  /**
   * How the field writes each date: a token string or
   * `Intl.DateTimeFormat` options. Defaults to `'YYYY-MM-DD'`, or to
   * `'YYYY-MM'` / `'YYYY-Q'` / `'YYYY'` when `granularity` is `'month'` /
   * `'quarter'` / `'year'`, where `Q` writes the quarter with its letter,
   * `Q3`, from `labels.quarter`. `labels.dateSeparator` goes between the
   * dates, so change that too for a format that has commas of its own.
   * @defaultValue 'YYYY-MM-DD'
   */
  format?: DateFormatOption;
  /**
   * Earliest date that can be picked, whatever its time of day, so
   * `new Date()` allows today. One before year 1, or none, counts as the
   * start of year 1.
   */
  min?: Date | undefined;
  /** Latest date that can be picked. */
  max?: Date | undefined;
  /**
   * Disable the field, or an `inline` calendar's days and header buttons.
   * The dates aren't submitted with a form then, `inline` or not.
   */
  disabled?: boolean | undefined;
  /**
   * Keep the popover closed, so the dates can be read but not changed. An
   * `inline` calendar still moves through the dates by key and by its header,
   * but a click, Enter or Space picks nothing. The dates still submit.
   */
  readOnly?: boolean | undefined;
  /** What the field shows while nothing is picked. */
  placeholder?: string | undefined;
  /**
   * Open the popover when focus arrives in the field. Focus that a closing
   * popover hands back to the field leaves it closed. With it off, the
   * launcher or ArrowDown opens it.
   */
  openOnFocus?: boolean;
  /**
   * Close the popover after each pick. Off by default, unlike on
   * `DateInput`, so several dates can be picked in one go.
   */
  closeOnSelect?: boolean;
  /**
   * Ready-made lists of dates to pick from a list of buttons, such as "Every
   * Monday this month". A click takes the place of what is picked rather than
   * adding to it: it goes through `onChange` and follows `closeOnSelect`.
   * `[]` clears the field. One with a date the calendar can't pick, or more
   * than `maxSelected`, counted by period, is disabled. They sit in the popover, or beside
   * an `inline` calendar, and above it on a narrow screen. Give `value` a
   * function for dates that move, so they're worked out on the click.
   */
  presets?: PickerPreset<Date[]>[];
  /**
   * Bulma color modifier for the field, also carried by the calendar, where
   * it colors the picked dates. Forced colors (Windows' contrast themes)
   * replaces the fill, so there they are drawn in the system's highlight
   * colors instead, whatever the color, which needs bestax's CSS.
   */
  color?:
    'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger' | undefined;
  /** Rules dates out, such as weekends. They show disabled and can't be picked. */
  shouldDisableDate?: (d: Date) => boolean;
  /** Dates that can't be picked, matched by calendar day. Merged with `shouldDisableDate`. */
  unselectableDates?: Date[];
  /**
   * Optional translatable string overrides. `chooseDates` names the launcher
   * and the popover, `dateSeparator` goes between the dates in the field, and
   * `selectedDates` goes before how many are picked, which a screen reader
   * hears after each pick.
   */
  labels?: PickerLabels;
  /**
   * Form field name. One hidden input per date submits it, all under this
   * name, as `YYYY-MM-DD`, or as `YYYY-MM` / `YYYY` when `granularity` is
   * `'month'` / `'year'`. Read them with `FormData`'s `getAll`. With nothing
   * picked the form gets no entry.
   */
  name?: string | undefined;
  /** Form id the field and its hidden inputs belong to. */
  form?: string | undefined;
  /**
   * A date is needed: the browser won't submit the form while none is
   * picked, and points its message at the field. An `inline` calendar has no
   * field, so it is not checked there.
   */
  required?: boolean | undefined;
}

/**
 * Raw MultiDateInput: the field and the popover calendar without
 * Field/Control wrapping. Use `MultiDateInput` for the convenience wrapper.
 *
 * @function
 * @param {MultiDateInputBaseProps} props
 * @returns {JSX.Element}
 */
export const MultiDateInputBase = forwardRef<
  HTMLInputElement,
  MultiDateInputBaseProps
>((props, ref) => {
  const {
    value: controlledValue,
    defaultValue,
    onChange,
    maxSelected,
    onOpen,
    onClose,
    min,
    max,
    disabled: disabledProp,
    readOnly,
    placeholder,
    granularity = 'day',
    format,
    locale: localeProp,
    inline = false,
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
    className,
    name,
    form,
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
  // Inline there is no input to name, so nothing takes a Field's id.
  const id = useFieldLabelTarget(idProp, !inline);
  // The launcher gives way to the loading spinner of a Control this sits in.
  const controlLoading = useControlLoading();
  const triggerIcon = triggerIconProp ?? !controlLoading;

  const t = mergeLabels(labels);
  const resolvedFormat = format ?? DEFAULT_FORMATS[granularity];

  const [presetPicks, setPresetPicks] = useState(0);
  const [held, setHeld] = useControlled<Date[]>(
    controlledValue,
    defaultValue ?? NO_DATES
  );
  const dates = useMemo(
    () => pickedPeriods(held, granularity, firstDayOfWeek),
    [held, granularity, firstDayOfWeek]
  );
  const { formatValue } = usePeriodFormat(granularity, t.quarter);
  const text = dates
    .map(d => formatValue(d, resolvedFormat, locale))
    .join(t.dateSeparator);

  // The day the keys move from, with no time of day, which would put the last
  // day of `max` past it.
  const reachable = (d: Date) =>
    startOfDay(clampFocus(d, min, max, granularity, firstDayOfWeek));
  // It starts on the first date itself rather than its period's first day,
  // which for a week can be in the month before.
  const [focusedDate, setFocusedDate] = useState<Date>(() =>
    reachable(pickedPeriods(held)[0] ?? new Date())
  );
  // Bounds that change after mount pull the focused date back inside them.
  // A date already inside them stays the same Date, so bounds written inline
  // cost no extra render.
  useEffect(() => {
    setFocusedDate(prev => {
      const next = reachable(prev);
      return next.getTime() === prev.getTime() ? prev : next;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `reachable` reads these
  }, [min, max, granularity, firstDayOfWeek]);

  const [open, setOpenState] = useState(false);
  // What the latest request asked for, so a second request in the same event
  // sees it before React renders. The callbacks fire here rather than in a
  // state updater, which StrictMode calls twice.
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
  const handlePopoverClose = useCallback(() => setOpen(false), [setOpen]);

  const containerRef = useRef<HTMLDivElement>(null);
  // The calendar turns to a date the user didn't pick, as a preset turns it.
  const { noteOwn, noteReset } = useFollowValue({
    // Each date itself, since its period can start in the month before.
    dates: pickedPeriods(held),
    unitOf: d => startOfPeriod(d, granularity, firstDayOfWeek),
    inline,
    open,
    containerRef,
    turnTo: date => {
      setFocusedDate(reachable(date));
      setPresetPicks(n => n + 1);
    },
  });

  // Enter hands over the focused date, which can carry a time of day.
  const handleSelect = useCallback(
    (picked: Date) => {
      const next = togglePicked(dates, startOfDay(picked));
      noteOwn(next);
      setHeld(next);
      onChange?.(next);
      if (closeOnSelect) setOpen(false);
    },
    [dates, noteOwn, setHeld, onChange, closeOnSelect, setOpen]
  );

  const inputRef = useRef<HTMLInputElement>(null);
  const combinedRef = useMergedRef(inputRef, ref);
  const reactId = useId();
  const popoverId = id ? `${id}-popover` : `picker-${reactId}`;

  // The picker-only field's handlers, `editable` off: focus, a click and the
  // keys open and close the popover, and no text is read.
  const { inputHandlers, clearWith } = useSegmentedEntry({
    format: resolvedFormat,
    value: null,
    commitValue: ignore,
    formatFn: formatValue,
    tryParse: noDate,
    text,
    setText: ignore,
    makeBaseDate: today,
    disabled,
    readOnly,
    editable: false,
    openOnFocus,
    closeOnSelect,
    isOpen: open,
    setOpen,
    inputRef,
    containerRef,
    onClick,
    onKeyDown,
  });
  const handleClear = () =>
    clearWith(() => {
      noteOwn([]);
      setHeld([]);
      onChange?.([]);
    });

  // A reset of the form puts the list back to `defaultValue`, as a pick would
  // report it. A held list stays as its owner has it.
  useFormReset(
    containerRef,
    () => {
      if (controlledValue !== undefined) return;
      const back = pickedPeriods(
        defaultValue ?? NO_DATES,
        granularity,
        firstDayOfWeek
      );
      const unchanged =
        back.length === dates.length &&
        back.every((d, i) => d.getTime() === dates[i]?.getTime());
      if (unchanged) return;
      setHeld(back);
      noteReset(pickedPeriods(defaultValue ?? NO_DATES));
      onChange?.(back);
    },
    { form }
  );
  // The field, its button and the popover are one control, wherever the
  // popover renders: the caller hears focus enter and leave the whole.
  const focusWithin = useFocusWithin<HTMLElement>(onFocus, onBlur, {
    portaledId: popoverId,
    // The field, which inline has none of.
    target: inputRef,
    currentTarget: inputRef,
  });

  // The input takes `aria-invalid` and `aria-errormessage`, which report its
  // state, and the root the rest (#2002). Inline, with no input, the root
  // keeps them.
  const { control: controlState, rest: rootRest } = splitControlState(rest);
  const {
    bulmaHelperClasses,
    backgroundClasses,
    textClasses,
    otherClasses,
    rest: cleanRest,
  } = useFieldHelperClasses(rootRest);
  // Inline the picker is a group when something names it: a labeled Field
  // around it, or an `aria-label` or `aria-labelledby` you give it.
  const { ariaLabelledBy, named } = useAutoLabelledBy({
    label: undefined,
    rendersLabel: false,
    callerProps: rest,
  });
  const messageId = useFieldMessageId();

  const containerClass = usePrefixedClassNames(
    'multidateinput',
    'dateinput-container'
  );
  const inputClass = usePrefixedClassNames('input', {
    [`is-${color}`]: !!color,
    [`is-${size}`]: !!size,
    'is-rounded': isRounded,
  });
  const triggerClass = usePrefixedClassNames('dateinput-trigger');

  // A preset is the whole list, each date judged as its cell is.
  const isPresetRuledOut = (list: Date[]) =>
    pickedPeriods(list, granularity, firstDayOfWeek).length >
      (maxSelected ?? Infinity) ||
    list.some(d =>
      isPickRuledOut(
        d,
        granularity,
        { min, max, shouldDisableDate, unselectableDates },
        firstDayOfWeek
      )
    );
  const handlePreset = (list: Date[]) => {
    setPresetPicks(n => n + 1);
    const next = pickedPeriods(list, granularity, firstDayOfWeek);
    noteOwn(next);
    setHeld(next);
    if (next.length) setFocusedDate(reachable(pickedPeriods(list)[0]));
    onChange?.(next);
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
        values={dates}
        maxSelected={maxSelected}
        onSelect={handleSelect}
        focusedDate={focusedDate}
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
    </PickerPresets>
  );

  const hiddenInputs = (
    <HiddenValues
      name={name}
      values={dates.map(d => toFormValue(d, granularity))}
      form={form}
      disabled={disabled}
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
          'aria-describedby': joinIds(cleanRest['aria-describedby'], messageId),
        })}
        {...controlState}
        ref={containerRef}
        className={classNames(containerClass, bulmaHelperClasses, className)}
      >
        {calendar}
        {hiddenInputs}
      </div>
    );
  }

  const canOpen = !disabled && !readOnly;
  // A browser doesn't hold a read-only input to `required`, so a required
  // field isn't one. It still takes no text: a change is dropped, and
  // `inputMode` keeps an on-screen keyboard away.
  const takesFocusAsText = !!required && canOpen;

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
        autoComplete="off"
        aria-describedby={messageId}
        {...controlState}
        className={classNames(inputClass, textClasses, backgroundClasses)}
        value={text}
        placeholder={placeholder}
        disabled={disabled}
        readOnly={!takesFocusAsText}
        inputMode={takesFocusAsText ? 'none' : undefined}
        aria-readonly={takesFocusAsText || undefined}
        form={form}
        required={required}
        id={id}
        {...inputHandlers}
      />
      <PickerClear
        clearable={clearable}
        hasValue={dates.length > 0}
        disabled={disabled}
        readOnly={readOnly}
        label={t.clear}
        size={size}
        onClear={handleClear}
      />
      {triggerIcon && (
        <button
          type="button"
          className={triggerClass}
          // Disabled whenever the popover can't open, so a click can.
          onClick={() => setOpen(!open)}
          disabled={!canOpen}
          aria-label={t.chooseDates}
          aria-haspopup="dialog"
          aria-controls={popoverId}
          aria-expanded={open}
          tabIndex={canOpen ? 0 : -1}
        >
          <Icon name={triggerIconName} size={size} />
        </button>
      )}
      <PickerPopover
        localeScope={localeScope.panel}
        isOpen={open}
        onClose={handlePopoverClose}
        anchorRef={containerRef}
        position={position}
        appendToBody={appendToBody}
        ariaLabel={t.chooseDates}
        id={popoverId}
        restoreFocusRef={inputRef}
        initialFocusSelector={CALENDAR_FOCUSED_CELL}
      >
        {calendar}
      </PickerPopover>
      {hiddenInputs}
    </div>
  );
});

MultiDateInputBase.displayName = 'MultiDateInputBase';

export default MultiDateInputBase;
