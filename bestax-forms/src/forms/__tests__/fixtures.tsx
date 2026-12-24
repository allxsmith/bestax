/**
 * Two bound controls written the way the package's own will be, one for a
 * control whose `onChange` passes an event (`Input`) and one for a control
 * whose `onChange` passes the value (`Numberinput`). They're test fixtures,
 * not exports: they prove `useFormField` and `FormFieldName` carry a bound
 * control, in `types.test.tsx` and `useFormField.test.tsx`.
 */
import React, { forwardRef } from 'react';
import {
  Input,
  Numberinput,
  type InputProps,
  type NumberinputProps,
} from '@allxsmith/bestax-bulma';
import type { FieldValues } from 'react-hook-form';
import {
  useFormField,
  type FormFieldName,
  type UseFormFieldOptions,
} from '../useFormField';

/** The props a bound control adds to its control's own. */
type Bound<
  TProps,
  TValue,
  TFieldValues extends FieldValues,
  TName extends FormFieldName<TFieldValues, TValue>,
  TTransformedValues,
> = Omit<TProps, 'name' | 'value' | 'defaultValue' | 'disabled'> &
  UseFormFieldOptions<TFieldValues, TName, TTransformedValues>;

export type FormInputProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FormFieldName<TFieldValues, string> = FormFieldName<
    TFieldValues,
    string
  >,
  TTransformedValues = TFieldValues,
> = Bound<InputProps, string, TFieldValues, TName, TTransformedValues>;

const FormInputInner = <
  TFieldValues extends FieldValues,
  TName extends FormFieldName<TFieldValues, string>,
  TTransformedValues,
>(
  {
    name,
    control,
    rules,
    defaultValue,
    shouldUnregister,
    disabled,
    ...props
  }: FormInputProps<TFieldValues, TName, TTransformedValues>,
  ref: React.ForwardedRef<HTMLInputElement>
) => {
  const { field } = useFormField(
    { name, control, rules, defaultValue, shouldUnregister, disabled },
    { ...props, ref }
  );
  return <Input {...field} />;
};

export const FormInput = forwardRef(FormInputInner) as <
  TFieldValues extends FieldValues = FieldValues,
  TName extends FormFieldName<TFieldValues, string> = FormFieldName<
    TFieldValues,
    string
  >,
  TTransformedValues = TFieldValues,
>(
  props: FormInputProps<TFieldValues, TName, TTransformedValues> &
    React.RefAttributes<HTMLInputElement>
) => React.ReactElement;

export type FormNumberinputProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FormFieldName<TFieldValues, number | undefined> = FormFieldName<
    TFieldValues,
    number | undefined
  >,
  TTransformedValues = TFieldValues,
> = Bound<
  NumberinputProps,
  number | undefined,
  TFieldValues,
  TName,
  TTransformedValues
>;

const FormNumberinputInner = <
  TFieldValues extends FieldValues,
  TName extends FormFieldName<TFieldValues, number | undefined>,
  TTransformedValues,
>(
  {
    name,
    control,
    rules,
    defaultValue,
    shouldUnregister,
    disabled,
    ...props
  }: FormNumberinputProps<TFieldValues, TName, TTransformedValues>,
  ref: React.ForwardedRef<HTMLInputElement>
) => {
  const { field } = useFormField(
    { name, control, rules, defaultValue, shouldUnregister, disabled },
    { ...props, ref }
  );
  return <Numberinput {...field} />;
};

export const FormNumberinput = forwardRef(FormNumberinputInner) as <
  TFieldValues extends FieldValues = FieldValues,
  TName extends FormFieldName<TFieldValues, number | undefined> = FormFieldName<
    TFieldValues,
    number | undefined
  >,
  TTransformedValues = TFieldValues,
>(
  props: FormNumberinputProps<TFieldValues, TName, TTransformedValues> &
    React.RefAttributes<HTMLInputElement>
) => React.ReactElement;
