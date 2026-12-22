import React, { forwardRef } from 'react';
import { Checkbox, type CheckboxProps } from '@allxsmith/bestax-bulma';
import type { FieldValues } from 'react-hook-form';
import type { BoundControl, FormBindingProps } from '../internal/bound';
import {
  useBoundCheckbox,
  type FormMessageProps,
} from '../internal/boundCheckbox';
import type { FormFieldName } from './useFormField';

/**
 * Props for the FormCheckbox component: every prop `Checkbox` takes, less the
 * ones the form owns (`name`, `checked`, `defaultChecked`, `defaultValue`
 * and `disabled` are the form's here), plus the form's own and the
 * `message` that `Checkbox` has no prop for.
 */
export interface FormCheckboxProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FormFieldName<TFieldValues, boolean | null | undefined> =
    FormFieldName<TFieldValues, boolean | null | undefined>,
  TTransformedValues = TFieldValues,
>
  extends
    FormBindingProps<TFieldValues, TName, TTransformedValues>,
    FormMessageProps,
    Omit<
      CheckboxProps,
      'name' | 'checked' | 'defaultChecked' | 'defaultValue' | 'disabled'
    > {}

/**
 * The `FormCheckbox` component is a `Checkbox` bound to a field of a form: the form holds `true` or `false`, and the field's error shows under the box and is announced with it.
 *
 * The field holds a boolean, and `undefined` or `null` shows as unchecked.
 * For a box that has to be checked, have the schema say so
 * (`z.boolean().refine(agreed => agreed, 'Accept the terms')`). For several
 * boxes that fill one array, use `FormCheckboxes`.
 *
 * It renders what `Checkbox` does, with the help text or the error after it and
 * no `Field` around the two, so put it in a `Field` where you'd put the
 * control in one. `value` is still `Checkbox`'s own: what a native post
 * sends for a checked box, which the form never reads.
 *
 * Reset it with the form's `reset()`. A `<button type="reset">` changes what
 * the browser shows and not what the form holds, so the two can differ.
 *
 * @function
 * @param {FormCheckboxProps} props - Props for FormCheckbox.
 * @param {React.Ref<HTMLInputElement>} ref - Forwarded to the `<input>`, along with the form's own ref.
 * @returns {JSX.Element} The bound checkbox, and its help text or error after it.
 *
 * @example
 * const form = useForm({ schema, defaultValues: { terms: false } });
 *
 * <Form form={form} onSubmit={values => join(values)}>
 *   <Field>
 *     <FormCheckbox name="terms">I accept the terms</FormCheckbox>
 *   </Field>
 *   <FormSubmit>Join</FormSubmit>
 * </Form>
 */
export const FormCheckbox = forwardRef(function FormCheckbox(
  props: FormCheckboxProps,
  ref: React.ForwardedRef<HTMLInputElement>
) {
  const { field, messageEl } = useBoundCheckbox(props, ref);
  return (
    <>
      <Checkbox {...field} />
      {messageEl}
    </>
  );
}) as BoundControl<
  boolean | null | undefined,
  CheckboxProps & FormMessageProps,
  HTMLInputElement,
  'name' | 'checked' | 'defaultChecked' | 'defaultValue' | 'disabled'
>;
