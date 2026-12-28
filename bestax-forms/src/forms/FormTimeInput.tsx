import React, { forwardRef } from 'react';
import { TimeInput, type TimeInputProps } from '@allxsmith/bestax-bulma';
import type { FieldValues } from 'react-hook-form';
import {
  useBoundControl,
  type BoundControl,
  type FormBindingProps,
} from '../internal/bound';
import type { FormFieldName } from './useFormField';

/**
 * Props for the FormTimeInput component: every prop `TimeInput` takes, less the ones
 * the form owns (`name`, `value`, `defaultValue` and `disabled` are the
 * form's here), plus the form's own.
 */
export interface FormTimeInputProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FormFieldName<TFieldValues, Date | null | undefined> =
    FormFieldName<TFieldValues, Date | null | undefined>,
  TTransformedValues = TFieldValues,
>
  extends
    FormBindingProps<TFieldValues, TName, TTransformedValues>,
    Omit<
      TimeInputProps,
      'bind' | 'name' | 'value' | 'defaultValue' | 'disabled'
    > {}

/**
 * The `FormTimeInput` component is a `TimeInput` bound to a field of a form: the form holds a `Date` whose time of day is the one picked, or `null` while nothing is, and the field's error shows as its own `color` and `message`.
 *
 * The date part isn't the user's answer. It's the one the value had, or
 * today's in a field that started empty, after the popover's Now button, and
 * from a phone's native input. So a schema should read the time of day alone,
 * or combine it with a date from another field. A field the form holds as `undefined`
 * or `null` shows as empty, and a required time is `z.date('Pick a time')`.
 * The text field has no way for the user to empty it again:
 * `form.setValue(name, null)` does it from code. An `inline` picker has no
 * input, so a failed submit can't move focus to it.
 *
 * A failed submit focuses the first invalid field, and with `openOnFocus`,
 * on by default, that opens the popover over the error's text. Pass
 * `openOnFocus={false}` to keep the text in view.
 *
 * @function
 * @param {FormTimeInputProps} props - Props for FormTimeInput.
 * @param {React.Ref<HTMLInputElement>} ref - Forwarded to the text or native `<input>`, along with the form's own ref. `null` with `inline`, which has none.
 * @returns {JSX.Element} The bound TimeInput control.
 *
 * @example
 * const form = useForm({ schema, defaultValues: { at: null } });
 *
 * <Form form={form} onSubmit={values => book(values)}>
 *   <FormTimeInput name="at" label="Time" />
 *   <FormSubmit>Book</FormSubmit>
 * </Form>
 */
export const FormTimeInput = forwardRef(function FormTimeInput(
  props: FormTimeInputProps,
  ref: React.ForwardedRef<HTMLInputElement>
) {
  return <TimeInput {...useBoundControl(props, ref, null)} />;
}) as BoundControl<Date | null | undefined, TimeInputProps, HTMLInputElement>;
