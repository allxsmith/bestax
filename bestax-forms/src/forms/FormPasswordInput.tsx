import React, { forwardRef } from 'react';
import {
  PasswordInput,
  type PasswordInputProps,
} from '@allxsmith/bestax-bulma';
import type { FieldValues } from 'react-hook-form';
import {
  useBoundControl,
  type BoundControl,
  type FormBindingProps,
} from '../internal/bound';
import type { FormFieldName } from './useFormField';

/**
 * Props for the FormPasswordInput component: every prop `PasswordInput` takes, less the
 * ones the form owns (`name`, `value`, `defaultValue` and `disabled` are
 * the form's here), plus the form's own.
 */
export interface FormPasswordInputProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FormFieldName<TFieldValues, string | null | undefined> =
    FormFieldName<TFieldValues, string | null | undefined>,
  TTransformedValues = TFieldValues,
>
  extends
    FormBindingProps<TFieldValues, TName, TTransformedValues>,
    Omit<
      PasswordInputProps,
      'bind' | 'name' | 'value' | 'defaultValue' | 'disabled'
    > {}

/**
 * The `FormPasswordInput` component is a `PasswordInput` bound to a field of a form: it shows the field's value behind its show and hide toggle, reports each change and blur to the form, and shows the field's error as its own `color` and `message`.
 *
 * The form holds the password as a string. A rule that reads two fields,
 * such as a confirmation that has to match, goes in the schema
 * (`refine`, with `path` naming the field that shows the error). A field
 * the form holds as `undefined` or `null` shows as an empty input.
 *
 * The form holds the value, so the input is a controlled one, and React
 * writes a controlled input's value into its `value` attribute. The
 * password sits in the page's markup while the field holds it, as it does
 * for a `PasswordInput` you pass a `value`.
 *
 * @function
 * @param {FormPasswordInputProps} props - Props for FormPasswordInput.
 * @param {React.Ref<HTMLInputElement>} ref - Forwarded to the `<input>`, along with the form's own ref.
 * @returns {JSX.Element} The bound control.
 *
 * @example
 * const form = useForm({ schema, defaultValues: { password: '' } });
 *
 * <Form form={form} onSubmit={values => signIn(values)}>
 *   <FormPasswordInput
 *     name="password"
 *     label="Password"
 *     autoComplete="current-password"
 *   />
 *   <FormSubmit>Sign in</FormSubmit>
 * </Form>
 */
export const FormPasswordInput = forwardRef(function FormPasswordInput(
  props: FormPasswordInputProps,
  ref: React.ForwardedRef<HTMLInputElement>
) {
  return <PasswordInput {...useBoundControl(props, ref, '')} />;
}) as BoundControl<
  string | null | undefined,
  PasswordInputProps,
  HTMLInputElement
>;
