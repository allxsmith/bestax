import React, { forwardRef } from 'react';
import { Field, FieldProps } from './Field';
import { Control, ControlBaseProps } from './Control';
import { SelectBase, SelectBaseProps } from './SelectBase';
import {
  useInsideField,
  useInsideControl,
  rendersOwnField,
  rendersOwnControl,
} from './FormContext';
import { useAutoLabelId } from './useAutoLabelId';
import { fieldInvalid, useFieldMessage } from './useFieldMessage';
import { bindable } from './bindable';
import type { FieldBinding } from './fieldBinding';

/**
 * Props for the Select component.
 *
 * Composes Field, Control, and SelectBase into a single convenience component.
 * Supports all SelectBase props, plus Field-level (label, horizontal) and
 * Control-level (icons) props.
 * Inside an existing `Control` it renders no `Control` of its own, so its
 * Control-level props do nothing there and warn in development; set them on
 * that `Control` instead. Inside an outer `Field`, or a `Control` with no
 * `Field` around it, it renders no `Field` of its own either.
 * The exception is `label`, `message`, `horizontal` or `fieldClassName` in that
 * bare `Control`: it keeps a `Field` for them, nested in the `.control`, and
 * warns in development. Wrap the `Control` in a `Field` instead, and set the
 * `label`, `horizontal` and class name on that `Field`.
 */
export interface SelectProps extends SelectBaseProps {
  /** Field label. Automatically associated with the select via `htmlFor` — uses your `id` when provided, otherwise a generated one. Dropped inside an outer `Field`, whose own label associates instead when that `Field` generates a target id (not `grouped`/`hasAddons`, no explicit `labelProps.htmlFor`) and you set no `id` here. */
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
  /** Shortcut for left icon name. */
  iconLeftName?: string;
  /** Shortcut for left icon size. */
  iconLeftSize?: ControlBaseProps['iconLeftSize'];
  /** Force left icon container. */
  hasIconsLeft?: boolean;
  /**
   * Replaces the chevron with a loading spinner.
   * Under `prefers-reduced-motion: reduce` the spinner stops and stays
   * drawn (with bestax's CSS loaded).
   * The spinner is only drawn, so a screen reader hears nothing of it. Say
   * that the field is loading in its `message` as well, such as
   * `message="Loading…"`, which describes the select, so a screen reader
   * reads it when the field takes focus.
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
   * Help or validation text under the select. It describes the `<select>`
   * through `aria-describedby`, after any ids you pass there.
   * With `color="danger"`, or `messageColor="danger"` and no `color`, it's an
   * error, so the `<select>` is also marked `aria-invalid`. Pass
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
   * Ties the select to one field of a form: `form.field(name)` from
   * `@allxsmith/bestax-forms` makes one, and `FieldBinding` says how to write
   * your own. The form then holds the picked option's `value`, or an array of
   * them with `multiple`, a change and a blur reach it, and the field's error
   * shows as its `color` and `message`. It takes the place of `name`, `value`
   * and `defaultValue`.
   */
  bind?: FieldBinding<string | string[] | null | undefined> | undefined;
}

const SelectControl = forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      // Field props
      label,
      labelSize,
      labelProps,
      horizontal,
      // Control props
      iconLeft,
      iconLeftName,
      iconLeftSize,
      hasIconsLeft,
      isExpanded,
      controlSize,
      // Message props
      message,
      messageColor,
      // Container class overrides
      fieldClassName,
      controlClassName,
      // Everything else (including isLoading) goes to Select.
      // Note: isLoading on a select is rendered on the .select wrapper itself
      // (replacing the chevron with a spinner), not on .control — this matches
      // Bulma's documented behavior for `<div class="select is-loading">`.
      ...selectProps
    },
    ref
  ) => {
    const insideField = useInsideField();
    const insideControl = useInsideControl();
    const ownField = rendersOwnField('Select', {
      insideField,
      insideControl,
      label,
      message,
      horizontal,
      fieldClassName,
    });
    // Not isLoading, which the select draws itself and so keeps in a Control.
    const ownControl = rendersOwnControl('Select', {
      insideControl,
      iconLeft,
      iconLeftName,
      iconLeftSize,
      hasIconsLeft,
      isExpanded,
      controlSize,
      controlClassName,
    });
    const { controlId, fieldLabelProps } = useAutoLabelId({
      label,
      id: selectProps.id,
      labelProps,
      rendersLabel: ownField,
    });
    const { messageEl, describedBy } = useFieldMessage(
      message,
      messageColor,
      selectProps['aria-describedby']
    );

    let content = (
      <SelectBase
        ref={ref}
        {...selectProps}
        id={controlId}
        aria-describedby={describedBy}
        aria-invalid={fieldInvalid(
          message,
          selectProps.color,
          messageColor,
          selectProps['aria-invalid']
        )}
      />
    );

    if (ownControl) {
      content = (
        <Control
          iconLeft={iconLeft}
          iconLeftName={iconLeftName}
          iconLeftSize={iconLeftSize}
          hasIconsLeft={hasIconsLeft}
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
 * The `Select` component provides a Bulma-styled dropdown for selecting one or more options.
 *
 * @function
 * @param {SelectProps} props - Props for Select.
 * @returns {JSX.Element} The composed field element.
 *
 * @example
 * <Select label="Country" iconLeftName="globe">
 *   <option>United States</option>
 *   <option>Canada</option>
 * </Select>
 */
export const Select = bindable(SelectControl, {
  empty: ({ multiple }: SelectProps) => (multiple ? [] : ''),
  read: (event: React.ChangeEvent<HTMLSelectElement>, props: SelectProps) =>
    props.multiple
      ? Array.from(event.target.selectedOptions, option => option.value)
      : event.target.value,
});

Select.displayName = 'Select';

export default Select;
