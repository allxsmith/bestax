import React, { forwardRef } from 'react';
import {
  Numberinput,
  type NumberinputEmptyProps,
} from '@allxsmith/bestax-bulma';
import type { FieldValues } from 'react-hook-form';
import {
  useBoundControl,
  type BoundControl,
  type FormBindingProps,
} from '../internal/bound';
import type { FormFieldName } from './useFormField';

/**
 * Props for the FormNumberinput component: every prop `Numberinput` takes,
 * less the ones the form owns (`name`, `value`, `defaultValue` and
 * `disabled` are the form's here) and `allowEmpty`, which is always on, plus
 * the form's own.
 */
export interface FormNumberinputProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FormFieldName<TFieldValues, number | null | undefined> =
    FormFieldName<TFieldValues, number | null | undefined>,
  TTransformedValues = TFieldValues,
>
  extends
    FormBindingProps<TFieldValues, TName, TTransformedValues>,
    Omit<
      NumberinputEmptyProps,
      'bind' | 'name' | 'value' | 'defaultValue' | 'disabled' | 'allowEmpty'
    > {}

/**
 * The `FormNumberinput` component is a `Numberinput` bound to a field of a form: the form holds a number, whether typed or stepped to, and the field's error shows as its own `color` and `message`.
 *
 * The form holds a number, so the schema is `z.number()` with nothing to
 * coerce. A field the form holds as `undefined` or `null` shows as an empty
 * input, and an input the user clears stays empty, with `null` in the form.
 * So a required number that's cleared fails its schema, and a number that may
 * be left out is `z.number().nullable()`: `.optional()` alone turns down the
 * `null`. While there's an error the input itself turns red along with the
 * buttons, in place of an `inputColor` of yours.
 * Inside a `Field` of yours, plusminus controls render no `message`, as on
 * `Numberinput`, so the error's text shows only if you render it there.
 *
 * @function
 * @param {FormNumberinputProps} props - Props for FormNumberinput.
 * @param {React.Ref<HTMLInputElement>} ref - Forwarded to the `<input>`, along with the form's own ref.
 * @returns {JSX.Element} The bound number input.
 *
 * @example
 * const form = useForm({ schema, defaultValues: { seats: 1 } });
 *
 * <Form form={form} onSubmit={values => book(values)}>
 *   <FormNumberinput name="seats" label="Seats" min={1} />
 *   <FormSubmit>Book</FormSubmit>
 * </Form>
 */
export const FormNumberinput = forwardRef(function FormNumberinput(
  props: FormNumberinputProps,
  ref: React.ForwardedRef<HTMLInputElement>
) {
  // `null`, which is always an empty field, rather than `undefined`, which
  // from the start leaves the value to Numberinput.
  const field = useBoundControl(props, ref, null);
  return (
    <Numberinput
      {...field}
      allowEmpty
      // `color` is the buttons' color here, and a stepper's don't take it.
      inputColor={field['aria-invalid'] === true ? 'danger' : field.inputColor}
    />
  );
}) as BoundControl<
  number | null | undefined,
  NumberinputEmptyProps,
  HTMLInputElement,
  'bind' | 'name' | 'value' | 'defaultValue' | 'disabled' | 'allowEmpty'
>;
