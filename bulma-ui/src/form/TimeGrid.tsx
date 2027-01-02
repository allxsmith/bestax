import React, { forwardRef, useRef } from 'react';
import { classNames, usePrefixedClassNames } from '../helpers/classNames';
import { BulmaClassesProps } from '../helpers/useBulmaClasses';
import { useControlled } from '../helpers/useControlled';
import { useFocusWithin } from '../helpers/useFocusWithin';
import { useFormReset } from '../helpers/useFormReset';
import { useMergedRef } from '../helpers/mergeRefs';
import { viewportCountStyle, wholeCount } from '../helpers/viewportCounts';
import {
  SegmentedControl,
  type SegmentedControlColor,
} from '../components/SegmentedControl';
import {
  useInsideField,
  useInsideControl,
  rendersOwnField,
  rendersOwnControl,
  useFieldsetDisabled,
} from './FormContext';
import { Field } from './Field';
import { Control } from './Control';
import { FormFieldProps } from './fieldProps';
import { useAutoLabelledBy } from './useAutoLabelId';
import { fieldInvalid, useFieldMessage } from './useFieldMessage';
import {
  HourFormat,
  PickerLabels,
  mergeLabels,
} from './_pickerInternals/pickerTypes';
import {
  DateFormatOption,
  formatTime,
  getDateNumberFormat,
  getDayPeriodNames,
} from './_pickerInternals/formatters';
import { setTimeOfDay } from './_pickerInternals/dateUtils';
import { toIsoTime } from './_pickerInternals/isoTime';
import {
  usePickerLocale,
  usePickerLocaleScope,
} from './_pickerInternals/useLocaleDefaults';
import {
  getTimeSlots,
  secondsOfDay,
  slotString,
  type TimeSlot,
} from './_pickerInternals/timeSlots';
import { bindable } from './bindable';
import type { FieldBinding } from './fieldBinding';

/** A slot's seconds since midnight as the parts of a time of day. */
const timeParts = (seconds: number) => ({
  hours: Math.floor(seconds / 3600),
  minutes: Math.floor(seconds / 60) % 60,
  seconds: seconds % 60,
  milliseconds: 0,
});

/**
 * Props for the TimeGrid component. The helper props, the other `<div>`
 * attributes and the `ref` all land on the grid, the `role="radiogroup"`
 * element.
 * Inside an existing `Control` it renders no `Control` of its own. Inside an
 * outer `Field`, or a `Control` with no `Field` around it, it renders no
 * `Field` of its own either. The exception is `label`, `message`, `horizontal`
 * or `fieldClassName` in that bare `Control`: it keeps a `Field` for them,
 * nested in the `.control`, and warns in development. Wrap the `Control` in a
 * `Field` instead, and set the `label`, `horizontal` and class name on that
 * `Field`.
 *
 * @extraProp {string} [aria-label] - Names the group for a screen reader, in place of `label`. With no name from either, or from a labeled `Field` around it, the group is named `labels.chooseTime`.
 * @extraProp {React.Ref<HTMLDivElement>} [ref] - Ref forwarded to the grid's `<div>`.
 * @extraProp {React.FocusEventHandler<HTMLDivElement>} [onFocus] - Called once, as focus comes into the control from outside it, and not as it moves between its parts: the slots.
 * @extraProp {React.FocusEventHandler<HTMLDivElement>} [onBlur] - Called once, as focus leaves the control as a whole, and not as it moves between its parts: the slots.
 */
export interface TimeGridProps
  extends
    Omit<
      React.HTMLAttributes<HTMLDivElement>,
      'onChange' | 'defaultValue' | 'color' | 'role'
    >,
    Omit<
      BulmaClassesProps,
      'color' | 'colorShade' | 'backgroundColor' | 'backgroundColorShade'
    >,
    FormFieldProps {
  /** Field label naming the whole group. Automatically associated via `aria-labelledby` on the `role="radiogroup"` grid: uses your `labelProps.id` when provided, otherwise a generated one. Dropped inside an outer `Field`, whose own label names the group instead through `aria-labelledby` when that `Field` generates a target id (not `grouped`/`hasAddons`, no explicit `labelProps.htmlFor`). An `aria-label` or `aria-labelledby` you set on the group wins over either label, which still renders but no longer names it. */
  label?: React.ReactNode;
  /** Props for the label element. An explicit `id` here is used as the `aria-labelledby` target instead of a generated one; any `htmlFor` is ignored (a group label names the group, never a single slot). */
  labelProps?: React.LabelHTMLAttributes<HTMLLabelElement> & {
    [key: string]: unknown;
  };
  /**
   * The picked time, when you hold the state. The slot with its time of day
   * is the checked one, and a time that matches no slot checks none. `null`
   * is nothing picked. The same type `TimeInput` takes, so the two swap.
   */
  value?: Date | null | undefined;
  /**
   * The time picked to begin with, when the grid holds its own state. A reset
   * of the control's form puts the value back to this, and calls `onChange`
   * with it when that changes the value. A `value` you hold is left as it is,
   * and `onChange` isn't called.
   */
  defaultValue?: Date | null | undefined;
  /**
   * Called with the picked time: the slot's time of day on the date `value`
   * holds, or on today's when nothing was picked before. The arrow keys,
   * Home and End pick the slot they move to, so each of those calls it too:
   * the check follows focus, as in a native radio group. With
   * `allowDeselect`, picking the checked slot again calls it with `null`,
   * and the date goes with it: the next pick is on today's date unless
   * `value` is given one again.
   */
  onChange?: ((d: Date | null) => void) | undefined;
  /**
   * The slots to show, in this order, each a 24-hour `'HH:mm'` or
   * `'HH:mm:ss'` string or a `Date`, of which only the time of day is read.
   * Left out, the grid shows `getTimeSlots({ min, max, step })`. An entry
   * that isn't a time is left out, and so is a repeat of an earlier one.
   * Without `enableSeconds` a slot's seconds are dropped, so `'09:00:30'`
   * is `'09:00'`. A slot at a time the clocks skip on the value's date, when
   * daylight saving time starts, shows disabled.
   */
  data?: readonly TimeSlot[] | undefined;
  /**
   * The earliest time that can be picked: a `Date`, as on `TimeInput`, or an
   * `'HH:mm'` string. Only the time of day is read, where `TimeInput`
   * compares the date as well, and its seconds are dropped without
   * `enableSeconds`. Without `data` it's the first slot, midnight when unset.
   * With `data`, the slots before it show disabled.
   */
  min?: TimeSlot | undefined;
  /**
   * The latest time that can be picked, read as `min` is. Without `data` no
   * slot comes after it, and the day's end is the limit when unset. With
   * `data`, the slots after it show disabled.
   */
  max?: TimeSlot | undefined;
  /**
   * Minutes between the slots built from `min` and `max`. Does nothing with
   * `data`.
   * @defaultValue 30
   */
  step?: number | undefined;
  /**
   * Predicate returning `true` for a time that can't be picked, such as one
   * that's booked. It's given the slot's time on the date `value` holds, or
   * on today's without one. The slot shows disabled, and the arrow keys skip
   * it.
   */
  unselectableTimes?: ((d: Date) => boolean) | undefined;
  /**
   * Returns a slot's accessible name (`aria-label`). `label` is the slot's
   * visible text, and `state.isDisabled` says whether the slot is disabled
   * (by `disabled`, `min`/`max`, a skipped DST time, or `unselectableTimes`).
   * Start what you return with `label`, so speech input still matches what
   * people see. Left out, a slot is named by its visible text alone.
   */
  getSlotLabel?: (
    date: Date,
    label: string,
    state: { isDisabled: boolean }
  ) => string;
  /**
   * Lets the checked slot be picked again to clear it, by a click or by
   * Space, which calls `onChange` with `null`. A key that moves onto the
   * checked slot doesn't clear it. Without it one slot stays checked once
   * one is, as in a radio group.
   */
  allowDeselect?: boolean | undefined;
  /**
   * Disables every slot. The grid leaves the tab order and carries
   * `aria-disabled`, and the `name` is no longer sent with a form, as a
   * disabled input's isn't. A disabled `Fieldset` around it does the same.
   */
  disabled?: boolean | undefined;
  /**
   * Form field name. The picked time is sent under it as `HH:mm`, or
   * `HH:mm:ss` with `enableSeconds`, from a hidden input beside the grid, the
   * way an inline `TimeInput` sends it. It sends an empty string while no
   * slot shows as checked, which includes a `value` at a time the grid has
   * no slot for.
   */
  name?: string | undefined;
  /** The id of the form the `name` is sent with, when the grid sits outside it. */
  form?: string | undefined;
  /** Hour format. `'12'` writes the slots on the 12-hour clock with AM or PM. */
  hourFormat?: HourFormat;
  /** Writes the slots with their seconds, and keeps apart slots that differ only by seconds. */
  enableSeconds?: boolean;
  /**
   * Token format string or `Intl.DateTimeFormat` options for a slot's text,
   * as on `TimeInput`. It replaces what `hourFormat` and `enableSeconds`
   * write, though `enableSeconds` still decides whether seconds tell two
   * slots apart.
   */
  format?: DateFormatOption | undefined;
  /**
   * BCP-47 locale tag for the digits the slots are written in and the words
   * a 12-hour slot shows for AM and PM, and for `Intl` formatting when
   * `format` is `Intl` options. Unset, it is the `locale` of a
   * `LocaleProvider` around the grid, and with neither the slots keep plain
   * digits and AM and PM. A token `format` writes plain digits whatever the
   * locale. Write tags with a hyphen, `"en-US"`.
   */
  locale?: string | undefined;
  /**
   * Optional translatable string overrides. The grid reads `chooseTime`,
   * its name when nothing else names it.
   */
  labels?: PickerLabels | undefined;
  /**
   * The checked slot's fill. The others are plain buttons, so the fill is
   * the difference people see. Takes the colors `SegmentedControl` and
   * `TimeInput` take. Forced colors (Windows' contrast themes) replaces the
   * fill, so there the checked slot is drawn in the system's highlight
   * colors instead, whatever the `color`, which needs bestax's CSS.
   * @defaultValue 'primary'
   */
  color?: SegmentedControlColor | undefined;
  /** Size of every slot, through Bulma's `are-<size>` on the grid. */
  size?: 'small' | 'medium' | 'large' | undefined;
  /**
   * How many slots sit in a row. Left out, the grid fits as many as there's
   * room for, each at least `--bulma-time-grid-slot-min-width` wide. That
   * minimum still holds with a count, so a count the grid has no room for
   * runs past its edge: give a narrow viewport a smaller one. The base the
   * viewport props fall back to, which read the way `Carousel`'s
   * `itemsToShow<Viewport>` props do.
   */
  columns?: number | undefined;
  /** The count below Bulma's tablet breakpoint. Falls back to `columns`. */
  columnsMobile?: number | undefined;
  /**
   * The count from Bulma's tablet breakpoint up, until a wider viewport's
   * prop takes over. Falls back to `columns`.
   */
  columnsTablet?: number | undefined;
  /**
   * The count from Bulma's desktop breakpoint up, until a wider viewport's
   * prop takes over. Falls back to `columnsTablet`, then `columns`.
   */
  columnsDesktop?: number | undefined;
  /**
   * The count from Bulma's widescreen breakpoint up, until `columnsFullhd`
   * takes over. Falls back to `columnsDesktop`, and on down to `columns`.
   */
  columnsWidescreen?: number | undefined;
  /**
   * The count from Bulma's fullhd breakpoint up. Falls back to
   * `columnsWidescreen`, and on down to `columns`.
   */
  columnsFullhd?: number | undefined;
  /** Additional CSS classes, on the grid. */
  className?: string | undefined;
  /**
   * Ties the grid to one field of a form: `form.field(name)` from
   * `@allxsmith/bestax-forms` makes one, and `FieldBinding` says how to write
   * your own. The form then holds a `Date`, or `null` for none, a change and a
   * blur reach it, and the field's error shows as its `color` and `message`. It
   * takes the place of `name`, `value` and `defaultValue`.
   */
  bind?: FieldBinding<Date | null | undefined> | undefined;
}

const TimeGridControl = forwardRef<HTMLDivElement, TimeGridProps>(
  function TimeGrid(
    {
      label,
      labelSize,
      labelProps,
      horizontal,
      message,
      messageColor,
      fieldClassName,
      value: controlledValue,
      defaultValue,
      onChange,
      data,
      min,
      max,
      step,
      unselectableTimes,
      getSlotLabel,
      allowDeselect = false,
      disabled: disabledProp,
      name,
      form,
      hourFormat = '24',
      enableSeconds = false,
      format,
      locale: localeProp,
      labels,
      color: colorProp,
      size,
      columns,
      columnsMobile,
      columnsTablet,
      columnsDesktop,
      columnsWidescreen,
      columnsFullhd,
      className,
      style,
      ...props
    },
    ref
  ) {
    const insideField = useInsideField();
    const insideControl = useInsideControl();
    const ownField = rendersOwnField('TimeGrid', {
      insideField,
      insideControl,
      label,
      message,
      horizontal,
      fieldClassName,
    });
    const { ariaLabelledBy, fieldLabelProps, named } = useAutoLabelledBy({
      label,
      labelProps,
      rendersLabel: ownField,
      callerProps: props,
    });
    const { messageEl, describedBy } = useFieldMessage(
      message,
      messageColor,
      props['aria-describedby']
    );
    const color = colorProp ?? 'primary';
    const disabled = useFieldsetDisabled(disabledProp);
    const locale = usePickerLocale(localeProp);
    const localeScope = usePickerLocaleScope(localeProp, props.dir);
    const t = mergeLabels(labels);

    const [held, setOwnValue] = useControlled<Date | null>(
      controlledValue,
      defaultValue ?? null
    );
    // A Date that holds no time picks nothing.
    const value = held && !Number.isNaN(held.getTime()) ? held : null;
    const commit = (next: Date | null) => {
      setOwnValue(next);
      onChange?.(next);
    };

    // A reset of the form puts the time back to `defaultValue`. A held value
    // stays as its owner has it.
    const groupRef = useRef<HTMLDivElement>(null);
    const setGroupRef = useMergedRef(groupRef, ref);
    useFormReset(
      groupRef,
      () => {
        if (controlledValue !== undefined) return;
        const back = defaultValue ?? null;
        if (!Object.is(back?.getTime(), held?.getTime())) commit(back);
      },
      { form }
    );

    // A slot's time on the date the value holds, or on today's.
    const dateFor = (seconds: number) =>
      setTimeOfDay(value ?? new Date(), timeParts(seconds));

    const twoDigits = getDateNumberFormat(locale, 2);
    const [am, pm] = getDayPeriodNames(locale);
    // Written from the slot's own time, not from its date, which a clock
    // change can move to another hour. A `format` needs a date, so it gets
    // the time on a mid-January day, when no time zone changes its clocks.
    const textFor = (seconds: number) => {
      const { hours, minutes } = timeParts(seconds);
      if (format) {
        return formatTime(
          setTimeOfDay(new Date(2001, 0, 15), timeParts(seconds)),
          format,
          locale
        );
      }
      const clock = [
        hourFormat === '12' ? hours % 12 || 12 : hours,
        minutes,
        ...(enableSeconds ? [seconds % 60] : []),
      ]
        .map(twoDigits)
        .join(':');
      return hourFormat === '12' ? `${clock} ${hours < 12 ? am : pm}` : clock;
    };

    // Without `enableSeconds` the grid works in whole minutes, so a slot's
    // seconds are dropped, and so are those of `min` and `max`.
    const shown = (time: TimeSlot | undefined) => {
      const exact = time === undefined ? null : secondsOfDay(time);
      if (exact === null) return null;
      return enableSeconds ? exact : exact - (exact % 60);
    };

    // The slots, each under the string a form sends it as, which is also
    // what tells two of them apart: a repeat lands on the entry it repeats.
    const earliest = shown(min);
    const latest = shown(max);
    const slots = new Map<
      string,
      { text: string; off: boolean; ariaLabel?: string | undefined }
    >();
    const generated = () =>
      getTimeSlots({
        // At the times the grid compares, so a `min` with seconds doesn't
        // shift every slot by them and push the last one past `max`.
        min: earliest === null ? min : slotString(earliest, true),
        max: latest === null ? max : slotString(latest, true),
        step,
      });
    for (const time of data ?? generated()) {
      const seconds = shown(time);
      if (seconds === null) continue;
      const key = slotString(seconds, enableSeconds);
      const date = dateFor(seconds);
      const text = textFor(seconds);
      const off =
        disabled ||
        (earliest !== null && seconds < earliest) ||
        (latest !== null && seconds > latest) ||
        // A time the day's clock change skips isn't a time that day.
        toIsoTime(date, enableSeconds) !== key ||
        Boolean(unselectableTimes?.(date));
      slots.set(key, {
        text,
        off,
        ariaLabel: getSlotLabel?.(date, text, { isDisabled: off }),
      });
    }

    const checked = value ? toIsoTime(value, enableSeconds) : null;

    // Built at the pick, so a grid left open past midnight with nothing
    // picked still reports the day it was picked on.
    const pick = (key: string) => commit(dateFor(secondsOfDay(key) as number));

    // The checked slot's own click clears it, and stops the group from
    // reading the click as a pick.
    const clear = (event: React.MouseEvent<HTMLButtonElement>) => {
      event.preventDefault();
      commit(null);
    };

    const gridClass = usePrefixedClassNames('time-grid');
    const columnStyle = viewportCountStyle(
      'time-grid-columns',
      [
        columnsFullhd,
        columnsWidescreen,
        columnsDesktop,
        columnsTablet,
        columnsMobile,
        columns,
      ].map(wholeCount)
    );

    // The slots are one control: an arrow key moves focus between them, and
    // the caller hears it enter and leave the grid.
    const focusWithin = useFocusWithin(props.onFocus, props.onBlur);

    // The props are spread first, so the name and the state a screen reader
    // relies on win over anything a spread object passes along.
    let content: React.ReactNode = (
      <>
        {/* Before the grid, which Bulma gives a bottom margin when it
            isn't its parent's last child. */}
        {name !== undefined && (
          <input
            type="hidden"
            name={name}
            form={form}
            disabled={disabled}
            value={checked !== null && slots.has(checked) ? checked : ''}
          />
        )}
        <SegmentedControl
          aria-labelledby={ariaLabelledBy}
          {...localeScope.rootAttrs}
          {...props}
          {...focusWithin}
          ref={setGroupRef}
          aria-label={props['aria-label'] || (named ? undefined : t.chooseTime)}
          aria-describedby={describedBy}
          // The color you gave, not the default, which isn't a state.
          aria-invalid={fieldInvalid(
            message,
            colorProp,
            messageColor,
            props['aria-invalid']
          )}
          aria-disabled={disabled || undefined}
          value={checked}
          onChange={pick}
          color={color}
          size={size}
          hasAddons={false}
          className={classNames(gridClass, className)}
          style={{ ...columnStyle, ...style }}
        >
          {Array.from(slots, ([key, slot]) => (
            <SegmentedControl.Segment
              key={key}
              value={key}
              isDisabled={slot.off}
              aria-label={slot.ariaLabel}
              onClick={allowDeselect && key === checked ? clear : undefined}
            >
              {slot.text}
            </SegmentedControl.Segment>
          ))}
        </SegmentedControl>
      </>
    );

    if (rendersOwnControl('TimeGrid', { insideControl })) {
      content = <Control>{content}</Control>;
    }

    if (ownField) {
      return (
        <Field
          label={label}
          labelSize={labelSize}
          labelProps={fieldLabelProps}
          horizontal={horizontal}
          className={fieldClassName}
        >
          {content}
          {messageEl}
        </Field>
      );
    }

    return (
      <>
        {content}
        {messageEl}
      </>
    );
  }
);

/**
 * The `TimeGrid` component renders a grid of time slots as buttons where one can be picked, the way a booking flow offers its free times.
 *
 * It's a `SegmentedControl` laid out as a grid, so to a screen reader it's a
 * radio group: one tab stop, the arrow keys move to the next or previous
 * slot that can be picked and check it, Home and End go to the first and
 * last, and Space checks the focused one. It takes and reports the `Date`
 * that `TimeInput` does, and sends it with a form under `name`.
 *
 * @function
 * @param {TimeGridProps} props - Props for the TimeGrid component.
 * @param {React.Ref<HTMLDivElement>} ref - Forwarded ref to the grid's `<div>`.
 * @returns {JSX.Element} The rendered time grid.
 * @see {@link https://www.w3.org/WAI/ARIA/apg/patterns/radio/ | APG radio group pattern}
 *
 * @example
 * <TimeGrid label="Pick a time" min="09:00" max="17:00" step={30} />
 *
 * @example
 * <TimeGrid
 *   label="Pick a time"
 *   data={['09:00', '09:30', '10:00']}
 *   unselectableTimes={d => d.getHours() === 10}
 *   hourFormat="12"
 *   name="time"
 * />
 */
export const TimeGrid = bindable(TimeGridControl, { empty: null });

TimeGrid.displayName = 'TimeGrid';

export { getTimeSlots };
export type { TimeSlot };
export type { TimeSlotsOptions } from './_pickerInternals/timeSlots';

export default TimeGrid;
