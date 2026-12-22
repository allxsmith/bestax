import React, { forwardRef } from 'react';
import { Button, type ButtonOwnProps } from '@allxsmith/bestax-bulma';
import {
  useFormContext,
  useFormState,
  type Control,
  type FieldValues,
} from 'react-hook-form';

/**
 * Props for the FormSubmit component: every prop of a `Button` that renders
 * a `<button>`, less `as` and `type`, since it's always a submit button,
 * plus `control`.
 */
export interface FormSubmitProps<
  TFieldValues extends FieldValues = FieldValues,
  TTransformedValues = TFieldValues,
>
  extends
    Omit<ButtonOwnProps, 'as'>,
    Omit<
      React.ButtonHTMLAttributes<HTMLButtonElement>,
      keyof ButtonOwnProps | 'type'
    > {
  /**
   * The form's `control`, for a submit button outside its `Form`, which
   * also needs the `<form>`'s id as its `form` attribute. Inside a `Form`
   * leave it out.
   */
  // The form's context type doesn't matter here, and `any` is how React Hook
  // Form's own hooks take a control of any context.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  control?: Control<TFieldValues, any, TTransformedValues>;
  /**
   * Shows the button as loading, as `Button`'s does. The button is loading
   * while the form submits whatever this is, so set it for a wait of your
   * own, such as loading the form's values.
   */
  isLoading?: boolean;
}

/**
 * The `FormSubmit` component is a `Button` that submits its form and shows as loading while the form submits.
 *
 * It's a `Button` with `type="submit"` and `isLoading` while
 * `formState.isSubmitting` is true, which is while the promise `onSubmit`
 * returned is pending. A loading `Button` drops clicks, so a second click
 * doesn't submit twice.
 *
 * @function
 * @param {FormSubmitProps} props - Props for FormSubmit.
 * @returns {JSX.Element} The button element.
 *
 * @example
 * <FormSubmit color="primary">Save</FormSubmit>
 */
export const FormSubmit = forwardRef(function FormSubmit<
  TFieldValues extends FieldValues,
  TTransformedValues,
>(
  {
    control,
    isLoading,
    ...props
  }: FormSubmitProps<TFieldValues, TTransformedValues>,
  ref: React.ForwardedRef<HTMLButtonElement>
) {
  const context = useFormContext();
  if (!control && !context) {
    throw new Error(
      'bestax-forms: FormSubmit has no form. Render it inside a <Form>, ' +
        "or pass it the form's `control`."
    );
  }
  const { isSubmitting } = useFormState({ control });
  return (
    <Button
      {...props}
      type="submit"
      ref={ref}
      isLoading={isSubmitting || isLoading}
    />
  );
}) as <
  TFieldValues extends FieldValues = FieldValues,
  TTransformedValues = TFieldValues,
>(
  props: FormSubmitProps<TFieldValues, TTransformedValues> &
    React.RefAttributes<HTMLButtonElement>
) => React.ReactElement;
