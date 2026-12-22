import React, { forwardRef } from 'react';
import { Autocomplete, type AutocompleteProps } from '@allxsmith/bestax-bulma';
import type { FieldValues } from 'react-hook-form';
import {
  useBoundControl,
  type BoundControl,
  type FormBindingProps,
} from '../internal/bound';
import type { FormFieldName } from './useFormField';

/**
 * Props for the FormAutocomplete component: every prop `Autocomplete`
 * takes, less the ones the form owns (`name`, `value`, `defaultValue` and
 * `disabled` are the form's here), plus the form's own.
 *
 * `defaultValue` is the form's default for the field, as on every bound
 * control. `Autocomplete` itself reads no `defaultValue`, and here it has
 * no need to: the form holds the text.
 */
export interface FormAutocompleteProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FormFieldName<TFieldValues, string | null | undefined> =
    FormFieldName<TFieldValues, string | null | undefined>,
  TTransformedValues = TFieldValues,
>
  extends
    FormBindingProps<TFieldValues, TName, TTransformedValues>,
    Omit<AutocompleteProps, 'name' | 'value' | 'defaultValue' | 'disabled'> {}

/**
 * The `FormAutocomplete` component is an `Autocomplete` bound to a field of a form: the form holds the text in the field, whether typed or picked from the suggestions, and the field's error shows as its own `color` and `message`.
 *
 * The field's value is the text in the input, a string: typing sets it, a
 * pick sets it to the picked suggestion's text, and the clear button sets
 * it to `""`. It's bound through `onInput`, which reports all three, so an
 * `onInput` of yours runs before the form's. `onChange` stays what it is
 * on `Autocomplete`, the DOM `change` event bubbling to the wrapper, and
 * the form doesn't listen to it. Anything can be typed, so a field that
 * has to be one of the suggestions needs the schema to say so
 * (`z.enum(options)`). `onSelect` still reports the picked item, for a
 * form that keeps an id beside the text.
 *
 * `onBlur` goes where `Autocomplete` puts it, on the wrapper, so the field
 * is marked touched when focus moves from the input to the clear button
 * too, not only when it leaves the control (#2918).
 *
 * @function
 * @param {FormAutocompleteProps} props - Props for FormAutocomplete.
 * @param {React.Ref<HTMLInputElement>} ref - Forwarded to the `<input>`, along with the form's own ref.
 * @returns {JSX.Element} The bound control.
 *
 * @example
 * const form = useForm({ schema, defaultValues: { city: '' } });
 *
 * <Form form={form} onSubmit={values => save(values)}>
 *   <FormAutocomplete name="city" label="City" data={cities} openOnFocus />
 *   <FormSubmit>Save</FormSubmit>
 * </Form>
 */
export const FormAutocomplete = forwardRef(function FormAutocomplete(
  { onInput, onChange, ...props }: FormAutocompleteProps,
  ref: React.ForwardedRef<HTMLInputElement>
) {
  // `useBoundControl` binds the handler named `onChange`, so the caller's
  // `onInput` goes in under that name and comes back merged with the form's.
  const field = useBoundControl({ ...props, onChange: onInput }, ref, '');
  return (
    <Autocomplete {...field} onChange={onChange} onInput={field.onChange} />
  );
}) as BoundControl<
  string | null | undefined,
  AutocompleteProps,
  HTMLInputElement
>;
