import React, { forwardRef } from 'react';
import { Dropzone, type DropzoneProps } from '@allxsmith/bestax-bulma';
import type { FieldValues } from 'react-hook-form';
import type { BoundControl, FormBindingProps } from '../internal/bound';
import { useBoundResettingControl } from '../internal/boundResetting';
import type { FormFieldName } from './useFormField';

/**
 * Props for the FormDropzone component: every prop `Dropzone` takes, less
 * the ones the form owns (`name`, `files` and `disabled` are the form's
 * here), plus the form's own.
 */
export interface FormDropzoneProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FormFieldName<TFieldValues, File[] | null | undefined> =
    FormFieldName<TFieldValues, File[] | null | undefined>,
  TTransformedValues = TFieldValues,
>
  extends
    FormBindingProps<TFieldValues, TName, TTransformedValues>,
    Omit<DropzoneProps, 'bind' | 'name' | 'files' | 'disabled'> {}

/**
 * The `FormDropzone` component is a `Dropzone` bound to a field of a form: the form holds the chosen files as an array, whether picked, dropped or pasted, and the field's error shows as its own `color` and `message`.
 *
 * The field is a `File[]` with `multiple` or without, and `[]` when nothing
 * is chosen, so the schema is `z.array(z.file())` either way. The list shows
 * what the form holds, so a `reset` or a `setValue` changes it, and a field
 * the form holds as `undefined` or `null` shows no files. It's bound through
 * `onFilesChange`, so one of yours runs before the form's. `onChange` stays
 * the input's own `change` event, and the form doesn't listen to it. A file
 * that `accept`, `maxSize` or `maxFiles` refuses never reaches the form:
 * `Dropzone` says why under the zone.
 *
 * @function
 * @param {FormDropzoneProps} props - Props for FormDropzone.
 * @param {React.Ref<HTMLInputElement>} ref - Forwarded to the `<input>`, along with the form's own ref.
 * @returns {JSX.Element} The bound dropzone.
 *
 * @example
 * const form = useForm({ schema, defaultValues: { photos: [] } });
 *
 * <Form form={form} onSubmit={values => upload(values.photos)}>
 *   <FormDropzone name="photos" label="Photos" accept="image/*" multiple />
 *   <FormSubmit>Upload</FormSubmit>
 * </Form>
 */
export const FormDropzone = forwardRef(function FormDropzone(
  { onFilesChange, onChange, ...props }: FormDropzoneProps,
  ref: React.ForwardedRef<HTMLInputElement>
) {
  // `useBoundResettingControl` binds the handler named `onChange`, so the caller's
  // `onFilesChange` goes in under that name and comes back merged.
  const {
    value,
    onChange: report,
    ...field
  } = useBoundResettingControl({ ...props, onChange: onFilesChange }, ref, []);
  return (
    <Dropzone
      {...field}
      files={value}
      onFilesChange={report}
      onChange={onChange}
    />
  );
}) as BoundControl<
  File[] | null | undefined,
  DropzoneProps,
  HTMLInputElement,
  'bind' | 'name' | 'files' | 'disabled'
>;
