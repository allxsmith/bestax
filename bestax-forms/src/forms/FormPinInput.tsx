import React, { forwardRef } from 'react';
import { PinInput, type PinInputProps } from '@allxsmith/bestax-bulma';
import type { FieldValues } from 'react-hook-form';
import {
  useBoundControl,
  type BoundControl,
  type FormBindingProps,
} from '../internal/bound';
import type { FormFieldName } from './useFormField';

/**
 * Props for the FormPinInput component: every prop `PinInput` takes, less
 * the ones the form owns (`name`, `value`, `defaultValue` and `disabled`
 * are the form's here), plus the form's own.
 */
export interface FormPinInputProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FormFieldName<TFieldValues, string | null | undefined> =
    FormFieldName<TFieldValues, string | null | undefined>,
  TTransformedValues = TFieldValues,
>
  extends
    FormBindingProps<TFieldValues, TName, TTransformedValues>,
    Omit<
      PinInputProps,
      'bind' | 'name' | 'value' | 'defaultValue' | 'disabled'
    > {}

/**
 * The `FormPinInput` component is a `PinInput` bound to a field of a form: it shows the field's code, reports each change and blur to the form, and shows the field's error as its own `color` and `message`.
 *
 * The form holds the code as a string, so a code keeps its leading zeros,
 * and a partial code is in the form as it's typed: check its length in the
 * schema (`z.string().length(6)`). A field the form holds as `undefined`
 * or `null` shows as empty boxes.
 *
 * @function
 * @param {FormPinInputProps} props - Props for FormPinInput.
 * @param {React.Ref<HTMLInputElement>} ref - Forwarded to the `<input>` that holds the code, along with the form's own ref.
 * @returns {JSX.Element} The bound PIN input.
 *
 * @example
 * const form = useForm({ schema, defaultValues: { code: '' } });
 *
 * <Form form={form} onSubmit={values => verify(values)}>
 *   <FormPinInput name="code" label="Code" />
 *   <FormSubmit>Verify</FormSubmit>
 * </Form>
 */
export const FormPinInput = forwardRef(function FormPinInput(
  props: FormPinInputProps,
  ref: React.ForwardedRef<HTMLInputElement>
) {
  return <PinInput {...useBoundControl(props, ref, '')} />;
}) as BoundControl<string | null | undefined, PinInputProps, HTMLInputElement>;
