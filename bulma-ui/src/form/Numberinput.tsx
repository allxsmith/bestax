import React, {
  forwardRef,
  useState,
  useCallback,
  useEffect,
  useRef,
} from 'react';
import { flushSync } from 'react-dom';
import type { JSX } from 'react';
import { classNames, usePrefixedClassNames } from '../helpers/classNames';
import { useMergedRef } from '../helpers/mergeRefs';
import { useControlled } from '../helpers/useControlled';
import { useFormReset } from '../helpers/useFormReset';
import { useBulmaClasses, BulmaClassesProps } from '../helpers/useBulmaClasses';
import { warnIfUnnamed } from '../helpers/devWarnings';
import {
  useFieldsetDisabled,
  useInsideField,
  useInsideControl,
} from './FormContext';
import { Field } from './Field';
import { FormFieldProps } from './fieldProps';
import { useAutoLabelId } from './useAutoLabelId';
import { fieldInvalid, useFieldMessage } from './useFieldMessage';
import { bindable } from './bindable';
import type { FieldBinding } from './fieldBinding';

/** Valid sizes for the Numberinput component. */
export type NumberinputSize = 'small' | 'medium' | 'large';

/** Valid colors for the Numberinput wrapper and control buttons. */
export type NumberinputColor =
  | 'primary'
  | 'link'
  | 'info'
  | 'success'
  | 'warning'
  | 'danger'
  | 'light'
  | 'dark';

/** Valid colors for the Numberinput inner input element. */
export type NumberinputInputColor =
  'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger';

/** Position of the increment/decrement control buttons. */
export type NumberinputControlsPosition = 'left' | 'right' | 'both';

/** Visual variant for the Numberinput controls. */
export type NumberinputVariant = 'plusminus' | 'stepper';

/** The buttons' names, in your app's language. */
export interface NumberinputLabels {
  /**
   * Names the button that raises the value. An empty string counts as none.
   * @defaultValue 'Increase value'
   */
  increase?: string;
  /**
   * Names the button that lowers the value. An empty string counts as none.
   * @defaultValue 'Decrease value'
   */
  decrease?: string;
}

/**
 * Props for the Numberinput component.
 * @helperProps Helper props go on the outer `.numberinput` `<div>`, with
 * `className`. The other attributes go on the `<input>`.
 * @extraProp {string} [className] - Additional CSS classes.
 * @extraProp {React.Ref<HTMLElement>} [ref] - Ref forwarded to the input element.
 */
export interface NumberinputProps
  extends
    Omit<
      React.InputHTMLAttributes<HTMLInputElement>,
      'color' | 'size' | 'onChange' | 'value' | 'defaultValue' | 'type'
    >,
    Omit<BulmaClassesProps, 'color' | 'backgroundColor' | 'size'>,
    FormFieldProps {
  /** Field label. Automatically associated with the number input via `htmlFor` — uses your `id` when provided, otherwise a generated one. Dropped inside an outer `Field`, whose own label associates instead when that `Field` generates a target id (not `grouped`/`hasAddons`, no explicit `labelProps.htmlFor`) and you set no `id` here. Not rendered either by a plusminus `bare` Numberinput outside a `Field`. A development build warns about a Numberinput nothing names. */
  label?: React.ReactNode;
  /** Props for the label element. An explicit `htmlFor` here overrides the automatic association (no id is generated then). */
  labelProps?: React.LabelHTMLAttributes<HTMLLabelElement> & {
    [key: string]: unknown;
  };
  /** Controlled value. With `allowEmpty`, `null` is an empty field. */
  value?: number | undefined;
  /**
   * Default value for uncontrolled usage. With `allowEmpty`, `null` is an empty
   * field. A reset of the control's form puts the value back to this, and calls
   * `onChange` with it when that changes the value, as given: a default outside
   * `min` and `max` isn't clamped. Without `allowEmpty`, `onChange` only takes
   * a number, so a reset that empties the field isn't reported. A `value` you
   * hold is left as it is, and `onChange` isn't called.
   */
  defaultValue?: number | undefined;
  /**
   * Lets the field be emptied. With `true`, a cleared field stays empty,
   * `onChange` is called with `null` for it, and `value` and `defaultValue`
   * take `null` for an empty field too. Hold the `null` it reports in a
   * `value` you control, and not the old number, which goes straight back in
   * the field. A `value` that goes back to `undefined` after you gave one is
   * an empty field as well, where an `undefined` from the start leaves the
   * value to the Numberinput.
   * Without it, Enter or leaving a cleared field puts the last value back and
   * `onChange` only ever gets a number. An empty field has no number to hold
   * to `min` and `max`, and a step from it starts at 0.
   * @defaultValue false
   */
  allowEmpty?: false | undefined;
  /** Minimum allowed value. */
  min?: number | undefined;
  /** Maximum allowed value. */
  max?: number | undefined;
  /** Step increment (default: 1). */
  step?: number | undefined;
  /** Size variant. */
  size?: NumberinputSize | undefined;
  /** Color variant for buttons. */
  color?: NumberinputColor | undefined;
  /**
   * Color of the input field itself. With a `message`, `danger` also marks the
   * input `aria-invalid`. The buttons' `color` counts there only without this.
   */
  inputColor?: NumberinputInputColor;
  /** Position of +/- buttons. */
  controlsPosition?: NumberinputControlsPosition;
  /** Use rounded buttons. */
  controlsRounded?: boolean;
  /** Uses compact button spacing. */
  compact?: boolean;
  /**
   * Renders the plusminus controls without a `.field` row of their own, so
   * they join the row of a `Field` with `hasAddons` or `grouped` they sit
   * in. On by default inside a `Field`, unless a `Control` is anywhere above
   * it: a `Control` stacks its children, so there the controls keep their
   * own row. Bare plusminus controls render no `message`, so put help text
   * after that row yourself.
   * @defaultValue auto
   */
  bare?: boolean;
  /**
   * Style variant for the control buttons. A `"stepper"` stacks them, each
   * half the input's height. At the default and small sizes each takes the
   * rest of its 24px target from a transparent band out past the stepper, up
   * from the increase button and down from the decrease one: 5px past a
   * default stepper and 10px past a small one. So leave that room above and
   * below it, and between two stacked steppers. A band takes presses from
   * text or a plain link that close, while a Bulma control or button right
   * below paints over the decrease band and keeps its own.
   */
  variant?: NumberinputVariant;
  /** The buttons' names, in your app's language, in both variants. */
  labels?: NumberinputLabels;
  /** Whether the input is disabled. */
  disabled?: boolean | undefined;
  /**
   * Shows the value and lets nothing change it: no typing, and the buttons
   * are disabled and the arrow keys do nothing. The field still takes focus
   * and its value still posts with a form. To stop only typing and keep the
   * buttons, use `editable={false}`. Beside `editable={false}`, `readOnly`
   * stops the buttons too, and an explicit `readOnly={false}` lets the input
   * be typed in.
   */
  readOnly?: boolean | undefined;
  /**
   * Whether the input can be typed in. With `false` the input is `readOnly`,
   * so nothing can be typed or pasted, but the arrow keys and the buttons
   * still change the value, and a screen reader announces the field as
   * read-only all the same. Say that the buttons set it in its label, or in
   * its `message` where it renders one.
   */
  editable?: boolean;
  /**
   * Shows a loading spinner on the input's control.
   * Under `prefers-reduced-motion: reduce` the spinner stops and stays
   * drawn (with bestax's CSS loaded).
   * Use this rather than `isLoading` on a `Control` around the Numberinput:
   * that spinner sits at the `Control`'s right edge, on top of whichever
   * button is there, while this one stays inside the input.
   * The spinner is only drawn, so a screen reader hears nothing of it. Say
   * that the field is loading in its `message` as well, where it renders
   * one, or in text you tie to the input with `aria-describedby`, which a
   * screen reader reads when the input takes focus.
   * A load that starts while the user is in the field, such as a search as
   * they type, isn't reliably heard without a live region, such as a
   * `role="status"` element.
   */
  isLoading?: boolean;
  /** Enables exponential step increments when holding buttons. */
  exponential?: boolean;
  /**
   * Called with the new value, within `min` and `max`. While the field is
   * edited it isn't called for a number typed outside them, such as the `2`
   * of `25` when `min` is 10: Enter or leaving the field clamps that number
   * and calls it, and a step toward `min` and `max` calls it with the nearer
   * one, while a step away from them does nothing. It isn't called either while the field is empty or holds text
   * that isn't a number yet, such as a lone `-`: Enter or leaving the field
   * puts the last value back, and a step starts from the last value. With
   * `allowEmpty` that changes for an empty field: it stays empty, and this is
   * called with `null`.
   */
  onChange?: ((value: number) => void) | undefined;
  /** A field of a form takes `NumberinputBoundProps`, whose `onChange` can get `null`. */
  bind?: undefined;
}

/**
 * Props for a Numberinput that can be empty, with `allowEmpty`. They're
 * `NumberinputProps` with `null` for an empty field in `value`,
 * `defaultValue` and `onChange`.
 */
export interface NumberinputEmptyProps extends Omit<
  NumberinputProps,
  'allowEmpty' | 'value' | 'defaultValue' | 'onChange'
> {
  /**
   * Lets the field be emptied: a cleared field stays empty and `onChange` is
   * called with `null` for it.
   */
  allowEmpty: true;
  /**
   * Controlled value, or `null` for an empty field. An `undefined` after a
   * value you gave is an empty field too, and an `undefined` from the start
   * leaves the value to the Numberinput.
   */
  value?: number | null | undefined;
  /**
   * Default value for uncontrolled usage, or `null` for an empty field. A reset
   * of the control's form puts the value back to this, and calls `onChange`
   * with it when that changes the value, as given: a default outside `min` and
   * `max` isn't clamped. A `value` you hold is left as it is, and `onChange`
   * isn't called.
   */
  defaultValue?: number | null | undefined;
  /**
   * Called with the new value, within `min` and `max`, or with `null` once
   * the field is cleared. It isn't called while the field holds text that
   * isn't a number yet, such as a lone `-`, or a number typed outside `min`
   * and `max`, as without `allowEmpty`.
   */
  onChange?: ((value: number | null) => void) | undefined;
}

/**
 * Props for a Numberinput bound to a field of a form with `bind`. The form
 * holds the value, and the field can always be emptied, so `onChange` is
 * called with `null` for that.
 */
export interface NumberinputBoundProps extends Omit<
  NumberinputEmptyProps,
  'allowEmpty' | 'value' | 'defaultValue' | 'bind'
> {
  /** On whatever you pass: a field of a form can always be emptied. */
  allowEmpty?: true | undefined;
  /** The field holds the value. */
  value?: undefined;
  /** The form's default values hold this. */
  defaultValue?: undefined;
  /**
   * Ties the input to one field of a form: `form.field(name)` from
   * `@allxsmith/bestax-forms` makes one, and `FieldBinding` says how to write
   * your own. The form then holds a number, or `null` for an empty field, a change and a blur reach it, and the
   * field's error shows as its `color` and `message`. It takes the place of
   * `name`, `value` and `defaultValue`. The field can always be emptied, as
   * with `allowEmpty`, so `onChange` can get `null`. An error turns the input
   * red as well as the buttons.
   */
  bind: FieldBinding<number | null | undefined>;
}

/**
 * What a Numberinput takes: `NumberinputProps`, `NumberinputEmptyProps` with
 * `allowEmpty`, or `NumberinputBoundProps` with `bind`.
 * @helperProps Helper props go on the outer `.numberinput` `<div>`, with
 * `className`. The other attributes go on the `<input>`.
 * @extraProp {string} [className] - Additional CSS classes.
 * @extraProp {React.Ref<HTMLElement>} [ref] - Ref forwarded to the input element.
 */
export type NumberinputAnyProps =
  NumberinputProps | NumberinputEmptyProps | NumberinputBoundProps;

// The buttons are out of the Tab order, and a pointer press on one leaves
// focus where it was, in the input when it had it, so the arrow keys keep
// working and a button that disables at `min` or `max` takes no focus with it
// (#1971). A press on a disabled one blurs the input, as a press on any text
// does.
const keepFocus = (event: React.MouseEvent) => event.preventDefault();

const ArrowDropUp = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M7 14.5l5-5 5 5" />
  </svg>
);

const ArrowDropDown = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M7 9.5l5 5 5-5" />
  </svg>
);

const NumberinputControl = forwardRef<HTMLInputElement, NumberinputAnyProps>(
  (
    {
      // Field props
      label,
      labelSize,
      labelProps,
      horizontal,
      message,
      messageColor,
      fieldClassName,
      value: controlledValue,
      defaultValue,
      min,
      max,
      step = 1,
      size,
      color,
      inputColor,
      controlsPosition = 'both',
      controlsRounded = false,
      compact = false,
      bare,
      variant = 'plusminus',
      labels,
      disabled: disabledProp,
      editable = true,
      readOnly,
      allowEmpty = false,
      isLoading = false,
      exponential = false,
      onChange,
      className,
      ...props
    }: NumberinputAnyProps,
    ref
  ) => {
    const disabled = useFieldsetDisabled(disabledProp);
    const insideField = useInsideField();
    // Bare controls join their parent's row, which a `.control` does not lay
    // out. `useInsideControl()` is true anywhere below a `Control`, even past
    // a `Field` nested in it, so there they keep their own row as well.
    const insideControl = useInsideControl();
    const effectiveBare = bare ?? (insideField && !insideControl);
    const { bulmaHelperClasses, rest } = useBulmaClasses(props);
    // Under `allowEmpty`, an owner that gave a `value` and then clears it to
    // `undefined` means an empty field, as `null` does. Without this the
    // field went back to a number from its own state (#2926). An `undefined`
    // from the start still leaves the value to the Numberinput.
    const [wasGiven, setWasGiven] = useState(controlledValue !== undefined);
    if (controlledValue !== undefined && !wasGiven) setWasGiven(true);
    const [heldValue, setOwnValue] = useControlled<number | null | undefined>(
      allowEmpty && wasGiven && controlledValue === undefined
        ? null
        : controlledValue,
      defaultValue
    );
    // An empty field is `null` from a caller and `undefined` in here, so the
    // limits and the steps below never do arithmetic on a `null` (#2926).
    const currentValue = heldValue ?? undefined;
    // Called with `null` only under `allowEmpty`, whose props type takes it.
    const reportEmpty = onChange as ((value: null) => void) | undefined;
    const inputRef = useRef<HTMLInputElement>(null);

    // What the field holds while it's edited, when that isn't a value to
    // report: no number, which a number input reports as '' (empty, or a
    // lone `-`), or a number outside `min` and `max`, such as the `2` of `25`
    // when `min` is 10. Without it React wrote the last value, or the clamped
    // one, straight back, so the field couldn't be cleared to retype (#1976)
    // or take a number typed digit by digit (#2110). A value from a number in
    // range, a step that moves or outside ends it, and so do Enter and
    // leaving the field.
    const [draft, setDraft] = useState<{
      over: number | undefined;
      text: string;
    } | null>(null);
    if (draft && draft.over !== currentValue) setDraft(null);
    const draftNumber = draft ? parseFloat(draft.text) : NaN;

    // Layout mode
    const isStepper = variant === 'stepper';
    const isAddons = compact || isStepper;
    const effectiveControlsPosition = isStepper ? 'right' : controlsPosition;

    // The plusminus bare branch renders no Field and no label at all.
    const { controlId, fieldLabelProps } = useAutoLabelId({
      label,
      id: props.id,
      labelProps,
      rendersLabel: !insideField && (isStepper || !effectiveBare),
    });

    // Clamp value to min/max
    const clampValue = useCallback(
      (val: number): number => {
        let clamped = val;
        if (min !== undefined && clamped < min) clamped = min;
        if (max !== undefined && clamped > max) clamped = max;
        return clamped;
      },
      [min, max]
    );

    // Update value
    const updateValue = useCallback(
      (newValue: number) => {
        const clampedValue = clampValue(newValue);
        setDraft(null);
        setOwnValue(clampedValue);
        onChange?.(clampedValue);
      },
      [setOwnValue, clampValue, onChange]
    );

    // Under `allowEmpty`: the field is empty, and a caller hears of it once.
    const clearValue = useCallback(() => {
      setDraft(null);
      if (currentValue !== undefined) {
        setOwnValue(undefined);
        reportEmpty?.(null);
      }
    }, [currentValue, setOwnValue, reportEmpty]);

    // A reset of the form puts the number back to `defaultValue` and drops a
    // number half typed. A held value stays as its owner has it. `onChange`
    // can say the field is empty only under `allowEmpty`, so without it a
    // reset that lands on no number isn't reported.
    useFormReset(inputRef, () => {
      setDraft(null);
      if (controlledValue !== undefined || (allowEmpty && wasGiven)) return;
      const back = defaultValue ?? undefined;
      setOwnValue(back);
      if (back === currentValue) return;
      if (back !== undefined) onChange?.(back);
      else if (allowEmpty) reportEmpty?.(null);
    });

    // Ends the draft before a caller's handler, or a form, reads the field:
    // a number outside `min` and `max` is clamped and reported, and with no
    // number the last value comes back. A field that turned `readOnly` with
    // a draft in it drops the draft, since nothing changes its value. Under
    // `allowEmpty` a draft the field no longer shows was deleted, a lone `-`
    // typed and taken out again, which fires no change of its own.
    const commit = () => {
      if (!draft) return;
      const input = inputRef.current;
      const emptied =
        allowEmpty &&
        !readOnly &&
        !!input &&
        input.value === '' &&
        !input.validity?.badInput;
      // eslint-disable-next-line @eslint-react/dom-no-flush-sync -- the caller's onBlur or the form reads the field right after
      flushSync(() => {
        if (emptied) clearValue();
        else if (isNaN(draftNumber) || readOnly) setDraft(null);
        else updateValue(draftNumber);
      });
    };

    // The number the field holds, for a step and for the buttons' limits: a
    // number typed, or the last value.
    const shown = isNaN(draftNumber) ? currentValue : draftNumber;

    // Exponential step: step grows with value magnitude
    const getEffectiveStep = useCallback(() => {
      if (!exponential) return step;
      return step * Math.max(1, Math.floor(Math.abs(shown ?? 0)));
    }, [exponential, step, shown]);

    // A step from the number the field holds. From outside `min` and `max`,
    // one toward them lands on the nearer one and one away does nothing, the
    // way a native number input's step moves (though that lands on its step
    // grid rather than on the bound itself). Inside them it moves by the step
    // and is clamped.
    const stepBy = useCallback(
      (direction: 1 | -1) => {
        if (shown !== undefined) {
          const clamped = clampValue(shown);
          if (clamped !== shown) {
            if ((clamped - shown) * direction > 0) updateValue(clamped);
            return;
          }
        }
        updateValue((shown ?? 0) + direction * getEffectiveStep());
      },
      [shown, clampValue, getEffectiveStep, updateValue]
    );

    // Handle increment
    const handleIncrement = useCallback(() => stepBy(1), [stepBy]);

    // Handle decrement
    const handleDecrement = useCallback(() => stepBy(-1), [stepBy]);

    // Handle input change: a number in range is reported as it's typed, and
    // anything else is held as a draft. Under `allowEmpty` a cleared field is
    // reported too. A number input also reads '' for text that isn't a number
    // yet, such as a lone `-`, which `badInput` tells apart.
    // A browser leaves a read-only input out of constraint validation, so a
    // required non-editable field drops native readOnly while staying
    // non-typeable with aria-readonly and inputMode="none" (#3425). Explicit
    // readOnly and disabled stay excluded from validation.
    const nonEditableValidation =
      !editable && !!props.required && readOnly === undefined && !disabled;
    const inputReadOnly = nonEditableValidation
      ? false
      : (readOnly ?? !editable);

    const handleInputChange = useCallback(
      (e: React.ChangeEvent<HTMLInputElement>) => {
        if (nonEditableValidation) return;
        const text = e.target.value;
        if (allowEmpty && text === '' && !e.target.validity?.badInput) {
          clearValue();
          return;
        }
        const newValue = parseFloat(text);
        if (!isNaN(newValue) && clampValue(newValue) === newValue) {
          updateValue(newValue);
        } else {
          setDraft({ over: currentValue, text });
        }
      },
      [
        nonEditableValidation,
        allowEmpty,
        currentValue,
        clearValue,
        clampValue,
        updateValue,
      ]
    );

    // Handle keyboard
    const handleKeyDown = useCallback(
      (e: React.KeyboardEvent<HTMLInputElement>) => {
        // A read-only number input doesn't step, and the key is left alone.
        if (readOnly) return;
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          handleIncrement();
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          handleDecrement();
        }
      },
      [readOnly, handleIncrement, handleDecrement]
    );

    const increaseLabel = labels?.increase || 'Increase value';
    const decreaseLabel = labels?.decrease || 'Decrease value';

    // Check if at limits, or past one with a number typed outside them
    const isAtMin = min !== undefined && shown !== undefined && shown <= min;
    const isAtMax = max !== undefined && shown !== undefined && shown >= max;
    // `readOnly` stops the buttons as `disabled` does (#2925). `editable`
    // doesn't: it only stops typing.
    const noStep = disabled || !!readOnly;

    // Generate classes
    const fieldClasses = usePrefixedClassNames('field', {
      'is-grouped': !isAddons,
      'has-addons': isAddons,
    });

    const numberinputClasses = usePrefixedClassNames('numberinput', {
      'is-compact': isAddons,
      'is-stepper': isStepper,
      [`is-${size}`]: !!size,
      'is-disabled': disabled,
      [`controls-${effectiveControlsPosition}`]:
        effectiveControlsPosition !== 'both',
    });

    const controlClasses = usePrefixedClassNames('control');
    const expandedControlClasses = usePrefixedClassNames('control', {
      'is-expanded': true,
      'is-loading': isLoading,
    });

    const buttonClasses = usePrefixedClassNames('button', {
      [`is-${size}`]: !!size,
      [`is-${color}`]: !!color,
      'is-rounded': controlsRounded,
    });

    const inputClasses = usePrefixedClassNames('input', {
      [`is-${size}`]: !!size,
      [`is-${inputColor}`]: !!inputColor,
    });

    const iconClasses = usePrefixedClassNames('icon', 'is-small');
    const stepperClasses = usePrefixedClassNames('numberinput-stepper');
    const stepperButtonClasses = usePrefixedClassNames(
      'numberinput-stepper-button'
    );

    const combinedClasses = classNames(
      fieldClasses,
      numberinputClasses,
      bulmaHelperClasses,
      className
    );

    // A bare plusminus Numberinput renders no message, so it describes
    // nothing with one either.
    const shownMessage = isStepper || !effectiveBare ? message : undefined;
    const { messageEl, describedBy } = useFieldMessage(
      shownMessage,
      messageColor,
      props['aria-describedby']
    );

    // Read once it has mounted, since a label outside it, an outer Field's or
    // a `<label htmlFor>` of the caller's, can name the input. A browser
    // falls back on a number field's placeholder for its name, too.
    useEffect(() => {
      const input = inputRef.current as HTMLInputElement;
      if (input.placeholder.trim() !== '') return;
      warnIfUnnamed(
        input,
        'Numberinput:unnamed',
        '[bestax-bulma] <Numberinput> has no accessible name. Pass label, ' +
          'aria-label or aria-labelledby, or point a <label> at its input, ' +
          'so a screen reader can say what the number is. A bare plusminus ' +
          'Numberinput outside a Field renders no label, so name that one ' +
          'another way.'
      );
    }, []);

    // In browsers, scrolling the mouse wheel over a focused number input
    // without native readOnly steps its value. A non-passive listener blocks
    // that while nonEditableValidation is active, without blocking page scroll
    // when the field is unfocused (#3425).
    useEffect(() => {
      if (!nonEditableValidation) return;
      const input = inputRef.current as HTMLInputElement;
      const stopWheel = (e: WheelEvent) => {
        if (document.activeElement === input) {
          e.preventDefault();
        }
      };
      const stopBeforeInput = (e: Event) => {
        e.preventDefault();
      };
      input.addEventListener('wheel', stopWheel, { passive: false });
      input.addEventListener('beforeinput', stopBeforeInput);
      return () => {
        input.removeEventListener('wheel', stopWheel);
        input.removeEventListener('beforeinput', stopBeforeInput);
      };
    }, [nonEditableValidation]);

    // Use combined ref
    const combinedRef = useMergedRef(inputRef, ref);

    // Shared input element
    const inputControl = (
      <div className={expandedControlClasses}>
        <input
          ref={combinedRef}
          type="number"
          className={inputClasses}
          value={draft ? draft.text : (currentValue ?? '')}
          min={min}
          max={max}
          step={step}
          disabled={disabled}
          readOnly={inputReadOnly}
          inputMode={nonEditableValidation ? 'none' : undefined}
          aria-readonly={nonEditableValidation || undefined}
          onChange={handleInputChange}
          // A draft is no value yet, so the field reports what it holds.
          aria-valuenow={draft ? undefined : currentValue}
          aria-valuemin={min}
          aria-valuemax={max}
          {...rest}
          // After the spread: an undefined `id` key in rest would wipe it.
          id={controlId}
          aria-describedby={describedBy}
          // `color` is the buttons', so the field's own color comes first.
          aria-invalid={fieldInvalid(
            shownMessage,
            inputColor || color,
            messageColor,
            props['aria-invalid']
          )}
          // After the spread, so a draft ends on Enter or when the field is
          // left, before a form or a caller's own handler reads it. A
          // caller's `onKeyDown` still takes the place of the arrow keys'.
          onKeyDown={event => {
            if (
              nonEditableValidation &&
              (event.key === 'Backspace' ||
                event.key === 'Delete' ||
                (event.key.length === 1 &&
                  !event.ctrlKey &&
                  !event.metaKey &&
                  !event.altKey))
            ) {
              event.preventDefault();
            }
            if (event.key === 'Enter') commit();
            (props.onKeyDown ?? handleKeyDown)(event);
          }}
          onPaste={
            nonEditableValidation
              ? event => {
                  event.preventDefault();
                  props.onPaste?.(event);
                }
              : props.onPaste
          }
          onCut={
            nonEditableValidation
              ? event => {
                  event.preventDefault();
                  props.onCut?.(event);
                }
              : props.onCut
          }
          onDrop={
            nonEditableValidation
              ? event => {
                  event.preventDefault();
                  props.onDrop?.(event);
                }
              : props.onDrop
          }
          onBlur={event => {
            commit();
            props.onBlur?.(event);
          }}
        />
      </div>
    );

    // Stepper variant
    if (isStepper) {
      const stepperElement = (
        <div className={combinedClasses}>
          {inputControl}
          <div className={controlClasses}>
            <div className={stepperClasses}>
              <button
                type="button"
                className={stepperButtonClasses}
                onClick={handleIncrement}
                disabled={noStep || isAtMax}
                tabIndex={-1}
                onMouseDown={keepFocus}
                aria-label={increaseLabel}
              >
                <ArrowDropUp />
              </button>
              <button
                type="button"
                className={stepperButtonClasses}
                onClick={handleDecrement}
                disabled={noStep || isAtMin}
                tabIndex={-1}
                onMouseDown={keepFocus}
                aria-label={decreaseLabel}
              >
                <ArrowDropDown />
              </button>
            </div>
          </div>
        </div>
      );

      if (!insideField) {
        return (
          <Field
            label={label}
            labelSize={labelSize}
            labelProps={fieldLabelProps}
            horizontal={horizontal}
            className={fieldClassName}
          >
            {stepperElement}
            {messageEl}
          </Field>
        );
      }

      return (
        <>
          {stepperElement}
          {messageEl}
        </>
      );
    }

    // Plusminus buttons
    const decrementButton = (
      <button
        type="button"
        className={buttonClasses}
        onClick={handleDecrement}
        disabled={noStep || isAtMin}
        tabIndex={-1}
        onMouseDown={keepFocus}
        aria-label={decreaseLabel}
      >
        <span className={iconClasses}>
          <span aria-hidden="true">&minus;</span>
        </span>
      </button>
    );

    const incrementButton = (
      <button
        type="button"
        className={buttonClasses}
        onClick={handleIncrement}
        disabled={noStep || isAtMax}
        tabIndex={-1}
        onMouseDown={keepFocus}
        aria-label={increaseLabel}
      >
        <span className={iconClasses}>
          <span aria-hidden="true">+</span>
        </span>
      </button>
    );

    const decrementControl = (
      <div className={controlClasses}>{decrementButton}</div>
    );
    const incrementControl = (
      <div className={controlClasses}>{incrementButton}</div>
    );

    // Bare mode: no outer .field wrapper, for composing inside a parent Field
    if (effectiveBare) {
      const bareClasses = classNames(
        numberinputClasses,
        bulmaHelperClasses,
        className
      );

      if (effectiveControlsPosition === 'left') {
        return (
          <div className={bareClasses} style={{ display: 'contents' }}>
            {decrementControl}
            {incrementControl}
            {inputControl}
          </div>
        );
      }

      if (effectiveControlsPosition === 'right') {
        return (
          <div className={bareClasses} style={{ display: 'contents' }}>
            {inputControl}
            {decrementControl}
            {incrementControl}
          </div>
        );
      }

      return (
        <div className={bareClasses} style={{ display: 'contents' }}>
          {decrementControl}
          {inputControl}
          {incrementControl}
        </div>
      );
    }

    // Controls left: [−] [+] [input]
    let numberinputElement: JSX.Element;
    if (effectiveControlsPosition === 'left') {
      numberinputElement = (
        <div className={combinedClasses}>
          {decrementControl}
          {incrementControl}
          {inputControl}
        </div>
      );
    } else if (effectiveControlsPosition === 'right') {
      // Controls right: [input] [−] [+]
      numberinputElement = (
        <div className={combinedClasses}>
          {inputControl}
          {decrementControl}
          {incrementControl}
        </div>
      );
    } else {
      // Both sides (default): [−] [input] [+]
      numberinputElement = (
        <div className={combinedClasses}>
          {decrementControl}
          {inputControl}
          {incrementControl}
        </div>
      );
    }

    if (!insideField) {
      return (
        <Field
          label={label}
          labelSize={labelSize}
          labelProps={fieldLabelProps}
          horizontal={horizontal}
          className={fieldClassName}
        >
          {numberinputElement}
          {messageEl}
        </Field>
      );
    }

    return (
      <>
        {numberinputElement}
        {messageEl}
      </>
    );
  }
  // Three call signatures: the first is a bound one, whose `onChange` can get
  // `null`, the second takes any of the props types, and the last keeps
  // `React.ComponentProps<typeof Numberinput>` at `NumberinputProps`, the
  // single object type it was before `allowEmpty` (TypeScript reads the last
  // signature), so code that picks from it or extends it still compiles.
) as ((
  props: NumberinputBoundProps & React.RefAttributes<HTMLInputElement>
) => React.ReactNode) &
  ((
    props: NumberinputAnyProps & React.RefAttributes<HTMLInputElement>
  ) => React.ReactNode) &
  React.ForwardRefExoticComponent<
    NumberinputProps & React.RefAttributes<HTMLInputElement>
  >;

/**
 * The `Numberinput` component provides a number input with increment/decrement buttons.
 *
 * @function
 * @param {NumberinputProps} props - Props for the Numberinput component.
 * @returns {JSX.Element} The rendered numeric input element.
 *
 * @example
 * // Basic number input
 * <Numberinput label="Quantity" defaultValue={5} min={0} max={100} />
 *
 * @example
 * // Stepper variant with color
 * <Numberinput label="Quantity" variant="stepper" color="primary" step={10} />
 */
export const Numberinput = bindable(NumberinputControl, {
  empty: null,
  adjust: (props: NumberinputProps, hasError: boolean) => ({
    allowEmpty: true,
    // `color` is the buttons' color here, and a stepper's don't take it.
    inputColor: hasError ? 'danger' : props.inputColor,
  }),
});

Numberinput.displayName = 'Numberinput';

/** @deprecated Use `Numberinput` — same component. */
export const NumberInput = Numberinput;

/** @deprecated Use `NumberinputProps`. */
export type NumberInputProps = NumberinputProps;

export default Numberinput;
