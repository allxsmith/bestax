import React, { forwardRef } from 'react';
import { DateInput, type DateInputProps } from '@allxsmith/bestax-bulma';
import type { FieldValues } from 'react-hook-form';
import {
  useBoundControl,
  type BoundControl,
  type FormBindingProps,
} from '../internal/bound';
import type { FormFieldName } from './useFormField';

/**
 * Props for the FormDateInput component: every prop `DateInput` takes, less the ones
 * the form owns (`name`, `value`, `defaultValue` and `disabled` are the
 * form's here), plus the form's own.
 */
export interface FormDateInputProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FormFieldName<TFieldValues, Date | null | undefined> =
    FormFieldName<TFieldValues, Date | null | undefined>,
  TTransformedValues = TFieldValues,
>
  extends
    FormBindingProps<TFieldValues, TName, TTransformedValues>,
    Omit<
      DateInputProps,
      'bind' | 'name' | 'value' | 'defaultValue' | 'disabled'
    > {}

/**
 * The `FormDateInput` component is a `DateInput` bound to a field of a form: the form holds a `Date`, or `null` while nothing is picked, and the field's error shows as its own `color` and `message`.
 *
 * A picked day arrives at local midnight. Typing changes the date a segment
 * at a time, and the form gets each date on the way. A field the form holds
 * as `undefined` or `null` shows as empty, and a required date is
 * `z.date('Pick a day')`. The text field has no way for the user to empty it
 * again: `form.setValue(name, null)` does it from code. An `inline` picker
 * has no input, so a failed submit can't move focus to it.
 *
 * A failed submit focuses the first invalid field, and with `openOnFocus`,
 * on by default, that opens the popover over the error's text. Pass
 * `openOnFocus={false}` to keep the text in view.
 *
 * @function
 * @param {FormDateInputProps} props - Props for FormDateInput.
 * @param {React.Ref<HTMLInputElement>} ref - Forwarded to the text or native `<input>`, along with the form's own ref. `null` with `inline`, which has none.
 * @returns {JSX.Element} The bound DateInput control.
 *
 * @example
 * const form = useForm({ schema, defaultValues: { day: null } });
 *
 * <Form form={form} onSubmit={values => book(values)}>
 *   <FormDateInput name="day" label="Day" />
 *   <FormSubmit>Book</FormSubmit>
 * </Form>
 */
export const FormDateInput = forwardRef(function FormDateInput(
  props: FormDateInputProps,
  ref: React.ForwardedRef<HTMLInputElement>
) {
  return <DateInput {...useBoundControl(props, ref, null)} />;
}) as BoundControl<Date | null | undefined, DateInputProps, HTMLInputElement>;
