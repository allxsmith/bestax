import React, { useId } from 'react';
import { usePrefixedClassNames } from '@allxsmith/bestax-bulma';
import type { FormFieldCallerProps } from '../forms/useFormField';
import { useBoundControl, type FormBindingProps } from './bound';

/**
 * The help text a bound checkbox, card or switch shows under it. It draws the
 * text itself, since the control took a `message` only from bestax-bulma 5.99,
 * and the peer range starts below that. The names are the ones the other form
 * controls take it by.
 */
export interface FormMessageProps {
  /**
   * Help text under the control, which describes its `<input>` through
   * `aria-describedby`. The field's error takes its place while there is
   * one.
   */
  message?: React.ReactNode;
  /** Bulma color for the message. An error's is `danger`. */
  messageColor?: 'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger';
}

/** What `useBoundCheckbox` reads of a bound control's props. */
type BoundCheckboxProps = FormBindingProps &
  FormFieldCallerProps &
  FormMessageProps & {
    /** What a native post sends for a checked box. The form never reads it. */
    value?: React.InputHTMLAttributes<HTMLInputElement>['value'];
    'aria-describedby'?: string | undefined;
  };

/**
 * `useBoundControl` for a control that holds a boolean in `checked`:
 * Checkbox, CheckboxCard and Switch. It returns the
 * props to spread on the control, with the field's value as `checked`, and
 * the help text to render after it, tied to the `<input>` with
 * `aria-describedby` after any ids the caller passed.
 */
export function useBoundCheckbox<TProps extends BoundCheckboxProps>(
  props: TProps,
  ref: FormFieldCallerProps['ref']
) {
  const {
    value: checked,
    message,
    messageColor,
    ...field
  } = useBoundControl<BoundCheckboxProps, boolean>(props, ref, false);
  const id = `${useId()}-message`;
  const helpClass = usePrefixedClassNames('help', {
    [`is-${messageColor}`]: !!messageColor,
  });
  const describedBy = [props['aria-describedby'], message ? id : undefined]
    .filter(Boolean)
    .join(' ');

  return {
    // The body can't see through `TProps`, as in `useBoundControl`.
    field: {
      ...field,
      // The field's `value` took the place of the caller's, which is what a
      // native post sends. Left out when it isn't given: React 18 posts an
      // empty string for a `value` that's there and undefined.
      ...(props.value !== undefined && { value: props.value }),
      checked: checked as boolean,
      'aria-describedby': describedBy || undefined,
    } as unknown as Omit<
      TProps,
      keyof FormBindingProps | keyof FormMessageProps
    > & {
      checked: boolean;
    },
    messageEl: message ? (
      <p id={id} className={helpClass}>
        {message}
      </p>
    ) : null,
  };
}
