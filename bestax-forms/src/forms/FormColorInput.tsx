import React, { forwardRef } from 'react';
import { ColorInput, type ColorInputProps } from '@allxsmith/bestax-bulma';
import type { FieldValues } from 'react-hook-form';
import {
  useBoundControl,
  type BoundControl,
  type FormBindingProps,
} from '../internal/bound';
import type { FormFieldName } from './useFormField';

/**
 * Props for the FormColorInput component: every prop `ColorInput` takes, less the ones
 * the form owns (`name`, `value`, `defaultValue` and `disabled` are the
 * form's here), plus the form's own.
 */
export interface FormColorInputProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FormFieldName<TFieldValues, string | null | undefined> =
    FormFieldName<TFieldValues, string | null | undefined>,
  TTransformedValues = TFieldValues,
>
  extends
    FormBindingProps<TFieldValues, TName, TTransformedValues>,
    Omit<
      ColorInputProps,
      'bind' | 'name' | 'value' | 'defaultValue' | 'disabled'
    > {}

/**
 * The `FormColorInput` component is a `ColorInput` bound to a field of a form: the form holds the color as a string, typed or picked, and the field's error shows as its own `color` and `message`.
 *
 * The string is written in the control's `format`, `hsl()` unless you pass
 * another, so a schema that checks for a hex color goes with
 * `format="hex"`. A value you give the form stays as you wrote it, so write
 * defaults in that format too. Empty is `""`, and a field the form holds as `undefined`
 * or `null` shows as empty.
 *
 * @function
 * @param {FormColorInputProps} props - Props for FormColorInput.
 * @param {React.Ref<HTMLInputElement>} ref - Forwarded to the text `<input>`, along with the form's own ref.
 * @returns {JSX.Element} The bound color input.
 *
 * @example
 * const form = useForm({ schema, defaultValues: { accent: '' } });
 *
 * <Form form={form} onSubmit={values => save(values)}>
 *   <FormColorInput name="accent" label="Accent color" format="hex" />
 *   <FormSubmit>Save</FormSubmit>
 * </Form>
 */
export const FormColorInput = forwardRef(function FormColorInput(
  props: FormColorInputProps,
  ref: React.ForwardedRef<HTMLInputElement>
) {
  return <ColorInput {...useBoundControl(props, ref, '')} />;
}) as BoundControl<
  string | null | undefined,
  ColorInputProps,
  HTMLInputElement
>;
