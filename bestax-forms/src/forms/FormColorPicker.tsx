import React, { forwardRef, useRef } from 'react';
import { ColorPicker, type ColorPickerProps } from '@allxsmith/bestax-bulma';
import type { FieldValues } from 'react-hook-form';
import {
  useBoundControl,
  type BoundControl,
  type FormBindingProps,
} from '../internal/bound';
import type { FormFieldName } from './useFormField';

/**
 * Props for the FormColorPicker component: every prop `ColorPicker` takes, less the ones
 * the form owns (`name`, `value`, `defaultValue` and `disabled` are the
 * form's here), plus the form's own.
 */
export interface FormColorPickerProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FormFieldName<TFieldValues, string | null | undefined> =
    FormFieldName<TFieldValues, string | null | undefined>,
  TTransformedValues = TFieldValues,
>
  extends
    FormBindingProps<TFieldValues, TName, TTransformedValues>,
    Omit<
      ColorPickerProps,
      'bind' | 'name' | 'value' | 'defaultValue' | 'disabled'
    > {}

/**
 * The `FormColorPicker` component is a `ColorPicker` bound to a field of a form: the form holds the picked color as a string, and the field's error shows as its own `message`.
 *
 * A picker always shows a color, so it has no empty value. A field the form
 * holds as `undefined`, `null` or `""` shows black, but the form holds no
 * color until one is picked, so a required color then fails while the picker
 * looks answered. Give the field a default value, or bind a `ColorInput`,
 * which can be empty. A pick is written in the control's `format`, `hsl()`
 * unless you pass another, and a value you give the form stays as you wrote
 * it, so write defaults in that format too. `ColorPicker` has no `color`, so an error
 * draws only its message in red.
 *
 * @function
 * @param {FormColorPickerProps} props - Props for FormColorPicker.
 * @param {React.Ref<HTMLDivElement>} ref - Forwarded to the picker's group element, along with the form's own ref.
 * @returns {JSX.Element} The bound color picker.
 *
 * @example
 * const form = useForm({ schema, defaultValues: { accent: '#00d1b2' } });
 *
 * <Form form={form} onSubmit={values => save(values)}>
 *   <FormColorPicker name="accent" label="Accent color" format="hex" />
 *   <FormSubmit>Save</FormSubmit>
 * </Form>
 */
export const FormColorPicker = forwardRef(function FormColorPicker(
  props: FormColorPickerProps,
  ref: React.ForwardedRef<HTMLDivElement>
) {
  // The error's `color` stays out: ColorPicker takes none, and would read it
  // as the text color helper.
  const { color: _color, value, ...field } = useBoundControl(props, ref, '');
  const reportedRef = useRef(false);
  return (
    <ColorPicker
      {...field}
      // `||`, since the picker can't read `""` and keeps the last color for it.
      value={value || '#000'}
      onChange={color => {
        reportedRef.current = true;
        field.onChange(color);
      }}
      onChangeEnd={color => {
        // Picking the black an empty field shows is no change to the picker,
        // so it calls no `onChange`.
        if (!value && !reportedRef.current) field.onChange(color);
        reportedRef.current = false;
        field.onChangeEnd?.(color);
      }}
    />
  );
}) as BoundControl<string | null | undefined, ColorPickerProps, HTMLDivElement>;
