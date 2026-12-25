import React, { forwardRef } from 'react';
import {
  Taginput,
  type TaginputItem,
  type TaginputProps,
} from '@allxsmith/bestax-bulma';
import type { FieldValues } from 'react-hook-form';
import {
  useBoundControl,
  type BoundControl,
  type FormBindingProps,
} from '../internal/bound';
import type { FormFieldName } from './useFormField';

/**
 * Props for the FormTaginput component: every prop `Taginput` takes, less the ones
 * the form owns (`name`, `value`, `defaultValue` and `disabled` are the
 * form's here), plus the form's own.
 */
export interface FormTaginputProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FormFieldName<
    TFieldValues,
    (string | TaginputItem)[] | null | undefined
  > = FormFieldName<TFieldValues, (string | TaginputItem)[] | null | undefined>,
  TTransformedValues = TFieldValues,
>
  extends
    FormBindingProps<TFieldValues, TName, TTransformedValues>,
    Omit<
      TaginputProps,
      'bind' | 'name' | 'value' | 'defaultValue' | 'disabled'
    > {}

/**
 * The `FormTaginput` component is a `Taginput` bound to a field of a form: the form holds the tags as an array, and the field's error, or the error of one of its tags, shows as its own `color` and `message`.
 *
 * A typed tag is a string, so the schema is usually `z.array(z.string())`.
 * With a `createTag` that returns objects, the form holds those. Empty is
 * `[]`, and a field the form holds as `undefined` or `null` shows no tags.
 * The error of one tag (`tags.1`) shows on the control as a whole, and the
 * first one found is the one shown.
 *
 * @function
 * @param {FormTaginputProps} props - Props for FormTaginput.
 * @param {React.Ref<HTMLInputElement>} ref - Forwarded to the text `<input>`, along with the form's own ref.
 * @returns {JSX.Element} The bound tag input.
 *
 * @example
 * const form = useForm({ schema, defaultValues: { tags: [] } });
 *
 * <Form form={form} onSubmit={values => save(values)}>
 *   <FormTaginput name="tags" label="Tags" />
 *   <FormSubmit>Save</FormSubmit>
 * </Form>
 */
export const FormTaginput = forwardRef(function FormTaginput(
  props: FormTaginputProps,
  ref: React.ForwardedRef<HTMLInputElement>
) {
  return <Taginput {...useBoundControl(props, ref, [])} />;
}) as BoundControl<
  (string | TaginputItem)[] | null | undefined,
  TaginputProps,
  HTMLInputElement
>;
