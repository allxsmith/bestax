import React, {
  forwardRef,
  useState,
  useCallback,
  useEffect,
  useRef,
  useMemo,
  useId,
} from 'react';
import {
  classNames,
  prefixedClassNames,
  usePrefixedClassNames,
} from '../helpers/classNames';
import { useBulmaClasses, BulmaClassesProps } from '../helpers/useBulmaClasses';
import { useClassPrefix } from '../helpers/Config';
import { warnIfUnnamed, warnOnce } from '../helpers/devWarnings';
import { useScopedNumberFormat } from '../helpers/localeFormat';
import { useClientLayoutEffect } from '../helpers/useClientLayoutEffect';
import { useFocusWithin } from '../helpers/useFocusWithin';
import { useFormReset } from '../helpers/useFormReset';
import { hoverHandlers } from '../helpers/hoverHandlers';
import { useMergedRef } from '../helpers/mergeRefs';
import { isEventInside } from '../helpers/shadowDom';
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
import { useAutoLabelId } from './useAutoLabelId';
import {
  fieldInvalid,
  splitControlState,
  useFieldMessage,
} from './useFieldMessage';
import { bindable } from './bindable';
import type { FieldBinding } from './fieldBinding';

/** Valid sizes for the Slider component. */
export type SliderSize = 'small' | 'medium' | 'large';

/** Valid colors for the Slider component. */
export type SliderColor =
  'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger';

/** Tooltip display mode for the Slider component. */
export type SliderTooltip = 'auto' | 'always' | 'hidden';

/** Orientation of the Slider component. */
export type SliderOrientation = 'horizontal' | 'vertical';

/**
 * A tick mark displayed along the Slider track.
 */
export interface SliderMark {
  /** Controlled value. */
  value: number;
  /** Optional label rendered below the tick mark. */
  label?: React.ReactNode;
}

/**
 * Shared base props for single and range Slider modes.
 */
interface SliderBaseProps
  extends
    Omit<
      React.InputHTMLAttributes<HTMLInputElement>,
      'color' | 'size' | 'onChange' | 'value' | 'defaultValue'
    >,
    Omit<BulmaClassesProps, 'color' | 'backgroundColor' | 'size'>,
    FormFieldProps {
  /** Field label. Automatically associated with the slider input via `htmlFor` — uses your `id` when provided, otherwise a generated one. In range mode the `htmlFor` targets the low (minimum) thumb, and the label also starts each thumb's name through `aria-labelledby`, as in "Price Minimum value" and "Price Maximum value", unless an `aria-label` or `aria-labelledby` on the Slider takes its place there. Dropped inside an outer `Field`, whose own label associates instead when that `Field` generates a target id (not `grouped`/`hasAddons`, no explicit `labelProps.htmlFor`) and you set no `id` here, naming a range Slider's thumbs the same way. A `Field` label you wire by hand to the low thumb with `labelProps.htmlFor` names the thumbs too when you also give it an `id` there, since the `Field` generates none for it. A development build warns about a Slider nothing names, and about a range one that leaves a thumb named only "Minimum value" or "Maximum value". */
  label?: React.ReactNode;
  /** Props for the label element. An explicit `htmlFor` here overrides the automatic association (no id is generated then). In range mode an `id` here is the one the thumbs' `aria-labelledby` points at, in place of a generated one. */
  labelProps?: React.LabelHTMLAttributes<HTMLLabelElement> & {
    [key: string]: unknown;
  };
  /** Minimum value. */
  min?: number | undefined;
  /** Maximum value. */
  max?: number | undefined;
  /**
   * Step increment (default: 1). The thumb sits on the steps counted from
   * `min`, so when `max` falls between two, the highest value the slider
   * holds is the last step below it, and End takes the thumb there.
   */
  step?: number | undefined;
  /** Size variant. */
  size?: SliderSize | undefined;
  /** Color variant. */
  color?: SliderColor | undefined;
  /** Use rounded track ends. */
  isRounded?: boolean;
  /** Use circular thumb. */
  isCircle?: boolean;
  /**
   * Show current value tooltip. The tooltip doesn't announce its changes:
   * a thumb announces its value as it's moved.
   */
  showOutput?: boolean;
  /**
   * Controls tooltip visibility on the thumb. The tooltip doesn't announce
   * its changes: a thumb announces its value as it's moved.
   */
  tooltip?: SliderTooltip;
  /** Shows tick marks along the track. */
  ticks?: boolean;
  /**
   * Custom labeled marks along the track. Each mark has `{ value: number; label?: ReactNode }`.
   * A mark's label sits inside its tick, so outside forced colors `--bulma-slider-tick-opacity`
   * dims the label along with the tick's line, whatever `--bulma-slider-tick-label-color` is.
   * On a horizontal Slider the labels at `min` and `max` align inward from the track's ends, so
   * they stay inside the Slider. On a vertical one the labels sit to the right of the track, and
   * the Slider keeps margins for them: half a line above and below, and
   * `--bulma-slider-vertical-label-room` (2rem) to the right, where they start. A longer label
   * reaches past that room.
   */
  marks?: SliderMark[];
  /** Orientation of the slider. */
  orientation?: SliderOrientation;
  /**
   * Function to scale the displayed value. With it, and no `getAriaValueText`,
   * the output's text is also the thumb's `aria-valuetext`, whether or not
   * the output shows.
   */
  scale?: (value: number) => number;
  /**
   * Function to generate the `aria-valuetext` attribute. It wins over the
   * text `formatOutput` and `scale` give the thumb, and it gets the value
   * before `scale`.
   */
  getAriaValueText?: (value: number) => string;
  /**
   * Format function for output display. Without it, the output shows the
   * value as it is, or inside a `LocaleProvider` with a `locale`, written
   * the way that locale writes numbers, to at most three decimals. With it,
   * and no `getAriaValueText`, its text is also the thumb's
   * `aria-valuetext`, whether or not the output shows.
   */
  formatOutput?: (value: number) => string;
}

/**
 * Props for the Slider in single-value mode.
 */
export interface SliderSingleProps extends SliderBaseProps {
  /**
   * Enables range mode with two thumbs.
   * @defaultValue false
   */
  range?: false;
  /** Controlled value. */
  value?: number | undefined;
  /**
   * Default value for uncontrolled usage. Without it a single Slider starts at
   * the value it holds nearest 0: 0 itself when 0 is one of its steps, `min`
   * when 0 is below it, or the highest value it holds when 0 is above that. A
   * range Slider starts at `min` and that highest value. A reset of the
   * control's form puts the value back to this, and calls `onChange` with it
   * when that changes the value. A `value` you hold is left as it is, and
   * `onChange` isn't called.
   */
  defaultValue?: number | undefined;
  /** Callback when value changes. */
  onChange?: ((value: number) => void) | undefined;
  /**
   * Minimum distance between thumbs in range mode.
   * @defaultValue 0
   */
  minDistance?: never;
  /** ARIA label(s) for the slider thumb(s), which win over a label, the Slider's own or a surrounding `Field`'s. In range mode each entry is that thumb's whole name, and a thumb without one is named "Minimum value" or "Maximum value", after whatever names the Slider: a label, or in its place an `aria-label` or `aria-labelledby` given to the Slider, as in "Budget Minimum value" and "Budget Maximum value". An `aria-labelledby` set to `undefined` keeps every label out of both names, and a development build then warns that a thumb has only its own name. */
  ariaLabel?: string;
  /**
   * Ties the thumb to one field of a form: `form.field(name)` from
   * `@allxsmith/bestax-forms` makes one, and `FieldBinding` says how to write
   * your own. The form then holds the number, and a field holding none shows as
   * `min`, a change and a blur reach it, and the field's error shows as its
   * `color` and `message`. It takes the place of `name`, `value` and
   * `defaultValue`.
   */
  bind?: FieldBinding<number | null | undefined> | undefined;
}

/**
 * Props for the Slider in range (dual-thumb) mode.
 */
export interface SliderRangeProps extends SliderBaseProps {
  /**
   * Enables range mode with two thumbs.
   * @defaultValue false
   */
  range: true;
  /** Controlled value. */
  value?: [number, number] | undefined;
  /**
   * Default value for uncontrolled usage. Without it the low thumb starts at
   * `min` and the high one at the highest value the slider holds, which is
   * `max` unless `max` falls between two steps. A reset of the control's form
   * puts the value back to this, and calls `onChange` with it when that changes
   * the value. A `value` you hold is left as it is, and `onChange` isn't
   * called.
   * @defaultValue [min, the highest step]
   */
  defaultValue?: [number, number] | undefined;
  /** Callback when value changes. */
  onChange?: ((value: [number, number]) => void) | undefined;
  /**
   * Minimum distance between thumbs in range mode. A thumb moved toward the
   * other stops on the nearest step at least this far from it, so when this
   * isn't a whole number of steps, the thumbs end up a little further apart.
   * Where there isn't that much room, a thumb stops at the slider's end.
   * @defaultValue 0
   */
  minDistance?: number;
  /** ARIA label(s) for the slider thumb(s), which win over a label, the Slider's own or a surrounding `Field`'s. In range mode each entry is that thumb's whole name, and a thumb without one is named "Minimum value" or "Maximum value", after whatever names the Slider: a label, or in its place an `aria-label` or `aria-labelledby` given to the Slider, as in "Budget Minimum value" and "Budget Maximum value". An `aria-labelledby` set to `undefined` keeps every label out of both names, and a development build then warns that a thumb has only its own name. */
  ariaLabel?: [string, string];
  /** Form field name for the low thumb. Use this in range mode so each thumb submits with its own name. */
  nameLow?: string;
  /** Form field name for the high thumb. */
  nameHigh?: string;
  /**
   * Ties both thumbs to one field of a form: `form.field(name)` from
   * `@allxsmith/bestax-forms` makes one, and `FieldBinding` says how to write
   * your own. The form then holds the `[low, high]` pair, and a field holding
   * none shows as `[min, max]`, a change and a blur reach it, and the field's
   * error shows as its `color` and `message`. It takes the place of `name`,
   * `value` and `defaultValue`.
   */
  bind?: FieldBinding<[number, number] | null | undefined> | undefined;
}

/**
 *  Props for the Slider component — a discriminated union of single and range modes.
 * Inside an existing `Control` it renders no `Control` of its own. Inside an
 * outer `Field`, or a `Control` with no `Field` around it, it renders no
 * `Field` of its own either. The exception is `label`, `message`, `horizontal`
 * or `fieldClassName` in that bare `Control`: it keeps a `Field` for them,
 * nested in the `.control`, and warns in development. Wrap the `Control` in a
 * `Field` instead, and set the `label`, `horizontal` and class name on that
 * `Field`.
 * @helperProps Helper props go on the `.slider` wrapper `<div>`, with
 * `className`. The other attributes go on the `<input>`, the low thumb's in
 * range mode, where `form`, `aria-invalid`, `aria-errormessage`,
 * `aria-readonly` and `aria-disabled` go on both thumbs.
 * @extraProp {boolean} [disabled=false] - Whether the slider is disabled.
 * @extraProp {string} [className] - Additional CSS classes.
 * @extraProp {React.Ref<HTMLInputElement>} [ref] - Ref forwarded to the `<input>`, the low thumb's in range mode.
 * @extraProp {React.FocusEventHandler<HTMLInputElement>} [onFocus] - Called once, as focus comes into the control from outside it, and not as it moves between its parts: both thumbs of a `range`.
 * @extraProp {React.FocusEventHandler<HTMLInputElement>} [onBlur] - Called once, as focus leaves the control as a whole, and not as it moves between its parts: both thumbs of a `range`.
 */
export type SliderProps = SliderSingleProps | SliderRangeProps;

/**
 * A number as its digits and the place of the last one, read from the way
 * JavaScript writes it, which is the attribute a browser reads: 0.25 is 25
 * at -2, and 3e-7 is 3 at -7.
 */
function toDecimal(value: number): [bigint, number] {
  const [digits, exponent = '0'] = String(value).split('e');
  const [whole, fraction = ''] = digits.split('.');
  return [BigInt(whole + fraction), Number(exponent) - fraction.length];
}

/**
 * The step from `min` nearest `value` on one side, as a browser counts steps:
 * the last at or below it, or with `up`, the first at or above it; `min` when
 * `value` isn't above `min`. A step that isn't a positive number counts as 1,
 * as the browser counts it, and a bound that isn't a finite number leaves
 * `value` as it is.
 */
function stepFrom(
  min: number,
  value: number,
  step: number,
  up: boolean
): number {
  if (!Number.isFinite(min) || !Number.isFinite(value)) return value;
  if (!(value > min)) return min;
  const size = step > 0 && Number.isFinite(step) ? step : 1;
  // Counted in whole numbers of the finest decimal place the three use, as
  // the browser counts in decimals from the attributes, so 0.3 holds three
  // steps of 0.1, and a max worked out in JavaScript, such as 0.01 * 31 * 3,
  // which is 0.9299999999999999, holds 92 steps of 0.01, not 93.
  const [low, lowPlace] = toDecimal(min);
  const [high, highPlace] = toDecimal(value);
  const [unit, unitPlace] = toDecimal(size);
  const place = Math.min(lowPlace, highPlace, unitPlace);
  const at = (digits: bigint, from: number) =>
    digits * BigInt(10) ** BigInt(from - place);
  const start = at(low, lowPlace);
  const stride = at(unit, unitPlace);
  const span = at(high, highPlace) - start;
  let steps = span / stride;
  if (up && steps * stride < span) steps += BigInt(1);
  const top = Number(`${start + steps * stride}e${place}`);
  // Browsers keep a fraction to fifteen significant digits, so a step of 1/3
  // ends at 10, not 9.999999999999998, and 0.9 is written 0.9. A whole
  // number they keep as it is. Next to a max written with more digits, the
  // fifteen can round a hair above it, as Chromium and WebKit hold it: with
  // a max and step of 0.7 + 0.1, 0.7999999999999999, they hold 0.8.
  return kept(top);
}

/**
 * The highest value a range input with these bounds holds, as browsers write
 * it: the last step from `min` at or below `max`, where a browser puts the
 * thumb when `max` falls between two steps, or `min` when `max` isn't above
 * it.
 */
function highestStep(min: number, max: number, step: number): number {
  return stepFrom(min, max, step, false);
}

/**
 * `value` as browsers keep a number: a fraction to fifteen significant
 * digits, and a whole number as it is.
 */
function kept(value: number): number {
  return Number.isInteger(value) ? value : Number(value.toPrecision(15));
}

/**
 * `a + b`, with a fraction kept to the fifteen significant digits browsers
 * keep, so a float's error, as in 0.2 + 0.1, doesn't move it across a step.
 */
function addKept(a: number, b: number): number {
  return kept(a + b);
}

/**
 * Where a single Slider with no `defaultValue` starts: the value it holds
 * nearest 0, which is where the browser puts the thumb (#2108). That's `min`
 * when 0 is below it, the highest step when 0 is above that, and otherwise
 * the step nearest 0, the higher of two as near, as the browser rounds; 0
 * itself when 0 is a step. Bounds that aren't finite numbers leave it at 0.
 */
function startInRange(min: number, max: number, step: number): number {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return 0;
  const top = highestStep(min, max, step);
  if (0 < min) return min;
  if (0 > top) return top;
  const below = stepFrom(min, 0, step, false);
  const above = stepFrom(min, 0, step, true);
  return above <= -below ? above : below;
}

/**
 * Helper to compute tick positions.
 * If `marks` are provided, those positions are used.
 * If `ticks` is true, generates ticks at every step (capped at 100).
 */
function getTickPositions(
  min: number,
  max: number,
  step: number,
  ticks?: boolean,
  marks?: SliderMark[]
): SliderMark[] {
  if (marks && marks.length > 0) return marks;
  if (!ticks) return [];
  const positions: SliderMark[] = [];
  // Counted up to the highest step the slider holds rather than to `max`, so
  // when `max` falls between two steps the last one still gets its tick
  // (#2109).
  const top = highestStep(min, max, step);
  const count = Math.round((top - min) / step);
  if (count > 100) {
    // Cap at 100 ticks to prevent perf issues
    const tickStep = (max - min) / 100;
    // Skip first (i=0) and last (i=100) — no ticks at endpoints
    for (let i = 1; i < 100; i++) {
      positions.push({ value: min + i * tickStep });
    }
  } else {
    // Skip first (i=0), and the last step (i=count) when it is `max`, so
    // there are no ticks at the endpoints. A last step within a millionth of
    // a step of `max` counts as `max`: the gap is a float's error, as when
    // `max` or `min` is worked out as `min + 3 * step` or 0.1 + 0.2, and a
    // tick there would sit at the end of the track anyway.
    const last = max - top > step / 1e6 ? count : count - 1;
    for (let i = 1; i <= last; i++) {
      positions.push({ value: min + i * step });
    }
  }
  return positions;
}

const SliderControl = forwardRef<HTMLInputElement, SliderProps>(
  (props, ref) => {
    // Pull out fields that differ between the single and range branches
    // *first*, by narrowing on the `range` discriminator. We then destructure
    // the remaining base props from a `SliderBaseProps` view of `props`.
    //
    // Why not destructure everything via `props as SliderRangeProps & SliderSingleProps`?
    // Because intersecting the two halves of a discriminated union collapses
    // overlapping fields (e.g. `range: true & false`, `value: number & [number, number]`,
    // `onChange`, `ariaLabel`) to `never`, which breaks call sites and rest spreads.
    let range: boolean | undefined;
    let controlledValue: number | [number, number] | undefined;
    let defaultValue: number | [number, number] | undefined;
    let onChange:
      ((v: number) => void) | ((v: [number, number]) => void) | undefined;
    let ariaLabel: string | [string, string] | undefined;
    let minDistance = 0;
    let nameLow: string | undefined;
    let nameHigh: string | undefined;
    if (props.range === true) {
      range = true;
      controlledValue = props.value;
      defaultValue = props.defaultValue;
      onChange = props.onChange;
      ariaLabel = props.ariaLabel;
      minDistance = props.minDistance ?? 0;
      nameLow = props.nameLow;
      nameHigh = props.nameHigh;
    } else {
      range = props.range;
      controlledValue = props.value;
      defaultValue = props.defaultValue;
      onChange = props.onChange;
      ariaLabel = props.ariaLabel;
    }

    // Destructure base / shared props from a `SliderBaseProps` view. None of
    // these fields differ between the two branches, so this view is safe.
    const {
      label,
      labelSize,
      labelProps,
      horizontal,
      message,
      messageColor,
      fieldClassName,
      min = 0,
      max = 100,
      step = 1,
      size,
      color,
      isRounded = false,
      isCircle = false,
      disabled: disabledProp,
      showOutput = false,
      tooltip,
      ticks,
      marks,
      orientation = 'horizontal',
      scale,
      getAriaValueText,
      formatOutput,
      className,
      // Strip the discriminated/union fields from `restProps` so they don't
      // flow back into `useBulmaClasses` / spread onto inputs.
      range: _range,
      value: _value,
      defaultValue: _defaultValue,
      onChange: _onChange,
      ariaLabel: _ariaLabel,
      minDistance: _minDistance,
      nameLow: _nameLow,
      nameHigh: _nameHigh,
      ...restProps
    } = props as SliderBaseProps & {
      range?: boolean;
      value?: number | [number, number];
      defaultValue?: number | [number, number];
      onChange?: (v: never) => void;
      ariaLabel?: string | [string, string];
      minDistance?: number;
      nameLow?: string;
      nameHigh?: string;
    };
    void _range;
    void _value;
    void _defaultValue;
    void _onChange;
    void _ariaLabel;
    void _minDistance;
    void _nameLow;
    void _nameHigh;

    const disabled = useFieldsetDisabled(disabledProp);
    const insideField = useInsideField();
    const insideControl = useInsideControl();
    const ownField = rendersOwnField('Slider', {
      insideField,
      insideControl,
      label,
      message,
      horizontal,
      fieldClassName,
    });
    const { bulmaHelperClasses, rest } = useBulmaClasses(restProps);
    // In range mode the low thumb carries `rest` (and any user id), so the
    // label's `for` targets it.
    const { controlId, fieldLabelProps, labelId } = useAutoLabelId({
      label,
      id: restProps.id,
      labelProps,
      rendersLabel: ownField,
      needsLabelId: !!range,
    });

    // A range thumb's default name is an `aria-label`, which outranks the
    // label's `for`, so a label naming the Slider reaches each thumb through
    // `aria-labelledby` instead: the label, then a hidden span holding the
    // thumb's own text, as in "Price Minimum value" (#981). An `ariaLabel`
    // entry is that thumb's whole name and wins.
    const thumbTextId = useId();
    const thumbLabels = range
      ? (ariaLabel as [string, string] | undefined)
      : undefined;
    // A caller's `aria-label` or `aria-labelledby` names the Slider in the
    // label's place, so both thumbs read it before their own text. They are
    // routed here rather than spread, since the spread reaches only the low
    // thumb and would leave the pair with two unrelated names. Presence for
    // aria-labelledby, as on a group (#974): the caller's key takes the naming
    // over whatever its value, so an undefined one keeps every label out and
    // leaves both thumbs their bare text. A non-empty one wins over an
    // aria-label, as it does in the browser's name computation.
    const {
      'aria-label': callerLabel,
      'aria-labelledby': callerLabelledBy,
      ...thumbRest
    } = rest;
    const callerNamed = !!callerLabel || 'aria-labelledby' in rest;
    const stemRef = callerLabelledBy || (callerNamed ? undefined : labelId);
    const stemText = stemRef ? undefined : callerLabel;
    const nameThumb = (
      own: string | undefined,
      text: string,
      textId: string
    ) => {
      const wired = !!stemRef && !own;
      return {
        text,
        textId,
        wired,
        // Named by its own text alone, as in "Minimum value".
        generic: !wired && !own && !stemText,
        aria: wired
          ? { 'aria-labelledby': `${stemRef} ${textId}` }
          : { 'aria-label': own || (stemText ? `${stemText} ${text}` : text) },
      };
    };
    const lowThumb = nameThumb(
      thumbLabels?.[0],
      'Minimum value',
      `${thumbTextId}-min`
    );
    const highThumb = nameThumb(
      thumbLabels?.[1],
      'Maximum value',
      `${thumbTextId}-max`
    );
    // A range Slider always names its thumbs, so in development it warns when
    // a thumb's name would be its own text alone.
    const genericThumbs = !!range && (lowThumb.generic || highThumb.generic);

    // Resolve tooltip mode: explicit tooltip prop takes precedence, else showOutput maps to 'auto'
    const tooltipMode: SliderTooltip =
      tooltip ?? (showOutput ? 'auto' : 'hidden');

    // --- Range mode state ---
    const [internalRange, setInternalRange] = useState<[number, number]>(() =>
      range
        ? ((defaultValue as [number, number]) ?? [
            min,
            // Where the browser puts the high thumb, `max` unless `max` is
            // off the step grid (#2102).
            highestStep(min, max, step),
          ])
        : [min, min]
    );
    const [internalSingle, setInternalSingle] = useState<number>(() =>
      !range ? ((defaultValue as number) ?? startInRange(min, max, step)) : 0
    );
    // Hover and focus each keep their own flag. One ending must not hide
    // the tooltip while the other still holds (#2362).
    const [pointerOnLow, setPointerOnLow] = useState(false);
    const [focusedLow, setFocusedLow] = useState(false);
    const [pointerOnHigh, setPointerOnHigh] = useState(false);
    const [focusedHigh, setFocusedHigh] = useState(false);
    const showTooltip = pointerOnLow || focusedLow;
    const showTooltipHigh = pointerOnHigh || focusedHigh;
    // The hover that shows each thumb's tooltip. The only thumb's, or the low
    // one's, goes after the caller's props there, so the caller's own mouse
    // handlers run as well rather than replacing these.
    const hover = hoverHandlers<HTMLInputElement>(setPointerOnLow, rest);
    const hoverHigh = hoverHandlers<HTMLInputElement>(setPointerOnHigh);
    const inputRef = useRef<HTMLInputElement>(null);
    // A range's two thumbs are one control: the caller's handlers hear focus
    // enter and leave the pair, from either thumb, as the low thumb's event.
    const rangeFocus = useFocusWithin<HTMLElement>(rest.onFocus, rest.onBlur, {
      target: inputRef,
      currentTarget: inputRef,
    });
    const inputHighRef = useRef<HTMLInputElement>(null);
    const outputRef = useRef<HTMLOutputElement>(null);
    const outputHighRef = useRef<HTMLOutputElement>(null);
    const wrapperRef = useRef<HTMLDivElement>(null);
    const [flipped, setFlipped] = useState(false);
    const [flippedHigh, setFlippedHigh] = useState(false);
    const [nudgeX, setNudgeX] = useState(0);
    const [nudgeXHigh, setNudgeXHigh] = useState(0);
    const [verticalFlippedLeft, setVerticalFlippedLeft] = useState(false);

    const isControlled = controlledValue !== undefined;

    // Current values
    const currentRange: [number, number] = range
      ? isControlled
        ? (controlledValue as [number, number])
        : internalRange
      : [0, 0];
    const currentSingle: number = !range
      ? isControlled
        ? (controlledValue as number)
        : internalSingle
      : 0;

    // Progress percentages
    const progressSingle = !range
      ? ((currentSingle - min) / (max - min)) * 100
      : 0;
    const progressLow = range
      ? ((currentRange[0] - min) / (max - min)) * 100
      : 0;
    const progressHigh = range
      ? ((currentRange[1] - min) / (max - min)) * 100
      : 0;

    // Scale helper
    const scaleValue = useCallback(
      (v: number) => (scale ? scale(v) : v),
      [scale]
    );

    // Format helper: the caller's, else the locale's, else the number as is.
    const formatNumber = useScopedNumberFormat();
    const writeNumber = useCallback(
      (v: number) => (formatNumber ? formatNumber(v) : v.toString()),
      [formatNumber]
    );
    const formatValue = useCallback(
      (v: number) => {
        const scaled = scaleValue(v);
        return formatOutput ? formatOutput(scaled) : writeNumber(scaled);
      },
      [formatOutput, scaleValue, writeNumber]
    );

    // A reset of the form puts the thumbs back where `defaultValue` has them,
    // or where a Slider with none starts. A held value stays as its owner has
    // it.
    useFormReset(inputRef, () => {
      if (isControlled) return;
      if (range) {
        const back = (defaultValue as [number, number] | undefined) ?? [
          min,
          highestStep(min, max, step),
        ];
        setInternalRange(back);
        if (back[0] !== currentRange[0] || back[1] !== currentRange[1]) {
          (onChange as ((v: [number, number]) => void) | undefined)?.(back);
        }
        return;
      }
      const back =
        (defaultValue as number | undefined) ?? startInRange(min, max, step);
      setInternalSingle(back);
      if (back !== currentSingle) {
        (onChange as ((v: number) => void) | undefined)?.(back);
      }
    });

    // --- Handlers ---
    const handleSingleChange = useCallback(
      (e: React.ChangeEvent<HTMLInputElement>) => {
        const newValue = parseFloat(e.target.value);
        if (!isControlled) setInternalSingle(newValue);
        (onChange as ((v: number) => void) | undefined)?.(newValue);
      },
      [isControlled, onChange]
    );

    // A thumb stops on the nearest step at least `minDistance` from the
    // other, since the browser holds it on a step, and an off-grid stop would
    // report a value it isn't at (#2141). The low thumb never goes below
    // `min`, and the high one never past the highest step, or past the low
    // thumb's value when that is higher.
    const handleRangeLowChange = useCallback(
      (e: React.ChangeEvent<HTMLInputElement>) => {
        const raw = parseFloat(e.target.value);
        const clamped = Math.max(
          min,
          Math.min(
            raw,
            highestStep(min, addKept(currentRange[1], -minDistance), step)
          )
        );
        const newRange: [number, number] = [clamped, currentRange[1]];
        if (!isControlled) setInternalRange(newRange);
        (onChange as ((v: [number, number]) => void) | undefined)?.(newRange);
      },
      [isControlled, onChange, currentRange, minDistance, min, step]
    );

    const handleRangeHighChange = useCallback(
      (e: React.ChangeEvent<HTMLInputElement>) => {
        const raw = parseFloat(e.target.value);
        const clamped = Math.max(
          raw,
          Math.min(
            stepFrom(min, addKept(currentRange[0], minDistance), step, true),
            Math.max(highestStep(min, max, step), currentRange[0])
          )
        );
        const newRange: [number, number] = [currentRange[0], clamped];
        if (!isControlled) setInternalRange(newRange);
        (onChange as ((v: [number, number]) => void) | undefined)?.(newRange);
      },
      [isControlled, onChange, currentRange, minDistance, min, max, step]
    );

    // Home and End on a single Slider's thumb. A range's thumbs leave them to
    // the browser, which moves a thumb to its end, and their change handlers
    // keep it from passing the other thumb, as they do for the arrow keys.
    const handleKeyDown = useCallback(
      (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Home') {
          e.preventDefault();
          if (!isControlled) setInternalSingle(min);
          (onChange as ((v: number) => void) | undefined)?.(min);
        } else if (e.key === 'End') {
          e.preventDefault();
          // The highest value the input holds, `max` itself unless `max` is
          // off the step grid, as the browser's own End does (#2001).
          const top = highestStep(min, max, step);
          if (!isControlled) setInternalSingle(top);
          (onChange as ((v: number) => void) | undefined)?.(top);
        }
      },
      [isControlled, onChange, min, max, step]
    );

    // Tick positions
    const tickPositions = useMemo(
      () => getTickPositions(min, max, step, ticks, marks),
      [min, max, step, ticks, marks]
    );

    const hasLabels = tickPositions.some(t => t.label !== undefined);
    const isVertical = orientation === 'vertical';

    // Compute corrected thumb position CSS calc expression.
    // The browser insets the range input thumb by half its size from each edge,
    // so the tooltip left must account for this to align with the thumb center.
    const thumbVarName = size
      ? `slider-thumb-size-${size}`
      : 'slider-thumb-size';
    const thumbCssVar = `var(--bulma-${thumbVarName})`;
    const effectiveThumbExpr = isCircle
      ? `(${thumbCssVar} * 1.2)`
      : thumbCssVar;
    // Firefox draws a thumb's border outside its size, so its thumb is wider
    // by `--slider-thumb-outset`, which `_slider.scss` sets there (#2346).
    const outsetThumbExpr = `(${effectiveThumbExpr} + var(--slider-thumb-outset, 0px))`;
    // A range thumb at the default or small size takes presses on a box at
    // least 24px square (#2195), and the browser insets the box, so the
    // bubble follows the box. `_slider.scss` gives the same thumbs the box.
    const boxedThumb = range && size !== 'medium' && size !== 'large';
    const travelThumbExpr = boxedThumb
      ? `max(24px, ${outsetThumbExpr})`
      : outsetThumbExpr;

    // Measured from where the track starts: its inline start when
    // horizontal, which is the right edge right to left, where the native
    // range puts its minimum, and its bottom when vertical.
    const getThumbLeft = (progressPct: number) => {
      const fraction = progressPct / 100;
      return `calc(${travelThumbExpr} / 2 + ${fraction} * (100% - ${travelThumbExpr}))`;
    };

    // Vertical tooltip offset: position to the right or left of the thumb
    const verticalTooltipOffset = `calc(50% + ${effectiveThumbExpr} / 2 + 0.5rem)`;

    // The thumb's effective size in px for nudge computation, and the outset
    // Firefox draws it by. The outset is set on the slider and inherited, so
    // one read of the thumb's computed style has both, where reading the
    // slider's too cost a second read on every render.
    const measureThumb = (): { size: number; outset: number } => {
      const el = inputRef.current;
      if (!el) return { size: 0, outset: 0 };
      const style = getComputedStyle(el);
      const outset =
        parseFloat(style.getPropertyValue('--slider-thumb-outset')) || 0;
      const raw = style.getPropertyValue(`--bulma-${thumbVarName}`).trim();
      const value = parseFloat(raw);
      if (isNaN(value)) return { size: 0, outset };
      let px: number;
      if (raw.includes('rem')) {
        const rootFs =
          parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
        px = value * rootFs;
      } else {
        px = value;
      }
      return { size: isCircle ? px * 1.2 : px, outset };
    };

    // The thumb's box in px, which a horizontal bubble's position is measured
    // by, as `travelThumbExpr` is.
    const getThumbTravelPx = (): number => {
      const { size, outset } = measureThumb();
      const px = size + outset;
      return boxedThumb ? Math.max(24, px) : px;
    };

    // Generate wrapper classes
    const classPrefix = useClassPrefix();
    const sliderClasses = usePrefixedClassNames('slider', {
      [`is-${size}`]: size,
      [`is-${color}`]: color,
      'is-rounded': isRounded,
      'is-circle': isCircle,
      'is-disabled': disabled,
      'has-output': tooltipMode !== 'hidden',
      'has-output-always': tooltipMode === 'always',
      'is-vertical': isVertical,
      'is-range': range,
      'has-ticks': tickPositions.length > 0,
      'has-tick-labels': hasLabels,
    });

    const combinedClasses = classNames(
      sliderClasses,
      bulmaHelperClasses,
      className
    );

    // A single Slider is read once it has mounted, since a label outside it,
    // an outer Field's or a `<label htmlFor>` of the caller's, can name it.
    useEffect(() => {
      if (!range) {
        warnIfUnnamed(
          inputRef.current,
          'Slider:unnamed',
          '[bestax-bulma] <Slider> has no accessible name. Pass label, ' +
            'aria-label or aria-labelledby, or point a <label> at its input, ' +
            'so a screen reader can say what the slider sets.'
        );
      } else if (genericThumbs) {
        warnOnce(
          'Slider:unnamed-range',
          '[bestax-bulma] A range <Slider> names a thumb only "Minimum ' +
            'value" or "Maximum value". Pass label, aria-label or ' +
            'aria-labelledby, or ariaLabel with a name for each thumb, so a ' +
            'screen reader can say what the range is for.'
        );
      }
    }, [range, genericThumbs]);

    // The first (or only) input's ref, merged with the caller's. It stays the
    // same function while both refs do, so React doesn't detach and attach it
    // on every render.
    const combinedRef = useMergedRef(inputRef, ref);

    // Escape puts away a bubble that hover or focus shows, without moving
    // either, as WCAG 1.4.13 asks of content that can cover what's around it
    // (#2458): the bubble draws outside the Slider, over a label above it,
    // and a range's two bubbles can cover each other. A thumb's bubble stays
    // away until the pointer comes onto that thumb again or focus arrives on
    // it, as a Tooltip's does. A bubble `always` shows is the page's choice,
    // so Escape leaves it.
    const [dismissedLow, setDismissedLow] = useState(false);
    const [dismissedHigh, setDismissedHigh] = useState(false);
    const autoTipLow = tooltipMode === 'auto' && showTooltip && !dismissedLow;
    const autoTipHigh =
      tooltipMode === 'auto' && showTooltipHigh && !dismissedHigh;

    // Tooltip show/hide for auto mode
    const showTipLow = tooltipMode === 'always' || autoTipLow;
    const showTipHigh = tooltipMode === 'always' || autoTipHigh;

    // Escape is listened for on the document only while a bubble shows, so
    // with none showing the key goes on untouched, to a Modal around the
    // Slider too. With focus on a thumb, the Escape that puts a bubble away
    // is marked used, so a Modal around it waits for the next one, as it
    // does for a Dropdown's menu. With focus elsewhere it puts away the
    // bubble the pointer shows and goes on to what has focus. An IME's Escape
    // cancels its composition and nothing more.
    useEffect(() => {
      if (!autoTipLow && !autoTipHigh) return undefined;
      const wrapper = wrapperRef.current as HTMLDivElement;
      const doc = wrapper.ownerDocument;
      const handleEscape = (e: KeyboardEvent) => {
        if (e.key !== 'Escape' || e.isComposing || e.keyCode === 229) return;
        if (autoTipLow) setDismissedLow(true);
        if (autoTipHigh) setDismissedHigh(true);
        if (isEventInside(e, wrapper)) e.preventDefault();
      };
      doc.addEventListener('keydown', handleEscape);
      return () => doc.removeEventListener('keydown', handleEscape);
    }, [autoTipLow, autoTipHigh]);

    // A new hover or focus on a thumb brings back the bubble Escape put away.
    // Read on the wrapper, where both thumbs' events arrive. A thumb has
    // nothing inside it to move between, so a mouseover on one is the
    // pointer coming onto it.
    const rearmTip = (target: EventTarget) => {
      if (target === inputRef.current) setDismissedLow(false);
      else if (target === inputHighRef.current) setDismissedHigh(false);
    };
    const rearmTips = {
      onFocus: (e: React.FocusEvent<HTMLDivElement>) => rearmTip(e.target),
      onMouseOver: (e: React.MouseEvent<HTMLDivElement>) => rearmTip(e.target),
    };

    // The thumb's value text: `getAriaValueText`'s, or else the output's
    // text when `formatOutput` or `scale` is set.
    const getAriaProps = (value: number) => {
      const ariaProps: Record<string, string> = {};
      if (getAriaValueText) {
        ariaProps['aria-valuetext'] = getAriaValueText(value);
      } else if (formatOutput || scale) {
        // An empty text would hide the value, so the thumb's own number reads.
        const text = formatValue(value);
        if (text) ariaProps['aria-valuetext'] = text;
      }
      return ariaProps;
    };

    // Detect tooltip overflow: flip vertically if clipped at top,
    // nudge horizontally if clipped at left/right edge.
    // We compute the un-nudged tooltip position from the progress %
    // and wrapper rect to avoid feedback loops.
    const computeNudge = useCallback(
      (
        el: HTMLElement,
        wrapper: HTMLElement,
        progressPct: number,
        thumbSizePx: number
      ): number => {
        const wr = wrapper.getBoundingClientRect();
        const tooltipWidth = el.offsetWidth;
        // Corrected center: accounts for thumb inset from track edges. The
        // native range mirrors right to left, so the thumb is that far from
        // the right edge instead, and the nudge, a physical shift, follows.
        const fraction = progressPct / 100;
        const along = thumbSizePx / 2 + fraction * (wr.width - thumbSizePx);
        const centerX =
          getComputedStyle(wrapper).direction === 'rtl'
            ? wr.right - along
            : wr.left + along;
        const tooltipLeft = centerX - tooltipWidth / 2;
        const tooltipRight = centerX + tooltipWidth / 2;
        if (tooltipLeft < wr.left) {
          return wr.left - tooltipLeft; // nudge right
        }
        if (tooltipRight > wr.right) {
          return wr.right - tooltipRight; // nudge left (negative)
        }
        return 0;
      },
      []
    );

    useClientLayoutEffect(() => {
      if (isVertical) return;
      const wrapper = wrapperRef.current;
      const el = outputRef.current;
      if (wrapper && el) {
        const wrapperTop = wrapper.getBoundingClientRect().top;
        const tooltipHeight = el.offsetHeight + 10;
        setFlipped(wrapperTop < tooltipHeight);
        const pct = range ? progressLow : progressSingle;
        const thumbPx = getThumbTravelPx();
        setNudgeX(computeNudge(el, wrapper, pct, thumbPx));
      }
    });

    useClientLayoutEffect(() => {
      if (isVertical || !range) return;
      const wrapper = wrapperRef.current;
      const el = outputHighRef.current;
      if (wrapper && el) {
        const wrapperTop = wrapper.getBoundingClientRect().top;
        const tooltipHeight = el.offsetHeight + 10;
        setFlippedHigh(wrapperTop < tooltipHeight);
        const thumbPx = getThumbTravelPx();
        setNudgeXHigh(computeNudge(el, wrapper, progressHigh, thumbPx));
      }
    });

    // Detect vertical tooltip overflow: flip to left if no space on right
    useClientLayoutEffect(() => {
      if (!isVertical) return;
      const wrapper = wrapperRef.current;
      const el = outputRef.current;
      if (!wrapper || !el) return;
      const wrapperRect = wrapper.getBoundingClientRect();
      const tooltipWidth = el.offsetWidth;
      const thumbPx = measureThumb().size;
      const gap = 8; // 0.5rem
      // Tooltip right edge if placed to the right of the thumb
      const tooltipRightEdge =
        wrapperRect.left +
        wrapperRect.width / 2 +
        thumbPx / 2 +
        gap +
        tooltipWidth;
      setVerticalFlippedLeft(tooltipRightEdge > window.innerWidth);
    });

    // Vertical wrapper style
    const wrapperStyle = isVertical
      ? ({
          height: 'var(--bulma-slider-vertical-height, 200px)',
        } as React.CSSProperties)
      : undefined;

    // Render ticks
    const renderTicks = () => {
      if (tickPositions.length === 0) return null;
      return (
        <div className={prefixedClassNames(classPrefix, 'slider-ticks')}>
          {tickPositions.map((tick, i) => {
            const pct = ((tick.value - min) / (max - min)) * 100;
            // From the inline start, so a right-to-left page puts 0 on the
            // right, where the native thumb sits. Left to right that is `left`.
            const posStyle = isVertical
              ? { bottom: `${pct}%` }
              : { insetInlineStart: `${pct}%` };
            const isEndpoint = tick.value === min || tick.value === max;
            return (
              <span
                key={i}
                className={prefixedClassNames(classPrefix, 'slider-tick', {
                  'is-endpoint': isEndpoint,
                  // The ends' labels align inward (`_slider.scss`, #2444).
                  'is-min': tick.value === min,
                  'is-max': tick.value === max,
                })}
                style={posStyle}
              >
                {tick.label !== undefined && (
                  <span
                    className={prefixedClassNames(
                      classPrefix,
                      'slider-tick-label'
                    )}
                  >
                    {tick.label}
                  </span>
                )}
              </span>
            );
          })}
        </div>
      );
    };

    // The caller's ids go where the other attributes do, on the only thumb
    // or the low one, and the message describes both thumbs.
    const { messageEl, messageId, describedBy } = useFieldMessage(
      message,
      messageColor,
      rest['aria-describedby'] as string | undefined
    );
    const invalid = fieldInvalid(
      message,
      color,
      messageColor,
      rest['aria-invalid']
    );

    // --- Single slider ---
    const sliderElement = !range ? (
      <div
        ref={wrapperRef}
        className={combinedClasses}
        style={wrapperStyle}
        {...rearmTips}
      >
        <input
          ref={combinedRef}
          type="range"
          min={min}
          max={max}
          step={step}
          value={currentSingle}
          disabled={disabled}
          onChange={handleSingleChange}
          onKeyDown={handleKeyDown}
          className={prefixedClassNames(classPrefix, 'slider-input')}
          style={
            {
              '--slider-progress': `${progressSingle}%`,
            } as React.CSSProperties
          }
          aria-valuenow={currentSingle}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-orientation={isVertical ? 'vertical' : undefined}
          aria-label={ariaLabel as string | undefined}
          {...getAriaProps(currentSingle)}
          {...rest}
          {...hover}
          // After the spread, so a caller's onFocus or onBlur runs as well
          // as the tooltip's, rather than replacing it (#2362). Set focused
          // before the caller's handler so a synchronous blur() inside it wins.
          onFocus={e => {
            setFocusedLow(true);
            rest.onFocus?.(e);
          }}
          onBlur={e => {
            setFocusedLow(false);
            rest.onBlur?.(e);
          }}
          // After the spread: an undefined `id` key in rest would wipe it.
          id={controlId}
          aria-describedby={describedBy}
          aria-invalid={invalid}
        />
        {tooltipMode !== 'hidden' && (
          <output
            ref={outputRef}
            // An output is a live region, and the thumb announces the value
            // as it changes, so this one doesn't announce it again.
            aria-live="off"
            className={prefixedClassNames(classPrefix, 'slider-output', {
              'is-visible': showTipLow,
              'is-flipped': flipped,
              'is-flipped-left': isVertical && verticalFlippedLeft,
            })}
            style={
              isVertical
                ? ((verticalFlippedLeft
                    ? {
                        bottom: getThumbLeft(progressSingle),
                        right: verticalTooltipOffset,
                        left: 'auto',
                      }
                    : {
                        bottom: getThumbLeft(progressSingle),
                        left: verticalTooltipOffset,
                        right: 'auto',
                      }) as React.CSSProperties)
                : ({
                    insetInlineStart: getThumbLeft(progressSingle),
                    transform: `translateX(calc(var(--slider-output-shift, -50%) + ${nudgeX}px))`,
                    '--slider-output-arrow-offset': `calc(50% - ${nudgeX}px)`,
                  } as React.CSSProperties)
            }
          >
            {formatValue(currentSingle)}
          </output>
        )}
        {renderTicks()}
      </div>
    ) : (
      // --- Range slider ---
      <div
        ref={wrapperRef}
        className={combinedClasses}
        style={wrapperStyle}
        {...rearmTips}
        onFocus={e => {
          rearmTips.onFocus(e);
          rangeFocus.onFocus(e);
        }}
        onBlur={rangeFocus.onBlur}
      >
        {/* Visible track background */}
        <div
          className={prefixedClassNames(classPrefix, 'slider-track')}
          style={
            isVertical
              ? ({
                  '--slider-progress-low': `${progressLow}%`,
                  '--slider-progress-high': `${progressHigh}%`,
                } as React.CSSProperties)
              : ({
                  '--slider-progress-low': `${progressLow}%`,
                  '--slider-progress-high': `${progressHigh}%`,
                } as React.CSSProperties)
          }
        />
        {/* Low thumb. nameLow overrides any `name` from rest so each thumb has its own form field. */}
        <input
          ref={combinedRef}
          type="range"
          min={min}
          max={max}
          step={step}
          value={currentRange[0]}
          disabled={disabled}
          onChange={handleRangeLowChange}
          className={prefixedClassNames(
            classPrefix,
            'slider-input',
            'slider-input-low'
          )}
          aria-valuenow={currentRange[0]}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-orientation={isVertical ? 'vertical' : undefined}
          {...lowThumb.aria}
          {...getAriaProps(currentRange[0])}
          {...thumbRest}
          {...hover}
          // After the spread, in place of the caller's handlers, which are
          // on the wrapper for both thumbs.
          onFocus={() => setFocusedLow(true)}
          onBlur={() => setFocusedLow(false)}
          id={controlId}
          aria-describedby={describedBy}
          aria-invalid={invalid}
          {...(nameLow !== undefined ? { name: nameLow } : {})}
        />
        {/* High thumb */}
        <input
          ref={inputHighRef}
          type="range"
          min={min}
          max={max}
          step={step}
          value={currentRange[1]}
          disabled={disabled}
          onChange={handleRangeHighChange}
          {...hoverHigh}
          onFocus={() => setFocusedHigh(true)}
          onBlur={() => setFocusedHigh(false)}
          className={prefixedClassNames(
            classPrefix,
            'slider-input',
            'slider-input-high'
          )}
          aria-valuenow={currentRange[1]}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-orientation={isVertical ? 'vertical' : undefined}
          {...highThumb.aria}
          {...getAriaProps(currentRange[1])}
          // The state a caller reports is the whole range's (#2930), and so is
          // the form it posts to (#3145), so the high thumb takes them too.
          {...splitControlState(thumbRest).control}
          form={thumbRest.form}
          aria-readonly={thumbRest['aria-readonly']}
          aria-disabled={thumbRest['aria-disabled']}
          aria-describedby={messageId}
          aria-invalid={invalid}
          name={nameHigh}
        />
        {/* Each wired thumb's own text, read after the label. A hidden element
            still names whatever points aria-labelledby at it. */}
        {[lowThumb, highThumb].map(
          thumb =>
            thumb.wired && (
              <span key={thumb.textId} id={thumb.textId} hidden>
                {thumb.text}
              </span>
            )
        )}
        {/* Low tooltip */}
        {tooltipMode !== 'hidden' && (
          <output
            ref={outputRef}
            aria-live="off"
            className={prefixedClassNames(
              classPrefix,
              'slider-output',
              'slider-output-low',
              {
                'is-visible': showTipLow,
                'is-flipped': flipped,
                'is-flipped-left': isVertical && verticalFlippedLeft,
              }
            )}
            style={
              isVertical
                ? ((verticalFlippedLeft
                    ? {
                        bottom: getThumbLeft(progressLow),
                        right: verticalTooltipOffset,
                        left: 'auto',
                      }
                    : {
                        bottom: getThumbLeft(progressLow),
                        left: verticalTooltipOffset,
                        right: 'auto',
                      }) as React.CSSProperties)
                : ({
                    insetInlineStart: getThumbLeft(progressLow),
                    transform: `translateX(calc(var(--slider-output-shift, -50%) + ${nudgeX}px))`,
                    '--slider-output-arrow-offset': `calc(50% - ${nudgeX}px)`,
                  } as React.CSSProperties)
            }
          >
            {formatValue(currentRange[0])}
          </output>
        )}
        {/* High tooltip */}
        {tooltipMode !== 'hidden' && (
          <output
            ref={outputHighRef}
            aria-live="off"
            className={prefixedClassNames(
              classPrefix,
              'slider-output',
              'slider-output-high',
              {
                'is-visible': showTipHigh,
                'is-flipped': flippedHigh,
                'is-flipped-left': isVertical && verticalFlippedLeft,
              }
            )}
            style={
              isVertical
                ? ((verticalFlippedLeft
                    ? {
                        bottom: getThumbLeft(progressHigh),
                        right: verticalTooltipOffset,
                        left: 'auto',
                      }
                    : {
                        bottom: getThumbLeft(progressHigh),
                        left: verticalTooltipOffset,
                        right: 'auto',
                      }) as React.CSSProperties)
                : ({
                    insetInlineStart: getThumbLeft(progressHigh),
                    transform: `translateX(calc(var(--slider-output-shift, -50%) + ${nudgeXHigh}px))`,
                    '--slider-output-arrow-offset': `calc(50% - ${nudgeXHigh}px)`,
                  } as React.CSSProperties)
            }
          >
            {formatValue(currentRange[1])}
          </output>
        )}
        {renderTicks()}
      </div>
    );

    let content = sliderElement;

    if (rendersOwnControl('Slider', { insideControl })) {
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
 * The `Slider` component provides a range slider input for selecting values within a range.
 *
 * @function
 * @param {SliderProps} props - Props for the Slider component.
 * @returns {JSX.Element} The rendered slider element.
 *
 * @example
 * // Basic slider
 * <Slider label="Volume" defaultValue={50} />
 *
 * @example
 * // Range slider
 * <Slider
 *   range
 *   label="Price"
 *   defaultValue={[20, 80]}
 *   onChange={([low, high]) => {}}
 * />
 */
export const Slider = bindable(SliderControl, {
  empty: ({ range, min = 0, max = 100 }: SliderProps) =>
    range ? [min, max] : min,
});

Slider.displayName = 'Slider';

export default Slider;
