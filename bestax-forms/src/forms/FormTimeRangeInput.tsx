import React, { forwardRef } from 'react';
import {
  TimeRangeInput,
  type TimeRangeInputProps,
  type TimeRangeValue,
} from '@allxsmith/bestax-bulma';
import type { FieldValues } from 'react-hook-form';
import {
  useBoundControl,
  type BoundControl,
  type FormBindingProps,
} from '../internal/bound';
import type { FormFieldName } from './useFormField';

/**
 * Props for the FormTimeRangeInput component: every prop `TimeRangeInput` takes, less the ones
 * the form owns (`name`, `value`, `defaultValue` and `disabled` are the
 * form's here), plus the form's own.
 */
export interface FormTimeRangeInputProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FormFieldName<TFieldValues, TimeRangeValue | null | undefined> =
    FormFieldName<TFieldValues, TimeRangeValue | null | undefined>,
  TTransformedValues = TFieldValues,
>
  extends
    FormBindingProps<TFieldValues, TName, TTransformedValues>,
    Omit<
      TimeRangeInputProps,
      'bind' | 'name' | 'value' | 'defaultValue' | 'disabled'
    > {}

/**
 * The `FormTimeRangeInput` component is a `TimeRangeInput` bound to a field of a form: the form holds the two times as a pair of `Date`s, start first, and the field's error, or the error of one of its times, shows as its own `color` and `message`.
 *
 * Either time is `null` until it's set, so an empty range is `[null, null]`,
 * and a field the form holds as `undefined` or `null` shows as one. Each
 * time reaches the form as it changes, on the wheels or typed. For a
 * required range check both, as
 * `z.tuple([z.date('Pick a start'), z.date('Pick an end')])` does. In a
 * form with no schema, `rules={{ required: true }}` lets `[null, null]`
 * through, so use a `validate` that checks both. An `inline` range has no inputs, so a failed submit can't move focus to it.
 *
 * The date part of each `Date` isn't the user's answer, and the two can
 * differ, so a schema should compare times of day. With `allowOvernight` the
 * end can come before the start, and reads as the next day's.
 *
 * A failed submit focuses the first invalid field, and with `openOnFocus`,
 * on by default, that opens the popover over the error's text. Pass
 * `openOnFocus={false}` to keep the text in view.
 *
 * @function
 * @param {FormTimeRangeInputProps} props - Props for FormTimeRangeInput.
 * @param {React.Ref<HTMLInputElement>} ref - Forwarded to the start `<input>`, along with the form's own ref. `null` with `inline`, which has none.
 * @returns {JSX.Element} The bound TimeRangeInput control.
 *
 * @example
 * const form = useForm({ schema, defaultValues: { hours: [null, null] } });
 *
 * <Form form={form} onSubmit={values => save(values)}>
 *   <FormTimeRangeInput name="hours" label="Opening hours" />
 *   <FormSubmit>Save</FormSubmit>
 * </Form>
 */
export const FormTimeRangeInput = forwardRef(function FormTimeRangeInput(
  props: FormTimeRangeInputProps,
  ref: React.ForwardedRef<HTMLInputElement>
) {
  return <TimeRangeInput {...useBoundControl(props, ref, [null, null])} />;
}) as BoundControl<
  TimeRangeValue | null | undefined,
  TimeRangeInputProps,
  HTMLInputElement
>;
