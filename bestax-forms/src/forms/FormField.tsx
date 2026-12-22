import type React from 'react';
import type { FieldPath, FieldValues } from 'react-hook-form';
import {
  useFormField,
  type FormFieldCallerProps,
  type UseFormFieldOptions,
  type UseFormFieldReturn,
} from './useFormField';

/**
 * Props for the FormField component: `render`, and React Hook Form's
 * `useController` options.
 */
export type FormFieldProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
  TTransformedValues = TFieldValues,
> = UseFormFieldOptions<TFieldValues, TName, TTransformedValues> & {
  /**
   * Renders the control. `field` is ready to spread on a bestax form
   * control: `name`, `value`, `onChange`, `onBlur`, `ref` and `disabled`,
   * plus `color="danger"`, `aria-invalid` and the error's `message` while
   * the field has an error. Spread it after the control's own props, so
   * the error takes the place of a help `message` of yours and the help
   * comes back once the error is gone. `fieldState` and `formState` are
   * React Hook Form's.
   */
  render: (
    props: UseFormFieldReturn<TFieldValues, TName, FormFieldCallerProps>
  ) => React.ReactElement;
};

/**
 * The `FormField` component binds one field of a form to any form control: its `render` gets props to spread on the control, with the field's error among them.
 *
 * It's React Hook Form's `Controller` for bestax controls. The control's
 * `onChange` can pass an event, as `Input` does, or the new value, as
 * `Numberinput` does. Inside a `Form` it finds the form itself, and outside
 * one it takes the form's `control`.
 *
 * @function
 * @param {FormFieldProps} props - Props for FormField.
 * @returns {JSX.Element} What `render` returns.
 *
 * @example
 * <FormField
 *   name="email"
 *   render={({ field }) => <Input label="Email" type="email" {...field} />}
 * />
 */
export const FormField = <
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
  TTransformedValues = TFieldValues,
>({
  render,
  ...options
}: FormFieldProps<
  TFieldValues,
  TName,
  TTransformedValues
>): React.ReactElement => render(useFormField(options));
