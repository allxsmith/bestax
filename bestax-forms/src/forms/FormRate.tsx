import React, { forwardRef } from 'react';
import { Rate, type RateProps } from '@allxsmith/bestax-bulma';
import type { FieldValues } from 'react-hook-form';
import {
  useBoundControl,
  type BoundControl,
  type FormBindingProps,
} from '../internal/bound';
import type { FormFieldName } from './useFormField';

/**
 * Props for the FormRate component: every prop `Rate` takes, less the ones
 * the form owns (`name`, `value`, `defaultValue` and `disabled` are the
 * form's here), plus the form's own.
 */
export interface FormRateProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FormFieldName<TFieldValues, number | null | undefined> =
    FormFieldName<TFieldValues, number | null | undefined>,
  TTransformedValues = TFieldValues,
>
  extends
    FormBindingProps<TFieldValues, TName, TTransformedValues>,
    Omit<RateProps, 'bind' | 'name' | 'value' | 'defaultValue' | 'disabled'> {}

/**
 * The `FormRate` component is a `Rate` bound to a field of a form: the form holds the rating as a number, and the field's error shows as its own `color` and `message`.
 *
 * No stars is `0`, which is what picking the current star again sets, and a
 * field the form holds as `undefined` or `null` shows no stars too. `0` is a
 * number like any other to a validator, so a rating that has to be given is
 * `z.number().min(1)`. With no schema it's `rules={{ min: { value: 1,
 * message: 'Pick a rating' } }}` and a default value of `0`: `required` lets `0` through, and `min` lets a field
 * with no value through.
 *
 * @function
 * @param {FormRateProps} props - Props for FormRate.
 * @param {React.Ref<HTMLDivElement>} ref - Forwarded to the group element that takes focus, along with the form's own ref.
 * @returns {JSX.Element} The bound rating.
 *
 * @example
 * const form = useForm({ schema, defaultValues: { stars: 0 } });
 *
 * <Form form={form} onSubmit={values => review(values)}>
 *   <FormRate name="stars" label="Rating" />
 *   <FormSubmit>Send</FormSubmit>
 * </Form>
 */
export const FormRate = forwardRef(function FormRate(
  props: FormRateProps,
  ref: React.ForwardedRef<HTMLDivElement>
) {
  return <Rate {...useBoundControl(props, ref, 0)} />;
}) as BoundControl<number | null | undefined, RateProps, HTMLDivElement>;
