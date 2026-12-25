import React, { forwardRef } from 'react';
import { Cascader, type CascaderProps } from '@allxsmith/bestax-bulma';
import type { FieldValues } from 'react-hook-form';
import type { BoundControl, FormBindingProps } from '../internal/bound';
import { useBoundResettingControl } from '../internal/boundResetting';
import type { FormFieldName } from './useFormField';

/**
 * Props for the FormCascader component: every prop `Cascader` takes, less
 * the ones the form owns (`name`, `value`, `defaultValue` and `disabled`
 * are the form's here), plus the form's own.
 */
export interface FormCascaderProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FormFieldName<TFieldValues, string | null | undefined> =
    FormFieldName<TFieldValues, string | null | undefined>,
  TTransformedValues = TFieldValues,
>
  extends
    FormBindingProps<TFieldValues, TName, TTransformedValues>,
    Omit<
      CascaderProps,
      'bind' | 'name' | 'value' | 'defaultValue' | 'disabled'
    > {
  /**
   * Called with the picked node's value, or `null` when it's cleared, before
   * the form gets it. The field shows its path. A form reset doesn't call it.
   */
  onChange?: ((value: string | null) => void) | undefined;
}

/**
 * The `FormCascader` component is a `Cascader` bound to a field of a form: the form holds the picked item's value, and the field's error shows as its own `color` and `message`.
 *
 * The field holds the picked item's own `value`, a string, not the path to
 * it, and `null` once it's cleared, so a field that can be cleared is
 * nullable in the schema (`z.string().nullable()`). A user can only clear it
 * with `clearable`. A field the form holds as `undefined` or `null` shows as
 * nothing picked. Start an empty one from `null` rather than `""`, which
 * `Cascader` takes for an item's value.
 *
 * The field is marked touched once focus leaves the control as a whole, and
 * not as it moves into the panel. This needs bestax-bulma 5.93.1 or
 * newer.
 *
 * @function
 * @param {FormCascaderProps} props - Props for FormCascader.
 * @param {React.Ref<HTMLInputElement>} ref - Forwarded to the field, the read-only `<input role="combobox">`, along with the form's own ref.
 * @returns {JSX.Element} The bound cascader.
 *
 * @example
 * const form = useForm({ schema, defaultValues: { city: null } });
 *
 * <Form form={form} onSubmit={values => save(values)}>
 *   <FormCascader name="city" label="City" data={places} clearable />
 *   <FormSubmit>Save</FormSubmit>
 * </Form>
 */
export const FormCascader = forwardRef(function FormCascader(
  props: FormCascaderProps,
  ref: React.ForwardedRef<HTMLInputElement>
) {
  return <Cascader {...useBoundResettingControl(props, ref, null)} />;
}) as BoundControl<string | null | undefined, CascaderProps, HTMLInputElement>;
