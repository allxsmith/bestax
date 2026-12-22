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
   *
   * Only this `<form>`'s own submit counts. A form in a `Modal` written
   * inside this one is a form of its own: React sends its submit up
   * through the portal, and the `Form` leaves it alone.
   */
  onSubmit: SubmitHandler<TTransformedValues>;
  /**
   * Called with the form's errors when a submit finds the values invalid,
   * and with the submit event. React Hook Form moves focus to the first
   * field with an error once this has run, and waits for a promise it
   * returns, so don't move focus yourself in it.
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
   * To set other values on a reset, call `preventDefault()` in it and
   * then `form.reset(values)`. They become the defaults. Without the
   * `preventDefault()`, `form.reset(values)` still works and the fields
   * show its values once the browser's reset has run, but setting them
   * another way doesn't: the `Form`'s own reset runs after this and puts
   * a `form.setValues()` made here back to the defaults.
   *
   * It hears this `<form>`'s own reset only, not the reset of a form in a
   * `Modal` written inside this one.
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
  // React sends an event up through a portal, so a form in a `Modal`
  // written inside this one sends its submit and its reset here. They're
  // that form's, not this one's.
  const isOwn = (event: React.FormEvent<HTMLFormElement>) =>
    event.target === event.currentTarget;
  const submit = form.handleSubmit(onSubmit, onInvalid);
  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    if (!isOwn(event)) return undefined;
    return submit(event);
  };
  const handleReset = (event: React.FormEvent<HTMLFormElement>) => {
    if (!isOwn(event)) return;
    onReset?.(event);
    if (event.defaultPrevented) return;
    // The browser's reset is this event's default action: it runs once
    // every handler has returned, and clears an input the form doesn't
    // hold. The form's own comes after it, in a task. A microtask is too
    // early: after a real click it runs before the default action, and the
    // browser's reset would then put a select back on its first option
    // over the value the form had just set. Cancelling the event and
    // calling `reset()` here doesn't work either, since a browser ignores
    // a `reset()` made while the form is resetting. jsdom has neither
    // rule, so check a change here in a browser.
    //
    // The form's own reset is skipped when this event is its doing: with a
    // registered input in the form, React Hook Form's `reset()` with no
    // values resets the `<form>` partway through, and carries on with the
    // options it was called with. It tells its subscribers the values
    // before the task runs, and a reset button tells them nothing, so that
    // is what sets the two apart.
    let isFormsOwn = false;
    const unsubscribe = form.subscribe({
      formState: { values: true },
      // A reset names no field. A `setValue` names the one it set, as a
      // caller's effect after `onReset` might, and isn't taken for one.
      // `setValues()` names no field either. One made in `onReset` came
      // before this subscription and is reset to the defaults with the
      // rest. One made between here and the task, in a caller's effect
      // for one, is taken for a reset and the form's own is skipped.
      // That's a known limit. The `onReset` TSDoc gives the way that
      // works: prevent the event and call `form.reset(values)`.
      callback: ({ name }) => {
        if (name === undefined) isFormsOwn = true;
      },
    });
    setTimeout(() => {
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
        onSubmit={handleSubmit}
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
