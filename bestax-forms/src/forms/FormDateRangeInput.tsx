import React, { forwardRef } from 'react';
import {
  DateRangeInput,
  type DateRangeInputProps,
  type DateRangeValue,
} from '@allxsmith/bestax-bulma';
import type { FieldValues } from 'react-hook-form';
import {
  useBoundControl,
  type BoundControl,
  type FormBindingProps,
} from '../internal/bound';
import type { FormFieldName } from './useFormField';

/**
 * Props for the FormDateRangeInput component: every prop `DateRangeInput` takes, less the ones
 * the form owns (`name`, `value`, `defaultValue` and `disabled` are the
 * form's here), plus the form's own.
 */
export interface FormDateRangeInputProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FormFieldName<TFieldValues, DateRangeValue | null | undefined> =
    FormFieldName<TFieldValues, DateRangeValue | null | undefined>,
  TTransformedValues = TFieldValues,
>
  extends
    FormBindingProps<TFieldValues, TName, TTransformedValues>,
    Omit<
      DateRangeInputProps,
      'bind' | 'name' | 'value' | 'defaultValue' | 'disabled'
    > {}

/**
 * The `FormDateRangeInput` component is a `DateRangeInput` bound to a field of a form: the form holds the two dates as a pair, start first, and the field's error, or the error of one of its dates, shows as its own `color` and `message`.
 *
 * Either date is `null` until it's set, so an empty range is `[null, null]`,
 * and a field the form holds as `undefined` or `null` shows as one. A pick
 * in the calendar reaches the form once both dates are picked, and typing
 * reaches it one date at a time. For a required range check both dates, as
 * `z.tuple([z.date('Pick a start'), z.date('Pick an end')])` does. In a
 * form with no schema, `rules={{ required: true }}` lets `[null, null]`
 * through, so use a `validate` that checks both. An `inline` range has no inputs, so a failed submit can't move focus to it.
 *
 * A failed submit focuses the first invalid field, and with `openOnFocus`,
 * on by default, that opens the popover over the error's text. Pass
 * `openOnFocus={false}` to keep the text in view.
 *
 * @function
 * @param {FormDateRangeInputProps} props - Props for FormDateRangeInput.
 * @param {React.Ref<HTMLInputElement>} ref - Forwarded to the start `<input>`, along with the form's own ref. `null` with `inline`, which has none.
 * @returns {JSX.Element} The bound DateRangeInput control.
 *
 * @example
 * const form = useForm({ schema, defaultValues: { stay: [null, null] } });
 *
 * <Form form={form} onSubmit={values => book(values)}>
 *   <FormDateRangeInput name="stay" label="Stay" />
 *   <FormSubmit>Book</FormSubmit>
 * </Form>
 */
export const FormDateRangeInput = forwardRef(function FormDateRangeInput(
  props: FormDateRangeInputProps,
  ref: React.ForwardedRef<HTMLInputElement>
) {
  return <DateRangeInput {...useBoundControl(props, ref, [null, null])} />;
}) as BoundControl<
  DateRangeValue | null | undefined,
  DateRangeInputProps,
  HTMLInputElement
>;
