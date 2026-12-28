import React, { forwardRef } from 'react';
import {
  MultiDateInput,
  type MultiDateInputProps,
} from '@allxsmith/bestax-bulma';
import type { FieldValues } from 'react-hook-form';
import {
  useBoundControl,
  type BoundControl,
  type FormBindingProps,
} from '../internal/bound';
import type { FormFieldName } from './useFormField';

/**
 * Props for the FormMultiDateInput component: every prop `MultiDateInput` takes, less the ones
 * the form owns (`name`, `value`, `defaultValue` and `disabled` are the
 * form's here), plus the form's own.
 */
export interface FormMultiDateInputProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FormFieldName<TFieldValues, Date[] | null | undefined> =
    FormFieldName<TFieldValues, Date[] | null | undefined>,
  TTransformedValues = TFieldValues,
>
  extends
    FormBindingProps<TFieldValues, TName, TTransformedValues>,
    Omit<
      MultiDateInputProps,
      'bind' | 'name' | 'value' | 'defaultValue' | 'disabled'
    > {}

/**
 * The `FormMultiDateInput` component is a `MultiDateInput` bound to a field of a form: the form holds the picked dates as an array, earliest first, and the field's error, or the error of one of its dates, shows as its own `color` and `message`.
 *
 * Empty is `[]`, which a user gets back to by taking out each date, and a
 * field the form holds as `undefined` or `null` shows no dates. `z.array`
 * lets `[]` through, so for a required field check the length, as
 * `z.array(z.date()).min(1, 'Pick a day')` does. In a form with no schema,
 * `rules={{ required: 'Pick a day' }}` does it. `maxSelected` caps the dates
 * in the calendar. A smallest number is the schema's to check.
 *
 * The error of one date (`days.1`) shows on the control as a whole, and the
 * first one found is the one shown. An `inline` calendar has no input, so a
 * failed submit can't move focus to it.
 *
 * A failed submit focuses the first invalid field, and with `openOnFocus`,
 * on by default, that opens the popover over the error's text. Pass
 * `openOnFocus={false}` to keep the text in view.
 *
 * @function
 * @param {FormMultiDateInputProps} props - Props for FormMultiDateInput.
 * @param {React.Ref<HTMLInputElement>} ref - Forwarded to the `<input>`, along with the form's own ref. `null` with `inline`, which has none.
 * @returns {JSX.Element} The bound MultiDateInput control.
 *
 * @example
 * const form = useForm({ schema, defaultValues: { days: [] } });
 *
 * <Form form={form} onSubmit={values => request(values)}>
 *   <FormMultiDateInput name="days" label="Days off" />
 *   <FormSubmit>Request</FormSubmit>
 * </Form>
 */
export const FormMultiDateInput = forwardRef(function FormMultiDateInput(
  props: FormMultiDateInputProps,
  ref: React.ForwardedRef<HTMLInputElement>
) {
  return <MultiDateInput {...useBoundControl(props, ref, [])} />;
}) as BoundControl<
  Date[] | null | undefined,
  MultiDateInputProps,
  HTMLInputElement
>;
