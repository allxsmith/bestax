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
import { BulmaClassesProps } from '../helpers/useBulmaClasses';
import { useFieldHelperClasses } from '../helpers/useFieldHelperClasses';
import {
  DateGranularity,
  DateRangeValue,
  DayOfWeek,
  PickerLabels,
  PickerPosition,
  mergeLabels,
} from './_pickerInternals/pickerTypes';
import {
  DateFormatOption,
  fromIsoValue,
  parseDate,
  toIsoValue,
} from './_pickerInternals/formatters';
import {
  DEFAULT_FORMATS,
  SKIPPED_SEGMENTS,
  toFormValue,
  useNativeInputType,
  usePeriodFormat,
  usePeriodStart,
} from './_pickerInternals/granularity';
import {
  canCloseRange,
  clampDate,
  clampFocus,
  endOfPeriod,
  floorMin,
  isDayUnselectable,
  isPeriodUnselectable,
  isWithin,
  startOfDay,
  startOfPeriod,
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

export type { DateRangeValue };

const EMPTY_RANGE: DateRangeValue = [null, null];

/**
 * Props for the raw DateRangeInput base. Use the higher-level
 * `DateRangeInput` for Field/Control composition; `DateRangeInputBase` is the
 * two inputs and the popover only. `aria-invalid` and `aria-errormessage`,
 * which report the inputs' state, go on both `<input>`s, so they mark the
 * range as a whole, and inline, where there are none, on the root.
 *
 * @helperProps Helper props go on the root `.daterangeinput` `<div>`, with
 * `className` and the other attributes, except that the background helpers
 * go on the `.input` `<div>` that draws the field around the two `<input>`s,
 * since Bulma's `.input` sets its own background. The text helpers go on the
 * root and on both `<input>`s too, which take no alignment or case from
 * around them. Inline they all go on the root.
 * @extraProp {React.FocusEventHandler<HTMLDivElement>} [onFocus] - Called once, as focus comes into the control from outside it, and not as it moves between its parts: both inputs, the button and the popover, or the inline calendar.
 * @extraProp {React.FocusEventHandler<HTMLDivElement>} [onBlur] - Called once, as focus leaves the control as a whole, and not as it moves between its parts: both inputs, the button and the popover, or the inline calendar.
 */
export interface DateRangeInputBaseProps
  extends
    Omit<
      React.HTMLAttributes<HTMLDivElement>,
      'defaultValue' | 'onChange' | 'color' | 'placeholder' | 'popover'
    >,
    Omit<BulmaClassesProps, 'color'> {
  /**
   * Controlled range, start first. Either end may be `null`, and `[null,
   * null]` is empty. With `granularity`, an end anywhere in a week, month,
   * quarter or year reads as that period. A typed change you turn down, by
   * leaving `value` as it was, stays on show while the user is in that input,
   * and the input shows its end of `value` again once they leave it. Moving
   * to the other input counts as leaving it, though that isn't a blur of the
   * range. When focus leaves the range from an input, the text is put right
   * after `onBlur` has run, so the input still holds the typed text in a blur
   * handler. Go by the `value` you hold there. The calendar turns to an end
   * of the range you set later, or once the user has left the calendar if
   * they're in it then.
   */
  value?: DateRangeValue | undefined;
  /**
   * Initial range for uncontrolled usage. A reset of the control's form puts
   * the value back to this, and calls `onChange` with it when that changes the
   * value. A `value` you hold is left as it is, and `onChange` isn't called.
   */
  defaultValue?: DateRangeValue | undefined;
  /**
   * Fired when the range changes, with the start first. Typing commits one
   * end at a time, so a range half typed arrives as `[start, null]`. The
   * calendar commits only a finished range: its first pick marks the start
   * inside the calendar and its second commits both ends in one call. The
   * range stays ordered, so the end is never before the start. With
   * `granularity`, each end is the first day of its period, the end's too.
   */
  onChange?: ((range: DateRangeValue) => void) | undefined;
  /** Fired when the popover opens. */
  onOpen?: () => void;
  /** Fired when the popover closes. */
  onClose?: () => void;
  /**
   * Earliest selectable date, for either end. Its time of day doesn't count,
   * so `min={new Date()}` allows today, which commits as today at midnight. A
   * `min` before year 1 is raised to 1 January of year 1, where the range
   * starts without one too.
   */
  min?: Date | undefined;
  /** Latest selectable date, for either end. */
  max?: Date | undefined;
  /**
   * Disable both inputs and the launcher, or an `inline` calendar's days and
   * header buttons. The hidden inputs still submit the range, in every mode,
   * where a disabled input submits nothing.
   */
  disabled?: boolean | undefined;
  /**
   * Make both inputs read-only and keep the popover closed. An `inline`
   * calendar still moves through the dates by key and by its header, but a
   * click, Enter or Space picks nothing.
   */
  readOnly?: boolean | undefined;
  /** Placeholder text, shown in both inputs while they are empty. */
  placeholder?: string | undefined;
  /**
   * What each end of the range is: a day, a `'week'`, a `'month'`, a
   * `'quarter'` or a `'year'`, picked on the grid `DateInput` shows for it.
   * **Each end of the value is the first day of its period, at local
   * midnight, and that goes for the end too.** June to August 2026 is
   * `[new Date(2026, 5, 1), new Date(2026, 7, 1)]`, so the end is 1 August,
   * the first day of the last month, not 31 August, the range's last day. To
   * filter by the range, take everything before the period after the end. A
   * range can start and end in one period, and its two ends are then the same
   * day. A week starts on `firstDayOfWeek`.
   * `min`, `max`, `shouldDisableDate` and `unselectableDates` judge whole
   * periods: one can be an end while any day in it can, so a `min` of 15 June
   * still allows June, whose first day is earlier than that `min`, and only a
   * period with every day disabled stands in a range's way.
   * The default `format` follows the granularity, as `DateInput`'s does, and
   * typing skips any finer part of a custom one. A week is written as its
   * first day, and its inputs take a typed date as free text, read on Enter
   * or as the input is left, as the week holding that date. `monthsToShow`,
   * `weekNumbers` and the other day-grid props work at `'day'` and `'week'`,
   * and the other grids show one panel.
   * @defaultValue 'day'
   */
  granularity?: DateGranularity;
  /**
   * Token format string or `Intl.DateTimeFormat` options, used by both
   * inputs. Defaults to `'YYYY-MM-DD'`, or to `'YYYY-MM'` / `'YYYY-Q'` /
   * `'YYYY'` when `granularity` is `'month'` / `'quarter'` / `'year'`. At
   * `'quarter'` the `Q` token writes the quarter with its letter, `Q3`, the
   * `quarter` label, and at any other granularity `Q` is the letter.
   * @defaultValue 'YYYY-MM-DD'
   */
  format?: DateFormatOption;
  /**
   * Custom parser (use when `format` is `Intl.DateTimeFormatOptions`).
   * Enter and leaving an input call it only if the user changed its text.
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
   * Render the calendar inline, with no inputs and no popover. The hidden
   * form inputs still carry the range.
   * On a server-rendered page it marks today once the page hydrates, by
   * the browser's clock rather than the server's. With no `value` or
   * `defaultValue` it opens on the month the clock reads, and around the end
   * of a month the server's clock and the browser's can read different
   * months, so give it a date both render the same.
   */
  inline?: boolean;
  /**
   * Use two native `<input type="date">`s on coarse-pointer, small-viewport
   * devices (`'auto'`), always (`true`) or never (`false`). The end input's
   * `min` follows the start, and a change goes through the same rules as
   * typing. At `granularity="month"` they're `<input type="month">`s, and at
   * `"week"`, when the week starts on Monday, `<input type="week">`s, where
   * the browser implements them. Elsewhere, and at `"quarter"` and `"year"`,
   * which HTML has no input for, the picker renders its own calendar. Desktop
   * Safari accepts the month type but draws no month control, so forcing
   * `true` there shows two plain text boxes.
   */
  mobileNative?: boolean | 'auto';
  /** Allow segmented keyboard typing in both inputs. `false` makes the field picker-only. */
  editable?: boolean;
  /** Whether the calendar popover exists. `false` makes the field input-only. */
  popover?: boolean | undefined;
  /**
   * Open the popover when focus arrives in the field. Moving focus between
   * the two inputs, or back from the launcher, leaves it closed, and so does
   * the focus a closing popover hands back. A click on either input opens it.
   * With it off, the launcher or Alt+ArrowDown opens it.
   */
  openOnFocus?: boolean;
  /**
   * Close the popover once the range is picked. The first pick, which only
   * marks the start, never closes it.
   */
  closeOnSelect?: boolean;
  /**
   * Ready-made ranges to pick from a list of buttons, such as "This week".
   * The `value` of each is a `[start, end]` pair, start first. They sit in the popover, or
   * beside an `inline` calendar, and above it on a narrow screen, so native
   * inputs (`mobileNative`) have none. A click picks both ends at once: it
   * goes through `onChange` and follows `closeOnSelect`. One with a single
   * end leaves the popover open for the other. `[null, null]` clears the
   * field. With `granularity`, an end anywhere in a period picks
   * that period. One the calendar can't pick, with an end outside `min` and
   * `max` or a disabled day the range can't include, is disabled. Give
   * `value` a function for a range that moves, so it's worked out on the
   * click.
   */
  presets?: PickerPreset<DateRangeValue>[];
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
   * Bulma color modifier for the field, also carried by the calendar, where it
   * colors the range's ends and the band between them. Forced colors
   * (Windows' contrast themes) replaces both, so there every day of a picked
   * range is drawn in the system's highlight colors instead, whatever the
   * color, which needs bestax's CSS.
   */
  color?:
    'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger' | undefined;
  /** Size variant. */
  size?: 'small' | 'medium' | 'large' | undefined;
  /** Render the field with rounded corners. */
  isRounded?: boolean;
  /**
   * Predicate to disable specific dates (e.g. weekends). A disabled day can
   * be neither end, typing rejects it, and a range can't include one unless
   * `allowDisabledInRange` is set.
   */
  shouldDisableDate?: (d: Date) => boolean;
  /** Convenience array of disabled dates; merged with `shouldDisableDate`. Matched by calendar day. */
  unselectableDates?: Date[];
  /**
   * Let a range include days that `shouldDisableDate` or `unselectableDates`
   * disable, such as a stay over a night with no check-ins. Its ends still
   * can't be such days. Off, a pick in the calendar past a disabled day
   * starts a new range there, typing refuses an end past one, and a start
   * typed with one before the end clears the end. Finding one walks the days
   * between, so off, a span too long to walk is refused as well. At a
   * coarser `granularity` it's the periods with every day disabled that count.
   */
  allowDisabledInRange?: boolean;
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
   * Add a column of week numbers before the days. A week that starts on
   * Monday is numbered as ISO 8601 numbers it, where week 1 is the one
   * holding 4 January, so the first days of January can fall in week 52 or
   * 53. With any other `firstDayOfWeek`, week 1 is the one holding
   * 1 January. The numbers aren't buttons.
   * @defaultValue false
   */
  weekNumbers?: boolean;
  /**
   * How many months the calendar shows side by side, in the popover and
   * `inline`, so a range that crosses a month's end shows both its ends.
   * They wrap to a column where the width runs out, one previous and next
   * pair moves them all by this many, and the arrow keys cross from one
   * month into the next. They start with the range's start as the first
   * month, or an end with no start as the last, and a start typed into the
   * field that isn't on show brings in months with it as the first, an end
   * with it as the last. The month, quarter and year grids show one panel
   * whatever it is. `min` and `max` win: the months stay inside them
   * where they leave room for all of them.
   * The popover takes the months' width rather than the field's, up to the
   * window's width less 2rem, so from a field far from the window's left edge
   * it can reach past the right one: set `position="auto"`, which lines the
   * popover up with the field's right edge when it doesn't fit to the right.
   * @defaultValue 1
   */
  monthsToShow?: number;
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
   * Optional translatable string overrides. `rangeStart` and `rangeEnd` name
   * the two inputs and the range's ends in the calendar, `rangePreviewEnd`
   * describes the day a pending range would end on, `rangeSeparator` sits
   * between the inputs, and `chooseDateRange` names the launcher and the
   * popover.
   */
  labels?: PickerLabels;
  /**
   * Form field name. Two hidden inputs submit the range as `YYYY-MM-DD`,
   * named `name[start]` and `name[end]`, in every mode. At
   * `granularity="month"` they submit `YYYY-MM` and at `"year"` `YYYY`, as an
   * inline `DateInput` does, and a week or a quarter submits its first day.
   * The visible inputs carry no name.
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
   * end empty. An `inline` calendar has no visible input, so it is not
   * checked there.
   */
  required?: boolean | undefined;
  /** Id of the start input. The end input takes `${id}-end`. */
  id?: React.HTMLAttributes<HTMLElement>['id'];
}

/**
 * Raw DateRangeInput: the two inputs and the popover calendar without
 * Field/Control wrapping. Use `DateRangeInput` for the convenience wrapper.
 * Composed in a labeled `Field`, its `role="group"` root points
 * `aria-labelledby` at that `Field`'s label, `inline` too, as the wrapper's
 * does, and each input keeps its own name. An `aria-label` or
 * `aria-labelledby` you give it wins over the label, and an `aria-labelledby`
 * key counts even when undefined, since it is spread over the group's own.
 *
 * @function
 * @param {DateRangeInputBaseProps} props
 * @returns {JSX.Element}
 */
export const DateRangeInputBase = forwardRef<
  HTMLInputElement,
  DateRangeInputBaseProps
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
    allowDisabledInRange = false,
    firstDayOfWeek: firstDayOfWeekProp,
    dayNames,
    monthNames,
    nearbyMonthDays = true,
    weekNumbers = false,
    monthsToShow = 1,
    iconLeftName: _iconLeftName,
    clearable = false,
    triggerIcon: triggerIconProp,
    triggerIconName = 'chevron-down',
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

  const t = mergeLabels(labels);
  const isDayGranularity = granularity === 'day';
  const resolvedFormat = format ?? DEFAULT_FORMATS[granularity];
  const { formatValue, quarterLetter } = usePeriodFormat(
    granularity,
    t.quarter
  );
  // The first day of the period `d` falls in, at midnight.
  const unitOf = useCallback(
    (d: Date) => startOfPeriod(d, granularity, firstDayOfWeek),
    [granularity, firstDayOfWeek]
  );

  const [range, setOwnRange] = useControlled<DateRangeValue>(
    controlledValue,
    defaultValue ?? EMPTY_RANGE
  );
  // Each end is its period's first day, wherever in it the caller's date
  // falls, so the field, a form and a commit agree on it.
  const start = usePeriodStart(range[0], granularity, firstDayOfWeek);
  const end = usePeriodStart(range[1], granularity, firstDayOfWeek);

  // Nothing before year 1 is in range, as in HTML's date inputs. The range's
  // ends are midnights, so the bound is too, or a `min` with a time of day
  // would rule out the day it falls on.
  const lowerBound = useMemo(() => startOfDay(floorMin(min)), [min]);
  // The bounds widened to the periods holding them, so the week, month,
  // quarter or year of `min` stays in reach.
  const periodMin = useMemo(
    () => (min && !isDayGranularity ? unitOf(lowerBound) : lowerBound),
    [min, isDayGranularity, unitOf, lowerBound]
  );
  const periodMax = useMemo(
    () =>
      max && !isDayGranularity
        ? endOfPeriod(max, granularity, firstDayOfWeek)
        : max,
    [max, isDayGranularity, granularity, firstDayOfWeek]
  );

  // The caller's own date, so a week that began in the month before opens on
  // the month the caller named.
  const [focusedDate, setFocusedDate] = useState<Date>(() =>
    clampDate(range[0] ?? range[1] ?? new Date(), lowerBound, max)
  );
  // Re-clamp the focused day if the bounds change after mount, so the
  // calendar never shows a month outside them.
  useEffect(() => {
    setFocusedDate(prev =>
      clampFocus(prev, min, max, granularity, firstDayOfWeek)
    );
  }, [min, max, granularity, firstDayOfWeek]);

  // With several months the picker holds the first month on show. It starts
  // with the range's start as the first month, or with an end that has no
  // start as the last, so the range runs from or up to it. A calendar of
  // months, quarters or years shows one page whatever `monthsToShow` asks.
  const showsDays = isDayGranularity || granularity === 'week';
  const { monthCount, month, handleMonthChange, showTypedDay } =
    useRangeCalendarPage({
      monthsToShow: showsDays ? monthsToShow : 1,
      focusedDate,
      endsOnFocused: !start && !!end,
      lowerBound: periodMin,
      max: periodMax,
    });

  const [open, setOpenState] = useState(false);
  const [presetPicks, setPresetPicks] = useState(0);
  const [startText, setStartText] = useState(() =>
    start ? formatValue(start, resolvedFormat, locale) : ''
  );
  const [endText, setEndText] = useState(() =>
    end ? formatValue(end, resolvedFormat, locale) : ''
  );
  // Each input shows its end of the range as it changes from outside.
  useEffect(() => {
    setStartText(start ? formatValue(start, resolvedFormat, locale) : '');
  }, [start, formatValue, resolvedFormat, locale]);
  useEffect(() => {
    setEndText(end ? formatValue(end, resolvedFormat, locale) : '');
  }, [end, formatValue, resolvedFormat, locale]);

  const containerRef = useRef<HTMLDivElement>(null);
  const reactId = useId();
  const popoverId = id ? `${id}-popover` : `picker-${reactId}`;

  // Both inputs take `aria-invalid` and `aria-errormessage`, which report
  // their state, and the group the rest (#2063), as the other pickers'
  // inputs do (#2002). Inline, with no input, the group keeps them.
  const { control: controlState, rest: groupRest } = splitControlState(rest);
  // The field takes the background helpers, since Bulma's `.input` sets its
  // own background. The text helpers stay on the root, which the popover and
  // the separator take them from, and go on both inputs too, since an input
  // takes no alignment or case from around it. The root keeps the rest.
  const {
    bulmaHelperClasses,
    backgroundClasses,
    textClasses,
    otherClasses,
    rest: cleanRest,
  } = useFieldHelperClasses(groupRest);
  // Two inputs can't share a labeled Field's `for`, so inside one the group
  // points `aria-labelledby` at that Field's label, as `DateRangeInput`
  // does, in every mode. A name the caller gave the group wins, and so does
  // the `aria-labelledby` that wrapper always passes, so it decides there.
  const { ariaLabelledBy } = useAutoLabelledBy({
    label: undefined,
    rendersLabel: false,
    callerProps: rest,
  });

  const { shouldUseNative } = useNativeMobilePicker({
    force: mobileNative === 'auto' ? undefined : mobileNative,
  });
  const nativeType = useNativeInputType(granularity, firstDayOfWeek);
  const useNative = !inline && shouldUseNative && !!nativeType;

  // The root borrows DateInput's container class, which places the launcher
  // and sizes a Control's icons around the field.
  const containerClass = usePrefixedClassNames(
    'daterangeinput',
    'dateinput-container'
  );
  const fieldClass = usePrefixedClassNames('input', 'daterangeinput-field', {
    [`is-${color}`]: !!color,
    [`is-${size}`]: !!size,
    'is-rounded': isRounded,
    'is-disabled': disabled,
  });
  const inputClass = usePrefixedClassNames('daterangeinput-input');
  const separatorClass = usePrefixedClassNames('daterangeinput-separator');
  const triggerClass = usePrefixedClassNames('dateinput-trigger');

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

  // The calendar turns to a date the user didn't pick or type, as typing one
  // turns it: a start as the first month on show, and an end as the last.
  const { noteOwn, noteStart, noteReset } = useFollowValue({
    dates: range,
    isRange: true,
    unitOf,
    inline,
    open,
    containerRef,
    turnTo: (date, place) => {
      const shown = clampDate(startOfDay(date), lowerBound, max);
      setFocusedDate(shown);
      showTypedDay(shown, place === 0 ? 'first' : 'last');
      setPresetPicks(n => n + 1);
    },
  });

  const commitRange = useCallback(
    (next: DateRangeValue) => {
      noteOwn(next);
      setOwnRange(next);
      onChange?.(next);
    },
    [setOwnRange, onChange, noteOwn]
  );

  // A reset of the form puts the range back to `defaultValue` and drops what
  // wasn't committed: typed text, and a start picked in the calendar with no
  // end yet, which a calendar started over forgets. A held range stays as its
  // owner has it.
  const [resets, countReset] = useReducer((count: number) => count + 1, 0);
  useFormReset(
    containerRef,
    () => {
      setStartText(start ? formatValue(start, resolvedFormat, locale) : '');
      setEndText(end ? formatValue(end, resolvedFormat, locale) : '');
      dropStart();
      dropEnd();
      countReset();
      if (controlledValue !== undefined) return;
      // Each end as its period's first day, which is what a pick reports.
      const unitOf = (date: Date | null) =>
        date && !isDayGranularity
          ? startOfPeriod(date, granularity, firstDayOfWeek)
          : date;
      const [from, to] = defaultValue ?? EMPTY_RANGE;
      const back: DateRangeValue = [unitOf(from), unitOf(to)];
      if (
        !Object.is(back[0]?.getTime(), start?.getTime()) ||
        !Object.is(back[1]?.getTime(), end?.getTime())
      ) {
        commitRange(back);
        noteReset([from, to]);
      }
    },
    { form }
  );

  const constraints = useMemo(
    () => ({ shouldDisableDate, unselectableDates }),
    [shouldDisableDate, unselectableDates]
  );
  // Whether the range can close from `from` to `to`, by the calendar's rule.
  const canClose = useCallback(
    (from: Date, to: Date) =>
      canCloseRange(
        from,
        to,
        constraints,
        allowDisabledInRange,
        granularity,
        firstDayOfWeek
      ),
    [constraints, allowDisabledInRange, granularity, firstDayOfWeek]
  );
  // A day the calendar disables: shouldDisableDate or unselectableDates, or
  // a period with no day in reach. Typing and the native inputs check the
  // bounds alongside it.
  const isBlockedDay = useCallback(
    (d: Date) =>
      isDayGranularity
        ? isDayUnselectable(d, constraints)
        : isPeriodUnselectable(
            d,
            granularity,
            { min, max, ...constraints },
            firstDayOfWeek
          ),
    [isDayGranularity, granularity, firstDayOfWeek, min, max, constraints]
  );
  // An end the range can take: it is not disabled, and it closes a range
  // from the start, which it can't when it comes first or, unless allowed,
  // reaches over a disabled day.
  const isBlockedEnd = useCallback(
    (d: Date) => isBlockedDay(d) || (!!start && !canClose(start, d)),
    [isBlockedDay, start, canClose]
  );

  // What a typed or parsed date commits: the first day of its period. A day
  // commits as given, with whatever time of day a custom `parse` gave it.
  const toUnit = useCallback(
    (d: Date) => (isDayGranularity ? d : unitOf(d)),
    [isDayGranularity, unitOf]
  );
  // A date typed into the period an end already holds commits nothing, as on
  // `DateInput`, and the input goes back to the end's own text.
  const holds = useCallback(
    (current: Date | null, next: Date | null) =>
      !isDayGranularity &&
      !!current &&
      !!next &&
      unitOf(next).getTime() === current.getTime(),
    [isDayGranularity, unitOf]
  );

  // A new start keeps the end only while the two still make a range, so a
  // start moved past the end, or over a disabled day before it, clears it.
  // A typed start refused as a whole comes back with the end from before it,
  // `endBefore`, where a part typed on the way cleared that.
  const commitStart = useCallback(
    (next: Date | null, endBefore: Date | null = null) => {
      if (start && holds(start, next)) {
        setStartText(formatValue(start, resolvedFormat, locale));
        return end;
      }
      const before =
        endBefore &&
        isWithin(endBefore, periodMin, periodMax) &&
        !isBlockedDay(endBefore)
          ? endBefore
          : null;
      const keepsEnd = !next || !end || canClose(next, end);
      const left = (keepsEnd && end) || before;
      commitRange([next && toUnit(next), left]);
      if (next) {
        setFocusedDate(next);
        showTypedDay(next, 'first');
      }
      return left;
    },
    [
      start,
      holds,
      formatValue,
      resolvedFormat,
      locale,
      end,
      canClose,
      toUnit,
      periodMin,
      periodMax,
      isBlockedDay,
      commitRange,
      showTypedDay,
    ]
  );
  // Every digit typed into the start commits, so a start passes through
  // values on its way to the one being typed. The first digits of a year make
  // a start centuries back, which can't keep the end once a disabled day may
  // lie between. Such a value waits for the segment's next digit rather than
  // clearing an end the finished start may keep.
  const startCostsEnd = useCallback(
    (d: Date) => !!end && !canClose(d, end),
    [end, canClose]
  );
  const commitEnd = useCallback(
    (next: Date | null) => {
      if (end && holds(end, next)) {
        setEndText(formatValue(end, resolvedFormat, locale));
        return;
      }
      commitRange([start, next && toUnit(next)]);
      if (next) {
        setFocusedDate(next);
        showTypedDay(next, 'last');
      }
    },
    [
      start,
      end,
      holds,
      formatValue,
      resolvedFormat,
      locale,
      toUnit,
      commitRange,
      showTypedDay,
    ]
  );

  const handleRangeSelect = useCallback(
    (from: Date, to: Date) => {
      commitRange([from, to]);
      // A period's first day can fall in the month before the day picked, so
      // focus already in that period stays and the grid doesn't turn.
      setFocusedDate(prev => (holds(to, prev) ? prev : to));
      if (closeOnSelect) setOpen(false);
    },
    [commitRange, holds, closeOnSelect, setOpen]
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

  // Typing into an empty end starts from the start, so only what differs
  // needs typing; an empty start starts from today, or its period.
  const makeStartBase = useCallback(() => unitOf(new Date()), [unitOf]);
  const makeEndBase = useCallback(
    () => unitOf(start ?? new Date()),
    [start, unitOf]
  );

  const shared = {
    format: resolvedFormat,
    skipKinds: SKIPPED_SEGMENTS[granularity],
    quarter: quarterLetter,
    formatFn: formatValue,
    tryParse,
    locale,
    min: periodMin,
    max: periodMax,
    disabled,
    readOnly,
    editable,
    popover,
    openOnFocus,
    closeOnSelect,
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
    closesRange: canClose,
    text: startText,
    setText: setStartText,
    makeBaseDate: makeStartBase,
    isBlocked: isBlockedDay,
    isUnfinishedBlocked: startCostsEnd,
    inputRef: startRef,
    containerRef: startRef,
    onFocus: noteStartFocus,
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

  const handleClear = () =>
    discardEnd(() => clearWith(() => commitRange([null, null])));

  const combinedRef = useMergedRef(startRef, ref);

  const handlePopoverClose = useCallback(() => setOpen(false), [setOpen]);

  const startField = startName ?? (name ? `${name}[start]` : undefined);
  const endField = endName ?? (name ? `${name}[end]` : undefined);
  const hiddenInputs = (
    <>
      {startField && (
        <input
          type="hidden"
          name={startField}
          form={form}
          value={toFormValue(start, granularity)}
        />
      )}
      {endField && (
        <input
          type="hidden"
          name={endField}
          form={form}
          value={toFormValue(end, granularity)}
        />
      )}
    </>
  );

  const separator = (
    <span className={separatorClass} aria-hidden="true">
      {t.rangeSeparator}
    </span>
  );

  // Native mobile path: two <input type="date">s, or the month's or week's
  // own input, held to the same rules as typing. A change the rules refuse
  // leaves the input showing the range.
  if (useNative) {
    const nativeChange =
      (commit: (d: Date | null) => void, isBlocked: (d: Date) => boolean) =>
      (e: React.ChangeEvent<HTMLInputElement>) => {
        // Only an empty value is the end cleared. Desktop Safari draws a
        // month input as a text box, whose text can be anything.
        const parsed = fromIsoValue(e.target.value, granularity);
        if (!e.target.value) commit(null);
        else if (
          parsed &&
          isWithin(parsed, periodMin, periodMax) &&
          !isBlocked(parsed)
        ) {
          commit(parsed);
        }
      };
    const iso = (d: Date | null) => (d ? toIsoValue(d, granularity) : '');
    const minIso = min ? iso(lowerBound) : undefined;
    const maxIso = max ? iso(max) : undefined;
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
            ref={combinedRef}
            type={nativeType}
            id={id}
            aria-label={t.rangeStart}
            {...controlState}
            className={classNames(inputClass, textClasses)}
            value={iso(start)}
            onChange={nativeChange(commitStart, isBlockedDay)}
            min={minIso}
            max={maxIso}
            disabled={disabled}
            readOnly={readOnly}
            required={required}
          />
          {separator}
          <input
            ref={endRef}
            type={nativeType}
            id={id ? `${id}-end` : undefined}
            aria-label={t.rangeEnd}
            {...controlState}
            className={classNames(inputClass, textClasses)}
            value={iso(end)}
            onChange={nativeChange(commitEnd, isBlockedEnd)}
            min={start ? iso(start) : minIso}
            max={maxIso}
            disabled={disabled}
            readOnly={readOnly}
            required={required}
          />
        </div>
        {hiddenInputs}
      </div>
    );
  }

  // A preset is held to the rules the calendar's two picks are.
  const isPresetRuledOut = ([from, to]: DateRangeValue) =>
    [from, to].some(
      d =>
        d &&
        isPickRuledOut(
          d,
          granularity,
          { min, max, ...constraints },
          firstDayOfWeek
        )
    ) ||
    (!!from && !!to && !canClose(from, to));
  const handlePreset = ([from, to]: DateRangeValue) => {
    // An input focus opened the popover from shows a date to type over, which
    // a preset that leaves that end empty has to clear.
    setStartText(start ? formatValue(start, resolvedFormat, locale) : '');
    setEndText(end ? formatValue(end, resolvedFormat, locale) : '');
    setPresetPicks(n => n + 1);
    commitRange([from && unitOf(from), to && unitOf(to)]);
    const shown = from ?? to;
    if (shown) {
      setFocusedDate(startOfDay(shown));
      showTypedDay(shown, 'first');
    }
    // One with a single end leaves the other to pick, so it stays open.
    if (closeOnSelect && !from === !to) setOpen(false);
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
        // A new granularity starts the calendar over on its own view, and a
        // reset of the form starts it over without a start picked.
        key={`${granularity}:${resets}`}
        granularity={granularity}
        range={range}
        onRangeSelect={handleRangeSelect}
        onRangeStart={noteStart}
        allowDisabledInRange={allowDisabledInRange}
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
        month={month}
        monthsToShow={monthCount}
        onMonthChange={handleMonthChange}
        color={color}
        size={size}
        // The popover panel takes `popoverId`, so the calendar inside it takes
        // one of its own. Inline there is no panel.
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
        aria-labelledby={ariaLabelledBy}
        {...localeScope.rootAttrs}
        {...cleanRest}
        {...controlState}
        ref={containerRef}
        role="group"
        className={classNames(containerClass, bulmaHelperClasses, className)}
        {...rootHandlers}
      >
        {calendar}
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
          aria-label={t.chooseDateRange}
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
          ariaLabel={t.chooseDateRange}
          id={popoverId}
          restoreFocusRef={restoreFocusRef}
          initialFocusSelector={CALENDAR_FOCUSED_CELL}
        >
          {calendar}
        </PickerPopover>
      )}
      {hiddenInputs}
    </div>
  );
});

DateRangeInputBase.displayName = 'DateRangeInputBase';

export default DateRangeInputBase;
