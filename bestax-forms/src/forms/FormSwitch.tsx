import React, { forwardRef } from 'react';
import { Switch, type SwitchProps } from '@allxsmith/bestax-bulma';
import type { FieldValues } from 'react-hook-form';
import type { BoundControl, FormBindingProps } from '../internal/bound';
import {
  useBoundCheckbox,
  type FormMessageProps,
} from '../internal/boundCheckbox';
import type { FormFieldName } from './useFormField';

/**
 * Props for the FormSwitch component: every prop `Switch` takes, less the
 * ones the form owns (`name`, `checked`, `defaultChecked`, `defaultValue`
 * and `disabled` are the form's here), plus the form's own and the
 * `message` that `Switch` has no prop for.
 */
export interface FormSwitchProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FormFieldName<TFieldValues, boolean | null | undefined> =
    FormFieldName<TFieldValues, boolean | null | undefined>,
  TTransformedValues = TFieldValues,
>
  extends
    FormBindingProps<TFieldValues, TName, TTransformedValues>,
    FormMessageProps,
    Omit<
      SwitchProps,
      'name' | 'checked' | 'defaultChecked' | 'defaultValue' | 'disabled'
    > {}

/**
 * The `FormSwitch` component is a `Switch` bound to a field of a form: the form holds `true` while it's on and `false` while it's off, and the field's error shows under the switch and is announced with it.
 *
 * The field holds a boolean, and `undefined` or `null` shows as off.
 *
 * It renders what `Switch` does, with the help text or the error after it and
 * no `Field` around the two, so put it in a `Field` where you'd put the
 * control in one. `value` is still `Switch`'s own: what a native post
 * sends for a switch that's on, which the form never reads.
 *
 * Reset it with the form's `reset()`. A `<button type="reset">` changes what
 * the browser shows and not what the form holds, so the two can differ.
 *
 * @function
 * @param {FormSwitchProps} props - Props for FormSwitch.
 * @param {React.Ref<HTMLInputElement>} ref - Forwarded to the `<input>`, along with the form's own ref.
 * @returns {JSX.Element} The bound switch, and its help text or error after it.
 *
 * @example
 * const form = useForm({ schema, defaultValues: { alerts: true } });
 *
 * <Form form={form} onSubmit={values => save(values)}>
 *   <Field>
 *     <FormSwitch name="alerts">Email me about sign-ins</FormSwitch>
 *   </Field>
 *   <FormSubmit>Save</FormSubmit>
 * </Form>
 */
export const FormSwitch = forwardRef(function FormSwitch(
  props: FormSwitchProps,
  ref: React.ForwardedRef<HTMLInputElement>
) {
  const { field, messageEl } = useBoundCheckbox(props, ref);
  return (
    <>
      <Switch {...field} />
      {messageEl}
    </>
  );
}) as BoundControl<
  boolean | null | undefined,
  SwitchProps & FormMessageProps,
  HTMLInputElement,
  'name' | 'checked' | 'defaultChecked' | 'defaultValue' | 'disabled'
>;
