import type React from 'react';
import { useFieldsetDisabled } from '@allxsmith/bestax-bulma';
import type {
  Control,
  FieldPath,
  FieldPathValue,
  FieldValues,
} from 'react-hook-form';
import {
  useFormField,
  type FormFieldCallerProps,
  type FormFieldControlProps,
  type FormFieldName,
  type UseFormFieldOptions,
} from '../forms/useFormField';

/**
 * The props a bound control takes for the form, in place of its control's
 * own `name`, `value`, `defaultValue` and `disabled`. They're React Hook
 * Form's `useController` options, under its names.
 */
export interface FormBindingProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
  TTransformedValues = TFieldValues,
> {
  /**
   * The field's name in the form's values, dotted for a nested one
   * (`address.city`). When `control` is passed, or the type arguments are,
   * it's held to the fields whose value fits this control, so a typo or a
   * field of another type fails the build. With neither, any string is
   * taken.
   */
  name: TName;
  /**
   * The form's `control`, as `useForm` returns it. Inside a `Form` it's
   * optional, and passing it is what types `name`. Outside a `Form` it's
   * required.
   */
  // React Hook Form types a control's context as `any` here too.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  control?: Control<TFieldValues, any, TTransformedValues>;
  /**
   * React Hook Form's validation rules for this field (`required`,
   * `minLength`, `pattern`, `validate` and the rest), for a form with no
   * `schema`. A form with a `schema` validates with that and doesn't read
   * them.
   */
  rules?: UseFormFieldOptions<TFieldValues, TName, TTransformedValues>['rules'];
  /**
   * The field's default value, when the form's `defaultValues` gives it
   * none. It's React Hook Form's, not the control's uncontrolled
   * `defaultValue`: the form holds the value either way. Prefer
   * `defaultValues` on `useForm`, which `reset` goes back to.
   */
  defaultValue?: FieldPathValue<TFieldValues, TName>;
  /**
   * Drops the field's value from the form when the control unmounts.
   * @defaultValue false
   */
  shouldUnregister?: boolean;
  /**
   * Disables the control. As in React Hook Form, a disabled field is left
   * out of the submitted values and its `rules` are skipped. A `schema`
   * still checks the whole form, so it has to accept the value a disabled
   * field holds. A disabled `Fieldset` around the control does the same,
   * unless this is `false`.
   */
  disabled?: boolean;
}

/**
 * The type of a bound control: a component generic over the form's values,
 * so its `name` is checked against them.
 *
 * - `TValue` is what the field may hold, which `name` is held to.
 * - `TProps` is the control's own props.
 * - `TElement` is what its ref gets.
 * - `TOwned` names the control's props the form owns, which the bound
 *   control doesn't take. Give the same names the props interface omits.
 */
export type BoundControl<
  TValue,
  TProps,
  TElement,
  TOwned extends PropertyKey = 'name' | 'value' | 'defaultValue' | 'disabled',
> = <
  TFieldValues extends FieldValues = FieldValues,
  TName extends FormFieldName<TFieldValues, TValue> = FormFieldName<
    TFieldValues,
    TValue
  >,
  TTransformedValues = TFieldValues,
>(
  props: Omit<TProps, TOwned> &
    FormBindingProps<TFieldValues, TName, TTransformedValues> &
    React.RefAttributes<TElement>
) => React.ReactElement;

/** What `useBoundControl` returns: the control's props with the field's over them. */
export type BoundField<TProps> = Omit<
  TProps,
  keyof FormBindingProps | keyof FormFieldControlProps
> &
  FormFieldControlProps;

/**
 * The hook every bound control is written with. It takes the bound
 * control's props and ref, binds the field they name with `useFormField`,
 * and returns the props to spread on the control: the caller's own, then
 * the field's `name`, `value`, `onChange`, `onBlur`, `ref` and `disabled`,
 * then the error while there is one.
 *
 * A form can hold `undefined` or `null` for a field, and not every control
 * takes those: `null` throws in some, and `undefined` leaves the old text
 * in a native input. `empty` is the control's own empty value, which the
 * returned `value` is whenever the form's is `undefined` or `null`.
 *
 * A disabled `Fieldset` around the control disables the field in the form
 * as well, as the control's own `disabled` does.
 */
export function useBoundControl<
  TProps extends FormBindingProps & FormFieldCallerProps,
  TEmpty,
>(
  props: TProps,
  ref: FormFieldCallerProps['ref'],
  empty: TEmpty
): BoundField<TProps> {
  const {
    name,
    control,
    rules,
    defaultValue,
    shouldUnregister,
    disabled,
    ...rest
  } = props;
  // The control disables itself inside a disabled `Fieldset`, so the form
  // has to hear of it too, or it validates a field nobody can edit.
  const inFieldset = useFieldsetDisabled(undefined);
  const { field } = useFormField(
    {
      name,
      control,
      rules,
      defaultValue,
      shouldUnregister,
      disabled: disabled ?? (inFieldset || undefined),
    },
    { ...rest, ref }
  );
  // The body can't see through `TProps`, as in `useFormField`.
  return { ...field, value: field.value ?? empty } as BoundField<TProps>;
}
