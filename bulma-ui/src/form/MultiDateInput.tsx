import React, { forwardRef } from 'react';
import { Field } from './Field';
import { Control } from './Control';
import type { DateInputProps } from './DateInput';
import {
  MultiDateInputBase,
  MultiDateInputBaseProps,
} from './MultiDateInputBase';
import {
  useInsideField,
  useInsideControl,
  rendersOwnField,
  rendersOwnControl,
} from './FormContext';
import { useAutoLabelId, useAutoLabelledBy } from './useAutoLabelId';
import {
  fieldInvalid,
  FieldMessageIdProvider,
  useFieldMessage,
} from './useFieldMessage';
import { usePickerDirAttrs } from './_pickerInternals/useLocaleDefaults';
import { bindable, isInline } from './bindable';
import type { FieldBinding } from './fieldBinding';

/**
 * Props for the MultiDateInput convenience wrapper. Extends
 * `MultiDateInputBaseProps` with `DateInput`'s Field-level (label,
 * horizontal) and Control-level (icons, loading) props. Inside an existing
 * `Control` it renders no `Control` of its own, so its Control-level props do
 * nothing there and warn in development; set them on that `Control` instead.
 * In `inline` mode it renders no `Control` anywhere, so they do nothing
 * inside a `Control` or out, and warn in development there too. Inside an
 * outer `Field`, or a `Control` with no `Field` around it, it renders no
 * `Field` of its own either. The exception is `label`, `message`,
 * `horizontal` or `fieldClassName` in that bare `Control`: it keeps a `Field`
 * for them, nested in the `.control`, and warns in development. Wrap the
 * `Control` in a `Field` instead.
 * @extraProp {string} [className] - Additional CSS classes for the root `<div>`.
 * @extraProp {React.Ref<HTMLInputElement>} [ref] - Forwarded to the `<input>`.
 * @extraProp {React.FocusEventHandler<HTMLInputElement>} [onFocus] - Called once, as focus comes into the control from outside it, and not as it moves between its parts: the field, its button and the popover, or the inline calendar. With `inline` there's no input, and the event's `currentTarget` is the picker's `<div>`.
 * @extraProp {React.FocusEventHandler<HTMLInputElement>} [onBlur] - Called once, as focus leaves the control as a whole, and not as it moves between its parts: the field, its button and the popover, or the inline calendar. With `inline` there's no input, and the event's `currentTarget` is the picker's `<div>`.
 */
export interface MultiDateInputProps
  extends
    MultiDateInputBaseProps,
    Pick<
      DateInputProps,
      | 'label'
      | 'labelSize'
      | 'labelProps'
      | 'horizontal'
      | 'iconLeft'
      | 'iconRight'
      | 'iconRightName'
      | 'iconLeftSize'
      | 'iconRightSize'
      | 'hasIconsLeft'
      | 'hasIconsRight'
      | 'isLoading'
      | 'isExpanded'
      | 'controlSize'
      | 'message'
      | 'messageColor'
      | 'fieldClassName'
      | 'controlClassName'
    > {
  /**
   * Ties the dates to one field of a form: `form.field(name)` from
   * `@allxsmith/bestax-forms` makes one, and `FieldBinding` says how to write
   * your own. The form then holds an array of `Date`s, a change and a blur
   * reach it, and the field's error shows as its `color` and `message`. It
   * takes the place of `name`, `value` and `defaultValue`.
   */
  bind?: FieldBinding<Date[] | null | undefined> | undefined;
}

const MultiDateInputControl = forwardRef<HTMLInputElement, MultiDateInputProps>(
  (props, ref) => {
    const {
      label,
      labelSize,
      labelProps,
      horizontal,
      iconLeft,
      iconRight,
      iconLeftName = 'calendar',
      iconRightName,
      iconLeftSize,
      iconRightSize,
      hasIconsLeft,
      hasIconsRight,
      isLoading,
      isExpanded,
      controlSize,
      message,
      messageColor,
      fieldClassName,
      controlClassName,
      ...baseProps
    } = props;
    // The picker's own direction, which the Control below takes too.
    const pickerDirAttrs = usePickerDirAttrs(baseProps.locale, baseProps.dir);
    const insideField = useInsideField();
    const insideControl = useInsideControl();
    const ownField = rendersOwnField('MultiDateInput', {
      insideField,
      insideControl,
      label,
      message,
      horizontal,
      fieldClassName,
    });
    // Inline mode renders a bare calendar with no input, so the Control's
    // icon-left container has nothing to anchor to, and it renders no
    // Control inside one or out. The left icon is checked as the caller
    // passed it: the default glyph is this component's own choice, not a
    // prop the caller set, so it goes in only for the advice.
    const ownControl = rendersOwnControl('MultiDateInput', {
      insideControl,
      inline: baseProps.inline,
      isLoading,
      iconLeft,
      iconLeftName: props.iconLeftName,
      defaultIconLeftName: iconLeftName,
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
      id: baseProps.id,
      labelProps,
      // Inline mode renders a bare calendar with no input to label.
      rendersLabel: ownField && !baseProps.inline,
      hasInput: !baseProps.inline,
    });
    // Inline there's no input for the label's `for`, so the label names the
    // picker, a group, through `aria-labelledby`, as DateInput's does,
    // unless you wired it yourself with `labelProps.htmlFor`.
    const labelsGroup =
      !!baseProps.inline && !(labelProps && 'htmlFor' in labelProps);
    const group = useAutoLabelledBy({
      label,
      labelProps,
      rendersLabel: ownField && labelsGroup,
      callerProps: baseProps,
    });
    const { messageEl, messageId } = useFieldMessage(message, messageColor);

    // The base hides its launcher while the Control it sits in is loading,
    // whether that is the one rendered below or an enclosing one.
    let content: React.ReactNode = (
      <FieldMessageIdProvider value={messageId}>
        <MultiDateInputBase
          ref={ref}
          {...(labelsGroup && { 'aria-labelledby': group.ariaLabelledBy })}
          {...baseProps}
          aria-invalid={
            baseProps.inline
              ? baseProps['aria-invalid']
              : fieldInvalid(
                  message,
                  baseProps.color,
                  messageColor,
                  baseProps['aria-invalid']
                )
          }
          id={controlId}
        />
      </FieldMessageIdProvider>
    );

    if (ownControl) {
      content = (
        <Control
          {...pickerDirAttrs}
          iconLeft={iconLeft}
          iconRight={iconRight}
          iconLeftName={iconLeftName}
          iconRightName={iconRightName}
          iconLeftSize={iconLeftSize}
          iconRightSize={iconRightSize}
          hasIconsLeft={hasIconsLeft || !!iconLeftName}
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
          labelProps={labelsGroup ? group.fieldLabelProps : fieldLabelProps}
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
 * The `MultiDateInput` component is a form input for a list of separate dates, picked one click at a time from a popover calendar.
 *
 * @function
 * @param {MultiDateInputProps} props - Props for the MultiDateInput.
 * @returns {JSX.Element}
 *
 * @example
 * <MultiDateInput label="Days off" name="daysOff" />
 *
 * @example
 * <MultiDateInput
 *   label="Workshop days"
 *   maxSelected={3}
 *   shouldDisableDate={d => d.getDay() === 0 || d.getDay() === 6}
 * />
 */
export const MultiDateInput = bindable(MultiDateInputControl, {
  empty: [],
  hasNoInvalid: isInline,
});

MultiDateInput.displayName = 'MultiDateInput';

export default MultiDateInput;
