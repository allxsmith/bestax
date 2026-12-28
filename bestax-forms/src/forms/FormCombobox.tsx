import React, { forwardRef } from 'react';
import {
  Combobox,
  type ComboboxMultipleDataProps,
  type ComboboxSingleDataProps,
} from '@allxsmith/bestax-bulma';
import type { FieldValues } from 'react-hook-form';
import {
  useBoundControl,
  type BoundControl,
  type FormBindingProps,
} from '../internal/bound';
import type { FormFieldName } from './useFormField';

/**
 * Props for a FormCombobox that picks one item: every prop a `Combobox` with
 * `data` takes, less the ones the form owns (`name`, `value`, `defaultValue`
 * and `disabled` are the form's here), plus the form's own.
 */
export interface FormComboboxSingleProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FormFieldName<TFieldValues, string | null | undefined> =
    FormFieldName<TFieldValues, string | null | undefined>,
  TTransformedValues = TFieldValues,
>
  extends
    FormBindingProps<TFieldValues, TName, TTransformedValues>,
    Omit<
      ComboboxSingleDataProps,
      'bind' | 'name' | 'value' | 'defaultValue' | 'disabled'
    > {}

/**
 * Props for a FormCombobox that picks several items: the same props, over a
 * field that holds an array.
 */
export interface FormComboboxMultipleProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FormFieldName<TFieldValues, string[] | null | undefined> =
    FormFieldName<TFieldValues, string[] | null | undefined>,
  TTransformedValues = TFieldValues,
>
  extends
    FormBindingProps<TFieldValues, TName, TTransformedValues>,
    Omit<
      ComboboxMultipleDataProps,
      'bind' | 'name' | 'value' | 'defaultValue' | 'disabled'
    > {}

/** Props for the FormCombobox component, with one value or, with `multiple`, several. */
export type FormComboboxProps<TFieldValues extends FieldValues = FieldValues> =
  | FormComboboxSingleProps<TFieldValues>
  | FormComboboxMultipleProps<TFieldValues>;

/**
 * The `FormCombobox` component is a `Combobox` given `data` and bound to a field of a form: the form holds the picked item's value, or an array of them with `multiple`, and the field's error shows as its `message`.
 *
 * With one value, the field holds a string, or `null` once the user empties
 * the text and leaves, so a field that can be emptied is nullable in the
 * schema (`z.string().nullable()`). With `multiple` it holds an array, which
 * is empty with nothing picked. A field the form holds as `undefined`,
 * `null` or `""` shows as nothing picked. Text that was typed and not picked
 * never reaches the form.
 *
 * It binds the `data` form only. A `Combobox` built from parts keeps no
 * value of its own, so bind one with `FormField`. `Combobox` has no `color`,
 * so an error doesn't redraw the field. It shows as the message, in Bulma's
 * danger color.
 *
 * The field is marked touched once focus leaves the control as a whole, and
 * not as it moves to the list or to a tag's remove button. This needs
 * bestax-bulma 5.93.1 or newer.
 *
 * @function
 * @param {FormComboboxProps} props - Props for FormCombobox.
 * @param {React.Ref<HTMLDivElement>} ref - Forwarded to the `div.combobox` around the field and the list, along with the form's own ref.
 * @returns {JSX.Element} The bound combobox.
 *
 * @example
 * const form = useForm({ schema, defaultValues: { country: null } });
 *
 * <Form form={form} onSubmit={values => save(values)}>
 *   <FormCombobox name="country" label="Country" data={countries} />
 *   <FormSubmit>Save</FormSubmit>
 * </Form>
 */
export const FormCombobox = forwardRef(function FormCombobox(
  props: FormComboboxProps,
  ref: React.ForwardedRef<HTMLDivElement>
) {
  // Combobox has no `color`: it would read one as the text color helper.
  const { color: _color, ...field } = useBoundControl(
    props,
    ref,
    props.multiple ? [] : null
  );
  // Combobox takes `""` for a pick, so typing and deleting would clear it to
  // `null`, and `required` would read the field as filled.
  const value = field.value === '' ? null : field.value;
  // `field` is a union's props with `multiple` no longer tied to the value.
  return (
    <Combobox
      {...({ ...field, value } as unknown as ComboboxSingleDataProps)}
    />
  );
}) as BoundControl<
  string[] | null | undefined,
  ComboboxMultipleDataProps,
  HTMLDivElement
> &
  BoundControl<
    string | null | undefined,
    ComboboxSingleDataProps,
    HTMLDivElement
  >;
