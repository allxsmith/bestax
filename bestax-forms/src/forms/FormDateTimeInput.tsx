import React, { forwardRef } from 'react';
import {
  DateTimeInput,
  type DateTimeInputProps,
} from '@allxsmith/bestax-bulma';
import type { FieldValues } from 'react-hook-form';
import {
  useBoundControl,
  type BoundControl,
  type FormBindingProps,
} from '../internal/bound';
import type { FormFieldName } from './useFormField';

/**
 * Props for the FormDateTimeInput component: every prop `DateTimeInput` takes, less the ones
 * the form owns (`name`, `value`, `defaultValue` and `disabled` are the
 * form's here), plus the form's own.
 */
export interface FormDateTimeInputProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FormFieldName<TFieldValues, Date | null | undefined> =
    FormFieldName<TFieldValues, Date | null | undefined>,
  TTransformedValues = TFieldValues,
>
  extends
    FormBindingProps<TFieldValues, TName, TTransformedValues>,
    Omit<
      DateTimeInputProps,
      'bind' | 'name' | 'value' | 'defaultValue' | 'disabled'
    > {}

/**
 * The `FormDateTimeInput` component is a `DateTimeInput` bound to a field of a form: the form holds the date and time as one `Date`, or `null` while nothing is picked, and the field's error shows as its own `color` and `message`.
 *
 * The `Date` is in the user's own time zone. In an empty field a picked day
 * is at midnight until a time is picked too, so the form can hold a time the
 * user didn't choose. A field the form holds as `undefined` or `null` shows
 * as empty, and a required one is `z.date('Pick a date and time')`. The text
 * field has no way for the user to empty it again: `form.setValue(name,
 * null)` does it from code. An `inline` picker has no input, so a failed
 * submit can't move focus to it.
 *
 * A failed submit focuses the first invalid field, and with `openOnFocus`,
 * on by default, that opens the popover over the error's text. Pass
 * `openOnFocus={false}` to keep the text in view.
 *
 * @function
 * @param {FormDateTimeInputProps} props - Props for FormDateTimeInput.
 * @param {React.Ref<HTMLInputElement>} ref - Forwarded to the text or native `<input>`, along with the form's own ref. `null` with `inline`, which has none.
 * @returns {JSX.Element} The bound DateTimeInput control.
 *
 * @example
 * const form = useForm({ schema, defaultValues: { starts: null } });
 *
 * <Form form={form} onSubmit={values => book(values)}>
 *   <FormDateTimeInput name="starts" label="Starts" />
 *   <FormSubmit>Book</FormSubmit>
 * </Form>
 */
export const FormDateTimeInput = forwardRef(function FormDateTimeInput(
  props: FormDateTimeInputProps,
  ref: React.ForwardedRef<HTMLInputElement>
) {
  return <DateTimeInput {...useBoundControl(props, ref, null)} />;
}) as BoundControl<
  Date | null | undefined,
  DateTimeInputProps,
  HTMLInputElement
>;
