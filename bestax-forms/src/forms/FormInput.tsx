import React, { forwardRef } from 'react';
import { Input, type InputProps } from '@allxsmith/bestax-bulma';
import type { FieldValues } from 'react-hook-form';
import {
  useBoundControl,
  type BoundControl,
  type FormBindingProps,
} from '../internal/bound';
import type { FormFieldName } from './useFormField';

/**
 * Props for the FormInput component: every prop `Input` takes, less the
 * ones the form owns (`name`, `value`, `defaultValue` and `disabled` are
 * the form's here), plus the form's own.
 */
export interface FormInputProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FormFieldName<TFieldValues, string | null | undefined> =
    FormFieldName<TFieldValues, string | null | undefined>,
  TTransformedValues = TFieldValues,
>
  extends
    FormBindingProps<TFieldValues, TName, TTransformedValues>,
    Omit<InputProps, 'bind' | 'name' | 'value' | 'defaultValue' | 'disabled'> {}

/**
 * The `FormInput` component is an `Input` bound to a field of a form: it shows the field's value, reports each change and blur to the form, and shows the field's error as its own `color` and `message`.
 *
 * The form holds the text as a string for every `type` that is typed
 * into: with `type="number"` the field is still a string, such as `"42"`,
 * and empty is `""`. Turning it into a number is the schema's job
 * (`z.coerce.number()`). A field the form holds as `undefined` or `null`
 * shows as an empty input. It isn't for `type="checkbox"`, `"radio"` or
 * `"file"`, which hold no text: bind `Checkbox`, `Radios` or `File`.
 *
 * @function
 * @param {FormInputProps} props - Props for FormInput.
 * @param {React.Ref<HTMLInputElement>} ref - Forwarded to the `<input>`, along with the form's own ref.
 * @returns {JSX.Element} The bound input.
 *
 * @example
 * const form = useForm({ schema, defaultValues: { email: '' } });
 *
 * <Form form={form} onSubmit={values => save(values)}>
 *   <FormInput name="email" label="Email" type="email" />
 *   <FormSubmit>Sign up</FormSubmit>
 * </Form>
 */
export const FormInput = forwardRef(function FormInput(
  props: FormInputProps,
  ref: React.ForwardedRef<HTMLInputElement>
) {
  return <Input {...useBoundControl(props, ref, '')} />;
}) as BoundControl<string | null | undefined, InputProps, HTMLInputElement>;
