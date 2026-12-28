import React, { forwardRef } from 'react';
import { TimeGrid, type TimeGridProps } from '@allxsmith/bestax-bulma';
import type { FieldValues } from 'react-hook-form';
import {
  useBoundControl,
  type BoundControl,
  type FormBindingProps,
} from '../internal/bound';
import type { FormFieldName } from './useFormField';

/**
 * Props for the FormTimeGrid component: every prop `TimeGrid` takes, less the ones
 * the form owns (`name`, `value`, `defaultValue` and `disabled` are the
 * form's here), plus the form's own.
 */
export interface FormTimeGridProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FormFieldName<TFieldValues, Date | null | undefined> =
    FormFieldName<TFieldValues, Date | null | undefined>,
  TTransformedValues = TFieldValues,
>
  extends
    FormBindingProps<TFieldValues, TName, TTransformedValues>,
    Omit<
      TimeGridProps,
      'bind' | 'name' | 'value' | 'defaultValue' | 'disabled'
    > {}

/**
 * The `FormTimeGrid` component is a `TimeGrid` bound to a field of a form: the form holds a `Date` whose time of day is the slot picked, or `null` while nothing is, and the field's error shows as its own `color` and `message`.
 *
 * The date part isn't the user's answer. It's the one the value had, or
 * today's in a field that started empty. So a schema should read the time of
 * day alone, or combine it with a date from another field. A field the form
 * holds as `undefined` or `null` shows no slot picked, and a required time is
 * `z.date('Pick a time')`. With `allowDeselect` a user can clear the pick,
 * which gives `null`, so an optional one is `z.date().nullable()`.
 *
 * The form keeps a time the grid has no slot for, or whose slot is now
 * disabled, and submits it. If the slots change while a time is held, check
 * the time in the schema or set the field to `null`.
 *
 * The `color` is the checked slot's fill, so with nothing picked an error
 * shows in the message alone.
 *
 * @function
 * @param {FormTimeGridProps} props - Props for FormTimeGrid.
 * @param {React.Ref<HTMLDivElement>} ref - Forwarded to the grid's `<div>`, along with the form's own ref.
 * @returns {JSX.Element} The bound TimeGrid control.
 *
 * @example
 * const form = useForm({ schema, defaultValues: { at: null } });
 *
 * <Form form={form} onSubmit={values => book(values)}>
 *   <FormTimeGrid name="at" label="Time" min="09:00" max="12:00" />
 *   <FormSubmit>Book</FormSubmit>
 * </Form>
 */
export const FormTimeGrid = forwardRef(function FormTimeGrid(
  props: FormTimeGridProps,
  ref: React.ForwardedRef<HTMLDivElement>
) {
  return <TimeGrid {...useBoundControl(props, ref, null)} />;
}) as BoundControl<Date | null | undefined, TimeGridProps, HTMLDivElement>;
