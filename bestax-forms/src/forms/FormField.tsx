import type React from 'react';
import type {
  Control,
  FieldPath,
  FieldPathValue,
  FieldValues,
} from 'react-hook-form';
import {
  useFormField,
  type FormFieldCallerProps,
  type UseFormFieldOptions,
  type UseFormFieldReturn,
} from './useFormField';

/**
 * Props for the FormField component: `render`, and React Hook Form's
 * `useController` options.
 *
 * It isn't named `FormFieldProps` because `@allxsmith/bestax-bulma` exports a
 * type of that name, the label and message props its form controls share.
 */
export interface FormFieldComponentProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
  TTransformedValues = TFieldValues,
> {
  /**
   * The field's name in the form's values, dotted for a nested one
   * (`address.city`). It's checked against the form's fields when `control`
   * is passed, or the type arguments are. With neither, any string is taken
   * and `field.value` is `any`.
   */
  name: TName;
  /**
   * The form's `control`, as `useForm` returns it. Inside a `Form` it's
   * optional, and passing it is what types `name` and `field.value`.
   * Outside a `Form` it's required.
   */
  // React Hook Form types a control's context as `any` here too.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  control?: Control<TFieldValues, any, TTransformedValues>;
  /**
   * React Hook Form's validation rules for this field (`required`, `min`,
   * `pattern`, `validate` and the rest), for a form with no `schema`. A
   * form with a `schema` validates with that and skips those checks. It
   * still reads `deps`, the names of the fields to check again when this
   * one changes, for an error that depends on both, and still calls
   * `onChange` and `onBlur`.
   */
  rules?: UseFormFieldOptions<TFieldValues, TName, TTransformedValues>['rules'];
  /**
   * The field's default value, when the form's `defaultValues` gives it
   * none. Prefer `defaultValues` on `useForm`, which `reset` goes back to.
   */
  defaultValue?: FieldPathValue<TFieldValues, TName>;
  /**
   * Drops the field's value from the form when the control unmounts.
   * @defaultValue false
   */
  shouldUnregister?: boolean;
  /**
   * Disables the control, through `field.disabled`. As in React Hook Form,
   * a disabled field's value is `undefined` in the submitted values and its
   * `rules` aren't checked. A field in a disabled `Fieldset` is
   * disabled whatever this says, as in the browser. A `schema` still checks the whole
   * form, with the value a disabled field holds, so let the schema accept
   * a field the form can disable.
   */
  disabled?: boolean;
  /**
   * Renders the control. `field` is ready to spread on a bestax form
   * control: `name`, `value`, `onChange`, `onBlur`, `ref` and `disabled`,
   * plus `color="danger"`, `aria-invalid` and the error's `message` while
   * the field has an error. Spread it after the control's own props, so
   * the error takes the place of a help `message` of yours and the help
   * comes back once the error is gone. `fieldState` and `formState` are
   * React Hook Form's.
   *
   * A control with no `color` prop of its own, `Checkboxes` or `Radios`
   * for example, reads `color` as the text color helper, so the error
   * turns its options' text red. Take `color` out of `field` before the
   * spread to keep the text as it is. The message is red either way.
   */
  render: (
    props: UseFormFieldReturn<TFieldValues, TName, FormFieldCallerProps>
  ) => React.ReactElement;
}

/**
 * The `FormField` component binds one field of a form to a control of your own: its `render` gets props to spread on the control, with the field's error among them.
 *
 * A bestax control takes a field through its `bind` prop instead, as
 * `form.field(name)`. This is for a control of your own or another
 * library's: React Hook Form's `Controller`, with the error added in the
 * props a bestax control takes it by. The control's `onChange` can pass an
 * event or the new value. Inside a `Form` it finds the form itself, and outside
 * one it takes the form's `control`.
 *
 * @function
 * @param {FormFieldComponentProps} props - Props for FormField.
 * @returns {JSX.Element} What `render` returns.
 *
 * @example
 * <FormField
 *   name="email"
 *   render={({ field }) => <MyInput label="Email" {...field} />}
 * />
 */
export const FormField = <
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
  TTransformedValues = TFieldValues,
>({
  render,
  ...options
}: FormFieldComponentProps<
  TFieldValues,
  TName,
  TTransformedValues
>): React.ReactElement => render(useFormField(options));
