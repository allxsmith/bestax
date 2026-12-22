import React, { forwardRef, useRef } from 'react';
import {
  classNames,
  mergeBulmaStyles,
  useBulmaClasses,
  type BulmaClassesProps,
  type validColors,
} from '@allxsmith/bestax-bulma';
import {
  FormProvider,
  type DefaultValues,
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
  /**
   * Called first when the `<form>` is reset: by a `<button type="reset">`,
   * and by `form.reset()` with no values in a form that has an input from
   * `form.register`, the one case where React Hook Form resets the
   * `<form>` itself. In a form of bound controls and `FormField`s alone, a
   * `form.reset()` from code doesn't call it.
   *
   * After a reset button, unless this calls `preventDefault()`, the `Form`
   * runs the browser's reset and then puts every field back to the form's
   * default values through React Hook Form. The browser's reset alone
   * would put a checkbox, a radio or a select back to what it first showed
   * while the form kept its value, so a box could look empty and still
   * submit `true`.
   *
   * `preventDefault()` cancels a reset button's reset only. A
   * `form.reset()` from code resets the values whatever this does, and
   * whether or not it's called.
   */
  onReset?: React.FormEventHandler<HTMLFormElement>;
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
    onReset,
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
  const resettingRef = useRef(false);
  const handleReset = (event: React.FormEvent<HTMLFormElement>) => {
    // The `<form>`'s own reset, asked for just below.
    if (resettingRef.current) return;
    onReset?.(event);
    if (event.defaultPrevented) return;
    event.preventDefault();
    // The browser's reset, for an input the form doesn't hold.
    resettingRef.current = true;
    try {
      event.currentTarget.reset();
    } finally {
      resettingRef.current = false;
    }
    // Then the form's, unless this event is the form's own: with a
    // registered input in the form, React Hook Form's `reset()` with no
    // values resets the `<form>` partway through, and carries on with the
    // options it was called with. It tells its
    // subscribers the values before this turn ends, and a reset button
    // tells them nothing, so that is what sets the two apart.
    let isFormsOwn = false;
    const unsubscribe = form.subscribe({
      formState: { values: true },
      callback: () => {
        isFormsOwn = true;
      },
    });
    queueMicrotask(() => {
      unsubscribe();
      // Given the values, React Hook Form doesn't reset the `<form>` again.
      if (!isFormsOwn) {
        form.reset({
          ...form.control._defaultValues,
        } as DefaultValues<TFieldValues>);
      }
    });
  };
  return (
    <FormProvider {...form}>
      <form
        ref={ref}
        noValidate={noValidate}
        className={classNames(bulmaHelperClasses, className) || undefined}
        style={mergeBulmaStyles(bulmaHelperStyles, style)}
        {...rest}
        onSubmit={form.handleSubmit(onSubmit, onInvalid)}
        onReset={handleReset}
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
