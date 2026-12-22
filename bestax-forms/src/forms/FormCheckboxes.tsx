import React, { forwardRef } from 'react';
import { Checkboxes, type CheckboxesProps } from '@allxsmith/bestax-bulma';
import type { FieldValues } from 'react-hook-form';
import {
  useBoundControl,
  type BoundControl,
  type FormBindingProps,
} from '../internal/bound';
import type { FormFieldName } from './useFormField';

/**
 * Props for the FormCheckboxes component: every prop `Checkboxes` takes,
 * less the ones the form owns (`name`, `value`, `defaultValue` and
 * `disabled` are the form's here), plus the form's own.
 */
export interface FormCheckboxesProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FormFieldName<TFieldValues, string[] | null | undefined> =
    FormFieldName<TFieldValues, string[] | null | undefined>,
  TTransformedValues = TFieldValues,
>
  extends
    FormBindingProps<TFieldValues, TName, TTransformedValues>,
    Omit<CheckboxesProps, 'name' | 'value' | 'defaultValue' | 'disabled'> {}

/**
 * The `FormCheckboxes` component is a `Checkboxes` group bound to a field of a form: the form holds an array of the checked boxes' values, and the field's error shows as the group's `message`.
 *
 * Put `Checkbox`es or `CheckboxCard`s in it, each with a `value` and none
 * with a `name`: they take the group's. The array is in the order the boxes
 * were checked, not the order they're shown in, and it's empty with nothing
 * checked. A field the form holds as `undefined` or `null` shows as nothing
 * checked.
 *
 * `Checkboxes` has no `color`, so an error doesn't redraw the boxes. It
 * shows as the message, in Bulma's danger color.
 *
 * Reset it with the form's `reset()`. A `<button type="reset">` changes what
 * the browser shows and not what the form holds, so the two can differ.
 *
 * @function
 * @param {FormCheckboxesProps} props - Props for FormCheckboxes.
 * @param {React.Ref<HTMLDivElement | HTMLFieldSetElement>} ref - Forwarded to the group element, along with the form's own ref.
 * @returns {JSX.Element} The bound group.
 *
 * @example
 * const form = useForm({ schema, defaultValues: { topics: [] } });
 *
 * <Form form={form} onSubmit={values => save(values)}>
 *   <FormCheckboxes name="topics" label="Topics">
 *     <Checkbox value="news">News</Checkbox>
 *     <Checkbox value="offers">Offers</Checkbox>
 *   </FormCheckboxes>
 *   <FormSubmit>Save</FormSubmit>
 * </Form>
 */
export const FormCheckboxes = forwardRef(function FormCheckboxes(
  props: FormCheckboxesProps,
  ref: React.ForwardedRef<HTMLDivElement | HTMLFieldSetElement>
) {
  // The group has no `color`: it would read one as the text color helper.
  const { color: _color, ...field } = useBoundControl(props, ref, []);
  return <Checkboxes {...field} />;
}) as BoundControl<
  string[] | null | undefined,
  CheckboxesProps,
  HTMLDivElement | HTMLFieldSetElement
>;
