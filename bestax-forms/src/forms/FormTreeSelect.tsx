import React, { forwardRef } from 'react';
import {
  TreeSelect,
  type TreeSelectCheckboxProps,
  type TreeSelectProps,
  type TreeSelectSingleProps,
} from '@allxsmith/bestax-bulma';
import type { FieldValues } from 'react-hook-form';
import type { BoundControl, FormBindingProps } from '../internal/bound';
import { useBoundResettingControl } from '../internal/boundResetting';
import type { FormFieldName } from './useFormField';

/**
 * Props for a FormTreeSelect that picks one item: every prop `TreeSelect`
 * takes, less the ones the form owns (`name`, `value`, `defaultValue` and
 * `disabled` are the form's here), plus the form's own.
 */
export interface FormTreeSelectSingleProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FormFieldName<TFieldValues, string | null | undefined> =
    FormFieldName<TFieldValues, string | null | undefined>,
  TTransformedValues = TFieldValues,
>
  extends
    FormBindingProps<TFieldValues, TName, TTransformedValues>,
    Omit<
      TreeSelectSingleProps,
      'bind' | 'name' | 'value' | 'defaultValue' | 'disabled'
    > {
  /**
   * Called with the picked item's value, or `null` when it's cleared, before
   * the form gets it. A form reset doesn't call it.
   */
  onChange?: ((value: string | null) => void) | undefined;
}

/**
 * Props for a FormTreeSelect with a box on every item: the same props, over
 * a field that holds an array.
 */
export interface FormTreeSelectCheckboxProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FormFieldName<TFieldValues, string[] | null | undefined> =
    FormFieldName<TFieldValues, string[] | null | undefined>,
  TTransformedValues = TFieldValues,
>
  extends
    FormBindingProps<TFieldValues, TName, TTransformedValues>,
    Omit<
      TreeSelectCheckboxProps,
      'bind' | 'name' | 'value' | 'defaultValue' | 'disabled'
    > {
  /**
   * Called with the new list, shaped by `checkedStrategy`, before the form
   * gets it. A form reset doesn't call it.
   */
  onChange?: ((value: string[]) => void) | undefined;
}

/** Props for the FormTreeSelect component, in any of its selection modes. */
export type FormTreeSelectProps<
  TFieldValues extends FieldValues = FieldValues,
> =
  | FormTreeSelectSingleProps<TFieldValues>
  | FormTreeSelectCheckboxProps<TFieldValues>;

/**
 * The `FormTreeSelect` component is a `TreeSelect` bound to a field of a form: the form holds the picked item's value, or an array of the checked ones, and the field's error shows as its own `color` and `message`.
 *
 * With `selectionMode="single"`, the default, the field holds a string, or
 * `null` once it's cleared, so a field that can be cleared is nullable in
 * the schema (`z.string().nullable()`). A user can only clear it with
 * `clearable`. In the checkbox modes it holds an array, which
 * `checkedStrategy` shapes, and which is empty with nothing checked. A field
 * the form holds as `undefined` or `null` shows as nothing picked. Start an
 * empty one from `null` rather than `""`, which `TreeSelect` takes for an
 * item's value.
 *
 * The field is marked touched once focus leaves the control as a whole, and
 * not as it moves into the panel. This needs bestax-bulma 5.93.1 or
 * newer.
 *
 * @function
 * @param {FormTreeSelectProps} props - Props for FormTreeSelect.
 * @param {React.Ref<HTMLInputElement>} ref - Forwarded to the field, the read-only `<input role="combobox">`, along with the form's own ref.
 * @returns {JSX.Element} The bound tree select.
 *
 * @example
 * const form = useForm({ schema, defaultValues: { folder: null } });
 *
 * <Form form={form} onSubmit={values => move(values)}>
 *   <FormTreeSelect name="folder" label="Save to" data={folders} clearable />
 *   <FormSubmit>Move</FormSubmit>
 * </Form>
 */
export const FormTreeSelect = forwardRef(function FormTreeSelect(
  props: FormTreeSelectProps,
  ref: React.ForwardedRef<HTMLInputElement>
) {
  const { selectionMode = 'single' } = props;
  const field = useBoundResettingControl(
    props,
    ref,
    selectionMode === 'single' ? null : []
  );
  // `field` is a union's props with the mode no longer tied to the value.
  return <TreeSelect {...(field as TreeSelectProps)} />;
}) as BoundControl<
  string[] | null | undefined,
  TreeSelectCheckboxProps,
  HTMLInputElement
> &
  BoundControl<
    string | null | undefined,
    TreeSelectSingleProps,
    HTMLInputElement
  >;
