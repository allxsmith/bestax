import React, { forwardRef } from 'react';
import {
  classNames,
  mergeBulmaStyles,
  useBulmaClasses,
  type BulmaClassesProps,
  type validColors,
} from '@allxsmith/bestax-bulma';
import {
  FormProvider,
  type FieldValues,
  type SubmitErrorHandler,
  type SubmitHandler,
  type UseFormReturn,
} from 'react-hook-form';

/**
 * Props for the Form component.
 *
 * Every other prop goes to the `<form>`, along with the ref, and the Bulma
 * helper props work as they do on any bestax component.
 */
export interface FormProps<
  TFieldValues extends FieldValues = FieldValues,
  TContext = unknown,
  TTransformedValues = TFieldValues,
>
  extends
    Omit<
      React.FormHTMLAttributes<HTMLFormElement>,
      'onSubmit' | 'onInvalid' | 'color'
    >,
    Omit<BulmaClassesProps, 'color' | 'backgroundColor'> {
  /**
   * The form, as `useForm` returns it. Everything inside reads it from
   * context, so a `FormField`, a `FormSubmit` or React Hook Form's own
   * `useFormContext` needs no `control`.
   */
  form: UseFormReturn<TFieldValues, TContext, TTransformedValues>;
  /**
   * Called with the form's values once they're valid, and with the submit
   * event. With a `schema` the values are what the schema gives back, so a
   * transform or a coercion has already run. While a promise it returns is
   * pending, `formState.isSubmitting` is true.
   *
   * An error it throws, or a promise it returns that rejects, isn't caught:
   * it surfaces as an unhandled rejection, as it does with React Hook
   * Form's `handleSubmit`, and `formState.isSubmitSuccessful` stays false.
   * Catch what you expect inside it, and show it with `form.setError`.
   */
  onSubmit: SubmitHandler<TTransformedValues>;
  /**
   * Called with the form's errors when a submit finds the values invalid,
   * and with the submit event. By then React Hook Form has moved focus to
   * the first field with an error.
   */
  onInvalid?: SubmitErrorHandler<TFieldValues>;
  /**
   * Turns the browser's own validation bubbles off, so the form's
   * validation is the one that speaks. Pass `false` to have both.
   * @defaultValue true
   */
  noValidate?: boolean;
  /** Text color helper. */
  textColor?: (typeof validColors)[number] | 'inherit' | 'current';
  /** Background color helper. */
  bgColor?: (typeof validColors)[number] | 'inherit' | 'current';
}

/**
 * The `Form` component renders a `<form>` wired to a form from `useForm`: it validates on submit, calls `onSubmit` with the valid values, and provides the form to every field inside.
 *
 * It's a `<form noValidate>` with React Hook Form's `FormProvider` around
 * its children and `form.handleSubmit` on its `onSubmit`. A failed submit
 * calls `onInvalid` and moves focus to the first field with an error.
 *
 * @function
 * @param {FormProps} props - Props for Form.
 * @returns {JSX.Element} The form element.
 *
 * @example
 * const form = useForm({ schema, defaultValues: { email: '' } });
 *
 * <Form form={form} onSubmit={values => save(values)}>
 *   <FormField
 *     name="email"
 *     render={({ field }) => <Input label="Email" {...field} />}
 *   />
 *   <FormSubmit>Sign up</FormSubmit>
 * </Form>
 */
export const Form = forwardRef(function Form<
  TFieldValues extends FieldValues,
  TContext,
  TTransformedValues,
>(
  {
    form,
    onSubmit,
    onInvalid,
    noValidate = true,
    className,
    textColor,
    bgColor,
    style,
    children,
    ...props
  }: FormProps<TFieldValues, TContext, TTransformedValues>,
  ref: React.ForwardedRef<HTMLFormElement>
) {
  const { bulmaHelperClasses, bulmaHelperStyles, rest } = useBulmaClasses({
    color: textColor,
    backgroundColor: bgColor,
    ...props,
  });
  return (
    <FormProvider {...form}>
      <form
        ref={ref}
        noValidate={noValidate}
        className={classNames(bulmaHelperClasses, className) || undefined}
        style={mergeBulmaStyles(bulmaHelperStyles, style)}
        {...rest}
        onSubmit={form.handleSubmit(onSubmit, onInvalid)}
      >
        {children}
      </form>
    </FormProvider>
  );
}) as <
  TFieldValues extends FieldValues = FieldValues,
  TContext = unknown,
  TTransformedValues = TFieldValues,
>(
  props: FormProps<TFieldValues, TContext, TTransformedValues> &
    React.RefAttributes<HTMLFormElement>
) => React.ReactElement;
