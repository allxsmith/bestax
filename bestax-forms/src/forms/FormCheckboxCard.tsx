import React, { forwardRef, useId } from 'react';
import { CheckboxCard, type CheckboxCardProps } from '@allxsmith/bestax-bulma';
import type { FieldValues } from 'react-hook-form';
import type { BoundControl, FormBindingProps } from '../internal/bound';
import {
  useBoundCheckbox,
  type FormMessageProps,
} from '../internal/boundCheckbox';
import type { FormFieldName } from './useFormField';

/**
 * Props for the FormCheckboxCard component: every prop `CheckboxCard`
 * takes, less the ones the form owns (`name`, `checked`, `defaultChecked`,
 * `defaultValue` and `disabled` are the form's here), plus the form's own
 * and the `message` that `CheckboxCard` has no prop for.
 */
export interface FormCheckboxCardProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FormFieldName<TFieldValues, boolean | null | undefined> =
    FormFieldName<TFieldValues, boolean | null | undefined>,
  TTransformedValues = TFieldValues,
>
  extends
    FormBindingProps<TFieldValues, TName, TTransformedValues>,
    FormMessageProps,
    Omit<
      CheckboxCardProps,
      'name' | 'checked' | 'defaultChecked' | 'defaultValue' | 'disabled'
    > {}

/**
 * The `FormCheckboxCard` component is a `CheckboxCard` bound to a field of a form: the form holds `true` while the card is checked and `false` while it isn't, and the field's error shows under the card and is announced with it.
 *
 * The field holds a boolean, and `undefined` or `null` shows as unchecked.
 * For several cards that fill one array, put `CheckboxCard`s in
 * `FormCheckboxes`. The help text and the error are read after the card's
 * `description`, not in place of it.
 *
 * It renders what `CheckboxCard` does, with the help text or the error after
 * it and no `Field` around the two, so put it in a `Field` where you'd put
 * the control in one. `value` is still `CheckboxCard`'s own: what a native
 * post sends for a checked card, which the form never reads.
 *
 * Reset it with the form's `reset()`. A `<button type="reset">` changes what
 * the browser shows and not what the form holds, so the two can differ.
 *
 * @function
 * @param {FormCheckboxCardProps} props - Props for FormCheckboxCard.
 * @param {React.Ref<HTMLInputElement>} ref - Forwarded to the `<input>`, along with the form's own ref.
 * @returns {JSX.Element} The bound card, and its help text or error after it.
 *
 * @example
 * const form = useForm({ schema, defaultValues: { backups: false } });
 *
 * <Form form={form} onSubmit={values => order(values)}>
 *   <Field>
 *     <FormCheckboxCard
 *       name="backups"
 *       title="Daily backups"
 *       description="Kept for 30 days."
 *     />
 *   </Field>
 *   <FormSubmit>Order</FormSubmit>
 * </Form>
 */
export const FormCheckboxCard = forwardRef(function FormCheckboxCard(
  props: FormCheckboxCardProps,
  ref: React.ForwardedRef<HTMLInputElement>
) {
  // A CheckboxCard describes its input with `description` only when it's
  // given no `aria-describedby`, and the message is one. So the text gets an
  // id here, listed ahead of the message's, under the card's own condition:
  // with no name but its text, the description is in the name already.
  const id = useId();
  const { title, description } = props;
  const isNamed = title || props['aria-label'] || props['aria-labelledby'];
  const { field, messageEl } = useBoundCheckbox(
    {
      ...props,
      description: description ? <span id={id}>{description}</span> : null,
      'aria-describedby':
        props['aria-describedby'] || (description && isNamed ? id : undefined),
    },
    ref
  );
  return (
    <>
      <CheckboxCard {...field} />
      {messageEl}
    </>
  );
}) as BoundControl<
  boolean | null | undefined,
  CheckboxCardProps & FormMessageProps,
  HTMLInputElement,
  'name' | 'checked' | 'defaultChecked' | 'defaultValue' | 'disabled'
>;
