import React, { forwardRef } from 'react';
import { TextArea, type TextAreaProps } from '@allxsmith/bestax-bulma';
import type { FieldValues } from 'react-hook-form';
import {
  useBoundControl,
  type BoundControl,
  type FormBindingProps,
} from '../internal/bound';
import type { FormFieldName } from './useFormField';

/**
 * Props for the FormTextArea component: every prop `TextArea` takes, less the
 * ones the form owns (`name`, `value`, `defaultValue` and `disabled` are
 * the form's here), plus the form's own.
 */
export interface FormTextAreaProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FormFieldName<TFieldValues, string | null | undefined> =
    FormFieldName<TFieldValues, string | null | undefined>,
  TTransformedValues = TFieldValues,
>
  extends
    FormBindingProps<TFieldValues, TName, TTransformedValues>,
    Omit<
      TextAreaProps,
      'bind' | 'name' | 'value' | 'defaultValue' | 'disabled'
    > {}

/**
 * The `FormTextArea` component is a `TextArea` bound to a field of a form: it shows the field's text, reports each change and blur to the form, and shows the field's error as its own `color` and `message`.
 *
 * The form holds the text as a string, as typed: trimming it, or reading
 * an empty string as "no value", is the schema's job. A field the form
 * holds as `undefined` or `null` shows as an empty text area.
 *
 * @function
 * @param {FormTextAreaProps} props - Props for FormTextArea.
 * @param {React.Ref<HTMLTextAreaElement>} ref - Forwarded to the `<textarea>`, along with the form's own ref.
 * @returns {JSX.Element} The bound control.
 *
 * @example
 * const form = useForm({ schema, defaultValues: { bio: '' } });
 *
 * <Form form={form} onSubmit={values => save(values)}>
 *   <FormTextArea name="bio" label="Bio" rows={4} />
 *   <FormSubmit>Save</FormSubmit>
 * </Form>
 */
export const FormTextArea = forwardRef(function FormTextArea(
  props: FormTextAreaProps,
  ref: React.ForwardedRef<HTMLTextAreaElement>
) {
  return <TextArea {...useBoundControl(props, ref, '')} />;
}) as BoundControl<
  string | null | undefined,
  TextAreaProps,
  HTMLTextAreaElement
>;
