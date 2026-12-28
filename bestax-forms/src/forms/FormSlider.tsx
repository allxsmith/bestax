import React, { forwardRef } from 'react';
import {
  Slider,
  type SliderProps,
  type SliderRangeProps,
  type SliderSingleProps,
} from '@allxsmith/bestax-bulma';
import type { FieldValues } from 'react-hook-form';
import {
  useBoundControl,
  type BoundControl,
  type FormBindingProps,
} from '../internal/bound';
import type { FormFieldName } from './useFormField';

/**
 * Props for a FormSlider with one thumb: every prop a single `Slider` takes,
 * less the ones the form owns, plus the form's own. The field holds a number.
 */
export interface FormSliderSingleProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FormFieldName<TFieldValues, number | null | undefined> =
    FormFieldName<TFieldValues, number | null | undefined>,
  TTransformedValues = TFieldValues,
>
  extends
    FormBindingProps<TFieldValues, TName, TTransformedValues>,
    Omit<
      SliderSingleProps,
      'bind' | 'name' | 'value' | 'defaultValue' | 'disabled'
    > {}

/**
 * Props for a FormSlider with `range`: every prop a range `Slider` takes,
 * less the ones the form owns, plus the form's own. The field holds a pair,
 * `[low, high]`.
 */
export interface FormSliderRangeProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FormFieldName<
    TFieldValues,
    [number, number] | null | undefined
  > = FormFieldName<TFieldValues, [number, number] | null | undefined>,
  TTransformedValues = TFieldValues,
>
  extends
    FormBindingProps<TFieldValues, TName, TTransformedValues>,
    Omit<
      SliderRangeProps,
      'bind' | 'name' | 'value' | 'defaultValue' | 'disabled'
    > {}

/**
 * Props for the FormSlider component: every prop `Slider` takes, less the
 * ones the form owns (`name`, `value`, `defaultValue` and `disabled` are the
 * form's here), plus the form's own. As on `Slider`, `range` decides the
 * rest: the field holds a number without it, and a pair with it.
 * @helperProps Helper props go on the `.slider` wrapper `<div>`, with
 * `className`. The other attributes go on the `<input>`, the low thumb's in
 * range mode, where `form`, `aria-invalid`, `aria-errormessage`,
 * `aria-readonly` and `aria-disabled` go on both thumbs.
 * @extraProp {React.Ref<HTMLInputElement>} [ref] - Ref forwarded to the `<input>`, the low thumb's in range mode.
 */
export type FormSliderProps = FormSliderSingleProps | FormSliderRangeProps;

/**
 * The `FormSlider` component is a `Slider` bound to a field of a form: the form holds a number, or with `range` a `[low, high]` pair, and the field's error shows as its own `color` and `message`.
 *
 * A slider has no empty value: a thumb is always somewhere. A field the form
 * holds as `undefined` or `null` shows at `min`, and in a range at `min` and
 * `max`, but the form still holds nothing until a thumb moves, so a required
 * number then fails while the slider looks answered. In a range, moving one
 * thumb gives the form the other's value too, and that's `max` even where
 * `step` doesn't land on it. Give the field a default value.
 *
 * @function
 * @param {FormSliderProps} props - Props for FormSlider.
 * @param {React.Ref<HTMLInputElement>} ref - Forwarded to the `<input>`, the low thumb's in a range, along with the form's own ref.
 * @returns {JSX.Element} The bound slider.
 *
 * @example
 * const form = useForm({ schema, defaultValues: { volume: 50, price: [20, 80] } });
 *
 * <Form form={form} onSubmit={values => save(values)}>
 *   <FormSlider name="volume" label="Volume" />
 *   <FormSlider name="price" label="Price" range />
 *   <FormSubmit>Save</FormSubmit>
 * </Form>
 */
export const FormSlider = forwardRef(function FormSlider(
  props: FormSliderProps,
  ref: React.ForwardedRef<HTMLInputElement>
) {
  const { min = 0, max = 100 } = props;
  const field = useBoundControl(props, ref, props.range ? [min, max] : min);
  // `useBoundControl` hands back the union's props as one object, so which of
  // Slider's two shapes they are is read from `range` again, by Slider.
  return <Slider {...(field as SliderProps)} />;
}) as BoundControl<
  number | null | undefined,
  SliderSingleProps,
  HTMLInputElement
> &
  BoundControl<
    [number, number] | null | undefined,
    SliderRangeProps,
    HTMLInputElement
  >;
