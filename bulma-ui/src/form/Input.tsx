import React, { forwardRef } from 'react';
import { Field, FieldProps } from './Field';
import { Control, ControlBaseProps } from './Control';
import { InputBase, InputBaseProps } from './InputBase';
import {
  useInsideField,
  useInsideControl,
  rendersOwnField,
  rendersOwnControl,
} from './FormContext';
import { useAutoLabelId } from './useAutoLabelId';
import { fieldInvalid, useFieldMessage } from './useFieldMessage';
import { bindable, readText } from './bindable';
import type { FieldBinding } from './fieldBinding';

/**
 * Props for the Input component.
 *
 * Composes Field, Control, and Input into a single convenience component.
 * Supports all Input props, plus Field-level (label, horizontal) and
 * Control-level (icons, loading) props.
 * Inside an existing `Control` it renders no `Control` of its own, so its
 * Control-level props do nothing there and warn in development; set them on
 * that `Control` instead. Inside an outer `Field`, or a `Control` with no
 * `Field` around it, it renders no `Field` of its own either.
 * The exception is `label`, `message`, `horizontal` or `fieldClassName` in that
 * bare `Control`: it keeps a `Field` for them, nested in the `.control`, and
 * warns in development. Wrap the `Control` in a `Field` instead, and set the
 * `label`, `horizontal` and class name on that `Field`.
 */
export interface InputProps extends InputBaseProps {
  /** Field label. Automatically associated with the input via `htmlFor` — uses your `id` when provided, otherwise a generated one. Dropped inside an outer `Field`, whose own label associates instead when that `Field` generates a target id (not `grouped`/`hasAddons`, no explicit `labelProps.htmlFor`) and you set no `id` here. */
  label?: React.ReactNode;
  /** Size for the label. */
  labelSize?: FieldProps['labelSize'];
  /** Props for the label element when the component renders its own `Field`; dropped inside an outer `Field` (use that `Field`'s `labelProps` instead). An explicit `htmlFor` key — even `undefined` — overrides the automatic association and no id is generated. */
  labelProps?: FieldProps['labelProps'];
  /** Horizontal field layout. */
  horizontal?: boolean;
  /**
   * Icon props for left icon.
   * Bulma gives control icons `pointer-events: none`, so a clickable node here
   * never receives a click. Put a button beside the input in its own addon `Control` instead.
   */
  iconLeft?: ControlBaseProps['iconLeft'];
  /**
   * Icon props for right icon.
   * Bulma gives control icons `pointer-events: none`, so a clickable node here
   * never receives a click. Put a button beside the input in its own addon `Control` instead.
   */
  iconRight?: ControlBaseProps['iconRight'];
  /** Shortcut for left icon name. */
  iconLeftName?: string;
  /** Shortcut for right icon name. */
  iconRightName?: string;
  /** Shortcut for left icon size. */
  iconLeftSize?: ControlBaseProps['iconLeftSize'];
  /** Shortcut for right icon size. */
  iconRightSize?: ControlBaseProps['iconRightSize'];
  /** Force left icon container. */
  hasIconsLeft?: boolean;
  /** Force right icon container. */
  hasIconsRight?: boolean;
  /**
   * Shows a loading spinner on the `Control` it renders.
   * Under `prefers-reduced-motion: reduce` the spinner stops and stays
   * drawn (with bestax's CSS loaded).
   * The spinner sits at the right edge, where `iconRight` also sits, and the
   * two overlap; leave the right icon out while loading.
   * The spinner is only drawn, so a screen reader hears nothing of it. Say
   * that the field is loading in text that describes it, tied to it with
   * `aria-describedby`, which a screen reader reads when the field takes
   * focus.
   * A load that starts while the user is in the field, such as a search as
   * they type, isn't reliably heard without a live region, such as a
   * `role="status"` element.
   */
  isLoading?: boolean;
  /** Expand the control. */
  isExpanded?: boolean;
  /** Control size. */
  controlSize?: ControlBaseProps['size'];
  /**
   * Help or validation text under the input. It describes the input through
   * `aria-describedby`, after any ids you pass there.
   * With `color="danger"`, or `messageColor="danger"` and no `color`, it's an
   * error, so the input is also marked `aria-invalid`. Pass
   * `aria-invalid={false}` for a red field that isn't invalid.
   */
  message?: React.ReactNode;
  /** Bulma color for the message. */
  messageColor?: 'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger';
  /** Additional CSS classes for the Field. */
  fieldClassName?: string;
  /** Additional CSS classes for the Control. */
  controlClassName?: string;
  /**
   * Ties the input to one field of a form: `form.field(name)` from
   * `@allxsmith/bestax-forms` makes one, and `FieldBinding` says how to write
   * your own. The form then holds the text, a change and a blur reach it, and
   * the field's error shows as its `color` and `message`. It takes the place of
   * `name`, `value` and `defaultValue`. The text is a string for every `type`:
   * with `type="number"` it's still `"42"`, and turning it into a number is the
   * schema's job. Not for `type="checkbox"`, `"radio"` or `"file"`: bind a
   * `Checkbox`, `Radios` or `File`.
   */
  bind?: FieldBinding<string | null | undefined> | undefined;
}

const InputControl = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      // Field props
      label,
      labelSize,
      labelProps,
      horizontal,
      // Control props
      iconLeft,
      iconRight,
      iconLeftName,
      iconRightName,
      iconLeftSize,
      iconRightSize,
      hasIconsLeft,
      hasIconsRight,
      isLoading,
      isExpanded,
      controlSize,
      // Message props
      message,
      messageColor,
      // Container class overrides
      fieldClassName,
      controlClassName,
      // Everything else goes to Input
      ...inputProps
    },
    ref
  ) => {
    const insideField = useInsideField();
    const insideControl = useInsideControl();
    const ownField = rendersOwnField('Input', {
      insideField,
      insideControl,
      label,
      message,
      horizontal,
      fieldClassName,
    });
    const ownControl = rendersOwnControl('Input', {
      insideControl,
      isLoading,
      iconLeft,
      iconLeftName,
      iconLeftSize,
      iconRight,
      iconRightName,
      iconRightSize,
      hasIconsLeft,
      hasIconsRight,
      isExpanded,
      controlSize,
      controlClassName,
    });
    const { controlId, fieldLabelProps } = useAutoLabelId({
      label,
      id: inputProps.id,
      labelProps,
      rendersLabel: ownField,
    });
    const { messageEl, describedBy } = useFieldMessage(
      message,
      messageColor,
      inputProps['aria-describedby']
    );

    let content = (
      <InputBase
        ref={ref}
        {...inputProps}
        id={controlId}
        aria-describedby={describedBy}
        aria-invalid={fieldInvalid(
          message,
          inputProps.color,
          messageColor,
          inputProps['aria-invalid']
        )}
      />
    );

    if (ownControl) {
      content = (
        <Control
          iconLeft={iconLeft}
          iconRight={iconRight}
          iconLeftName={iconLeftName}
          iconRightName={iconRightName}
          iconLeftSize={iconLeftSize}
          iconRightSize={iconRightSize}
          hasIconsLeft={hasIconsLeft}
          hasIconsRight={hasIconsRight}
          isLoading={isLoading}
          isExpanded={isExpanded}
          size={controlSize}
          className={controlClassName}
        >
          {content}
        </Control>
      );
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
 * The `Input` component provides a Bulma-styled text input, supporting colors, sizes, rounded corners, static state, hover/focus/loading states, and Bulma helper props.
 *
 * @function
 * @param {InputProps} props - Props for Input.
 * @returns {JSX.Element} The composed field element.
 *
 * @example
 * <Input label="Username" placeholder="Enter username" iconLeftName="user" />
 *
 * @example
 * <Input
 *   label="Email"
 *   type="email"
 *   message="Please enter a valid email"
 *   messageColor="danger"
 *   color="danger"
 * />
 */
export const Input = bindable(InputControl, { empty: '', read: readText });

Input.displayName = 'Input';

export default Input;
