import React, { forwardRef, useState } from 'react';
import { File as FileControl, type FileProps } from '@allxsmith/bestax-bulma';
import type { FieldValues } from 'react-hook-form';
import {
  useBoundControl,
  type BoundControl,
  type FormBindingProps,
} from '../internal/bound';
import type { FormFieldName } from './useFormField';

/**
 * Props for the FormFile component: every prop `File` takes, less the ones
 * the form owns (`name`, `value`, `defaultValue` and `disabled` are the
 * form's here), plus the form's own.
 */
export interface FormFileProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FormFieldName<TFieldValues, File[] | null | undefined> =
    FormFieldName<TFieldValues, File[] | null | undefined>,
  TTransformedValues = TFieldValues,
>
  extends
    FormBindingProps<TFieldValues, TName, TTransformedValues>,
    Omit<FileProps, 'bind' | 'name' | 'value' | 'defaultValue' | 'disabled'> {}

/** The same files in the same order. */
const sameFiles = (a: readonly File[], b: readonly File[]) =>
  a.length === b.length && a.every((file, index) => file === b[index]);

/**
 * The `FormFile` component is a `File` bound to a field of a form: the form holds the picked files as an array, and the field's error shows as its own `color` and `message`.
 *
 * The field is a `File[]` with `multiple` or without, and `[]` when nothing
 * is picked, so the schema is `z.array(z.file())` either way. A browser lets
 * no one hand a file input its files, so this shows what the user picked and
 * nothing else: when the form's value becomes anything other than that, from
 * a `reset` or a `setValue`, the input is emptied. The form still holds the
 * value it was given. To show files the form starts with, bind a `Dropzone`.
 *
 * @function
 * @param {FormFileProps} props - Props for FormFile.
 * @param {React.Ref<HTMLInputElement>} ref - Forwarded to the `<input>`, along with the form's own ref.
 * @returns {JSX.Element} The bound file input.
 *
 * @example
 * const form = useForm({ schema, defaultValues: { cv: [] } });
 *
 * <Form form={form} onSubmit={values => upload(values.cv[0])}>
 *   <FormFile name="cv" label="CV" accept=".pdf" hasName />
 *   <FormSubmit>Send</FormSubmit>
 * </Form>
 */
export const FormFile = forwardRef(function FormFile(
  { onChange, ...props }: FormFileProps,
  ref: React.ForwardedRef<HTMLInputElement>
) {
  // `value` is never passed on: a file input throws on one.
  const { value, onChange: report, ...field } = useBoundControl(props, ref, []);

  // What the input holds, and a key that gives it a new, empty input once the
  // form's value is something else.
  const [picked, setPicked] = useState<{ files: File[]; key: number }>({
    files: [],
    key: 0,
  });
  if (picked.files.length > 0 && !sameFiles(picked.files, value)) {
    setPicked({ files: [], key: picked.key + 1 });
  }

  return (
    <FileControl
      key={picked.key}
      {...field}
      onChange={event => {
        onChange?.(event);
        const files = Array.from(event.target.files ?? []);
        setPicked({ ...picked, files });
        report(files);
      }}
    />
  );
}) as BoundControl<File[] | null | undefined, FileProps, HTMLInputElement>;
