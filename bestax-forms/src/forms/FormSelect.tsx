import React, { forwardRef } from 'react';
import { Select, type SelectProps } from '@allxsmith/bestax-bulma';
import type { FieldValues } from 'react-hook-form';
import {
  useBoundControl,
  type BoundControl,
  type FormBindingProps,
} from '../internal/bound';
import type { FormFieldName } from './useFormField';

/**
 * Props for a FormSelect that picks one option: every prop `Select` takes,
 * less the ones the form owns (`name`, `value`, `defaultValue` and
 * `disabled` are the form's here), plus the form's own.
 */
export interface FormSelectSingleProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FormFieldName<TFieldValues, string | null | undefined> =
    FormFieldName<TFieldValues, string | null | undefined>,
  TTransformedValues = TFieldValues,
>
  extends
    FormBindingProps<TFieldValues, TName, TTransformedValues>,
    Omit<
      SelectProps,
      'name' | 'value' | 'defaultValue' | 'disabled' | 'multiple'
    > {
  /**
   * Allows multiple selections. The field then holds an array of the
   * selected options' values, so `name` is held to the array fields. Write
   * it as a literal, since it decides the field's type.
   */
  multiple?: false | undefined;
}

/**
 * Props for a FormSelect that picks any number of options: the same props,
 * over a field that holds an array.
 */
export interface FormSelectMultipleProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FormFieldName<TFieldValues, string[] | null | undefined> =
    FormFieldName<TFieldValues, string[] | null | undefined>,
  TTransformedValues = TFieldValues,
>
  extends
    FormBindingProps<TFieldValues, TName, TTransformedValues>,
    Omit<
      SelectProps,
      'name' | 'value' | 'defaultValue' | 'disabled' | 'multiple'
    > {
  /** Allows multiple selections. The field holds an array of the selected options' values. */
  multiple: true;
}

/** Props for the FormSelect component, with one value or, with `multiple`, several. */
export type FormSelectProps<TFieldValues extends FieldValues = FieldValues> =
  FormSelectSingleProps<TFieldValues> | FormSelectMultipleProps<TFieldValues>;

/**
 * The `FormSelect` component is a `Select` bound to a field of a form: the form holds the picked option's value, or an array of them with `multiple`, and the field's error shows as the select's own `color` and `message`.
 *
 * An option's value is a string, so the field is one too: for a number, have
 * the schema turn it into one (`z.coerce.number<string>()`). Coercing turns
 * `""` into `0`, so a number field that can be empty needs its string checked
 * first: `z.string().min(1, 'Pick one').pipe(z.coerce.number<string>())`.
 * A field the form holds
 * as `undefined` or `null` shows as `""`, or as nothing selected with
 * `multiple`. Give a single select an empty option
 * (`<option value="">Pick one</option>`) when the field can start empty:
 * without one, a browser shows the first option while the form still holds
 * nothing.
 * An enum field takes no `""` as its default, so leave it out of
 * `defaultValues` to start there.
 *
 * Your own `onChange` gets the event, as on `Select`, before the form does.
 *
 * Reset it with the form's `reset()`. A `<button type="reset">` changes what
 * the browser shows and not what the form holds, so the two can differ.
 *
 * @function
 * @param {FormSelectProps} props - Props for FormSelect.
 * @param {React.Ref<HTMLSelectElement>} ref - Forwarded to the `<select>`, along with the form's own ref.
 * @returns {JSX.Element} The bound select.
 *
 * @example
 * const form = useForm({ schema, defaultValues: { plan: '' } });
 *
 * <Form form={form} onSubmit={values => save(values)}>
 *   <FormSelect name="plan" label="Plan">
 *     <option value="">Pick a plan</option>
 *     <option value="free">Free</option>
 *     <option value="team">Team</option>
 *   </FormSelect>
 *   <FormSubmit>Save</FormSubmit>
 * </Form>
 */
export const FormSelect = forwardRef(function FormSelect(
  { onChange, ...props }: FormSelectProps,
  ref: React.ForwardedRef<HTMLSelectElement>
) {
  const { multiple } = props;
  const field = useBoundControl(props, ref, multiple ? [] : '');
  return (
    <Select
      {...field}
      onChange={event => {
        onChange?.(event);
        // React Hook Form reads `target.value`, which is only the first
        // selected option of several.
        field.onChange(
          multiple
            ? Array.from(event.target.selectedOptions, option => option.value)
            : event
        );
      }}
    />
  );
}) as BoundControl<
  string[] | null | undefined,
  Omit<SelectProps, 'multiple'> & { multiple: true },
  HTMLSelectElement
> &
  BoundControl<
    string | null | undefined,
    Omit<SelectProps, 'multiple'> & { multiple?: false | undefined },
    HTMLSelectElement
  >;
