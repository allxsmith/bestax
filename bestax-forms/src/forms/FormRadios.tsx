import React, { forwardRef } from 'react';
import { Radios, type RadiosProps } from '@allxsmith/bestax-bulma';
import type { FieldValues } from 'react-hook-form';
import {
  useBoundControl,
  type BoundControl,
  type FormBindingProps,
} from '../internal/bound';
import type { FormFieldName } from './useFormField';

/**
 * Props for the FormRadios component: every prop `Radios` takes, less the
 * ones the form owns (`name`, `value`, `defaultValue` and `disabled` are the
 * form's here), plus the form's own.
 */
export interface FormRadiosProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FormFieldName<TFieldValues, string | null | undefined> =
    FormFieldName<TFieldValues, string | null | undefined>,
  TTransformedValues = TFieldValues,
>
  extends
    FormBindingProps<TFieldValues, TName, TTransformedValues>,
    Omit<RadiosProps, 'name' | 'value' | 'defaultValue' | 'disabled'> {}

/**
 * The `FormRadios` component is a `Radios` group bound to a field of a form: the form holds the picked radio's value, and the field's error shows as the group's `message`.
 *
 * Put `Radio`s or `RadioCard`s in it, each with a `value` and none with a
 * `name`: they take the group's. One radio holds no field of its own, so
 * there's no bound `Radio` or `RadioCard`. A field the form holds as
 * `undefined`, `null` or `""` shows as nothing picked, and a user can't go
 * back to that once they pick one. An enum field takes no `""` as its
 * default, so leave it out of `defaultValues` to start there.
 *
 * `Radios` has no `color`, so an error doesn't redraw the radios. It shows
 * as the message, in Bulma's danger color.
 *
 * Reset it with the form's `reset()`. A `<button type="reset">` changes what
 * the browser shows and not what the form holds, so the two can differ.
 *
 * @function
 * @param {FormRadiosProps} props - Props for FormRadios.
 * @param {React.Ref<HTMLDivElement | HTMLFieldSetElement>} ref - Forwarded to the group element, along with the form's own ref.
 * @returns {JSX.Element} The bound group.
 *
 * @example
 * const form = useForm({ schema, defaultValues: { speed: '' } });
 *
 * <Form form={form} onSubmit={values => ship(values)}>
 *   <FormRadios name="speed" label="Shipping">
 *     <Radio value="standard">Standard</Radio>
 *     <Radio value="express">Express</Radio>
 *   </FormRadios>
 *   <FormSubmit>Ship</FormSubmit>
 * </Form>
 */
export const FormRadios = forwardRef(function FormRadios(
  props: FormRadiosProps,
  ref: React.ForwardedRef<HTMLDivElement | HTMLFieldSetElement>
) {
  // The group has no `color`: it would read one as the text color helper.
  const { color: _color, ...field } = useBoundControl(props, ref, '');
  return <Radios {...field} />;
}) as BoundControl<
  string | null | undefined,
  RadiosProps,
  HTMLDivElement | HTMLFieldSetElement
>;
