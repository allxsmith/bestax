import { useCallback } from 'react';
import type React from 'react';
import {
  focusControl,
  useFieldsetDisabled,
  useMergedRef,
} from '@allxsmith/bestax-bulma';
import {
  useController,
  useFormContext,
  type ControllerFieldState,
  type ControllerRenderProps,
  type FieldPath,
  type FieldPathByValue,
  type FieldValues,
  type UseControllerProps,
  type UseControllerReturn,
  type UseFormStateReturn,
} from 'react-hook-form';

/**
 * How a field's error reaches a bestax form control, as props of the
 * control. A field has them only while it has an error.
 */
export interface FormFieldErrorProps {
  /** Draws the control in Bulma's danger color. */
  color: 'danger';
  /** Tells assistive technology the control's value isn't valid. */
  'aria-invalid': true;
  /**
   * The error's message, which the control shows as its help text and ties
   * to itself with `aria-describedby`. Left out for an error with no
   * message, such as one from `rules={{ required: true }}`.
   */
  message?: string;
  /** Draws the message in Bulma's danger color. Set along with `message`. */
  messageColor?: 'danger';
}

/**
 * The props that bind a field to a bestax form control: React Hook Form's
 * `field` (`name`, `value`, `onChange`, `onBlur`, `ref` and `disabled`),
 * plus `FormFieldErrorProps` while the field has an error.
 */
export type FormFieldControlProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
> = ControllerRenderProps<TFieldValues, TName> & Partial<FormFieldErrorProps>;

/**
 * The names of a form's fields whose value fits a control: `TValue` is the
 * type of the control's `value`. A bound control types its `name` with it,
 * so a number field can't be bound to a text input. It's React Hook Form's
 * `FieldPathByValue`.
 */
export type FormFieldName<
  TFieldValues extends FieldValues = FieldValues,
  TValue = unknown,
> = FieldPathByValue<TFieldValues, TValue>;

/**
 * What `useFormField` takes: React Hook Form's `useController` options.
 * `name` is the field, `control` is the form's when the field isn't inside
 * a `Form`, and `rules`, `defaultValue`, `shouldUnregister` and `disabled`
 * are React Hook Form's.
 */
export type UseFormFieldOptions<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
  TTransformedValues = TFieldValues,
> = UseControllerProps<TFieldValues, TName, TTransformedValues>;

/**
 * The props of a control that `useFormField` merges with the field's: the
 * caller's own handlers and ref, and anything else the control takes.
 */
// `any` in the three members below is React Hook Form's own typing of a
// field's `onChange`: a control passes an event or a value, of any type, and
// the element a ref gets is the control's to say.
export interface FormFieldCallerProps {
  /** Runs before the form's own, with the same arguments. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onChange?: ((...event: any[]) => void) | undefined;
  /** Runs before the form's own, with the same arguments. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onBlur?: ((...event: any[]) => void) | undefined;
  /** Gets the control's element, as the form does. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ref?: React.Ref<any> | undefined;
}

/**
 * What `useFormField` returns, and what `FormField` hands its `render`.
 */
export interface UseFormFieldReturn<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
  TProps extends FormFieldCallerProps = FormFieldCallerProps,
> {
  /**
   * Props to spread on a bestax form control: the binding, the error while
   * there is one, and the control's own props when they were passed in.
   */
  field: Omit<TProps, keyof FormFieldControlProps> &
    FormFieldControlProps<TFieldValues, TName>;
  /** React Hook Form's state of the field: `invalid`, `isTouched`, `isDirty`, `isValidating` and `error`. */
  fieldState: ControllerFieldState;
  /** React Hook Form's state of the whole form. */
  formState: UseFormStateReturn<TFieldValues>;
}

const isPlain = (value: unknown): value is Record<string, unknown> =>
  Array.isArray(value) ||
  (typeof value === 'object' &&
    value !== null &&
    Object.getPrototypeOf(value) === Object.prototype);

/**
 * The message of a field's error: its own, or the first one found among
 * the errors nested in it, which is where a list or an object value keeps
 * the errors of its items and its `root`.
 */
export const errorMessage = (error: unknown): string | undefined => {
  if (!isPlain(error)) return undefined;
  if (typeof error.message === 'string') return error.message || undefined;
  // An error of the field's own says its `type`, and keeps the control's
  // element in `ref` and a map of plain strings in `types`. Without a
  // `type` this is a group of nested errors, where `ref` and `types` are
  // fields like any other.
  const isOwn = typeof error.type === 'string';
  for (const [key, nested] of Object.entries(error)) {
    if (isOwn && (key === 'ref' || key === 'types')) continue;
    const found = errorMessage(nested);
    if (found) return found;
  }
  return undefined;
};

/** The elements a control's ref can hold that take focus themselves. */
const TAKES_FOCUS = 'input, select, textarea, button, [tabindex]';

/**
 * React Hook Form's ref for a field, which it focuses the first invalid
 * field through. Combobox, Checkboxes and Radios hand their ref the element
 * around what takes focus, whose own `focus()` does nothing, so the form
 * gets an object that focuses the control inside it. Any other ref goes to
 * the form as it is, with the native validation methods an input has. A
 * custom element (its name has a dash) can have those too, so it's left be.
 */
function useFocusingRef(formRef: (instance: unknown) => void) {
  return useCallback(
    (instance: unknown) =>
      formRef(
        instance instanceof HTMLElement &&
          !instance.localName.includes('-') &&
          !instance.matches(TAKES_FOCUS)
          ? { focus: () => focusControl(instance) }
          : instance
      ),
    [formRef]
  );
}

/**
 * React Hook Form's `useController` for a field a bestax control shows, which
 * `useFormField` and `form.field` are both written with. It finds the form or
 * says there isn't one, tells the form when a disabled `Fieldset` disables the
 * control, and gives the form a ref it can focus whatever the control hands
 * its own. Internal.
 */
export function useFieldController<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
  TTransformedValues = TFieldValues,
>(
  options: UseFormFieldOptions<TFieldValues, TName, TTransformedValues>
): UseControllerReturn<TFieldValues, TName> {
  const context = useFormContext();
  if (!options.control && !context) {
    throw new Error(
      `bestax-forms: the field "${options.name}" has no form. Render it ` +
        "inside a <Form>, or pass it the form's `control`."
    );
  }
  // A control in a disabled `Fieldset` disables itself, and the form has to
  // hear of it too, or a required field nobody can edit blocks the submit.
  // The Fieldset wins over the field's own `disabled={false}`, as a native
  // `<fieldset disabled>` does over its controls.
  const inFieldset = useFieldsetDisabled(undefined) || undefined;
  const { field, fieldState, formState } = useController({
    ...options,
    disabled: inFieldset || options.disabled,
  });
  const ref = useFocusingRef(field.ref);
  return { field: { ...field, ref }, fieldState, formState };
}

/**
 * Binds one field of a form to a control of your own. It's the hook
 * `FormField` is written with. A bestax control takes a field through its
 * `bind` prop instead, as `form.field(name)`.
 *
 * It's React Hook Form's `useController` with the field's error added to
 * the props it returns, as `color="danger"`, `aria-invalid` and the error's
 * `message`, only while the field has an error. Pass the control's own
 * props as the second argument to get them back merged: the error takes
 * the place of the caller's `message` and `color` while there is one, the
 * caller's `onChange` and `onBlur` run before the form's, and a `ref` is
 * set along with the form's. A control whose ref holds an element around
 * what takes focus, such as `Combobox` or `Radios`, is focused through
 * `focusControl`. A red `color` and a `message` of the caller's own on a
 * field with no error come back with `aria-invalid={false}`, since the
 * control would mark itself invalid for them.
 *
 * @function
 * @param options - The field: `name`, and `control` outside a `Form`.
 * @param props - The control's own props, to merge with the field's.
 * @returns `field` to spread on the control, with `fieldState` and
 *   `formState`.
 *
 * @example
 * function FormColorField({ name, ...props }) {
 *   const { field } = useFormField({ name }, props);
 *   return <ColorInput {...field} />;
 * }
 */
export function useFormField<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
  TTransformedValues = TFieldValues,
  TProps extends FormFieldCallerProps = FormFieldCallerProps,
>(
  options: UseFormFieldOptions<TFieldValues, TName, TTransformedValues>,
  props?: TProps
): UseFormFieldReturn<TFieldValues, TName, TProps> {
  const { field, fieldState, formState } = useFieldController(options);
  const { onChange, onBlur, ref, ...rest } = props ?? ({} as TProps);
  const mergedRef = useMergedRef<unknown>(field.ref, ref);

  const error: Partial<FormFieldErrorProps> = {};
  if (fieldState.invalid) {
    error.color = 'danger';
    error['aria-invalid'] = true;
    const message = errorMessage(fieldState.error);
    if (message) {
      error.message = message;
      error.messageColor = 'danger';
    }
  }

  // The control marks itself invalid when it's red with a message (#2917).
  // Here the form knows better: with no error, the red is the caller's own
  // look, so it says so, unless the caller has set `aria-invalid`.
  const own = rest as Record<string, unknown>;
  const isRedButValid =
    !fieldState.invalid &&
    !!own.message &&
    own['aria-invalid'] === undefined &&
    [own.color, own.inputColor, own.messageColor].includes('danger');

  // The body can't see through `TProps`, so the merged props are cast to
  // the type the caller reads: the control's props with the field's over them.
  return {
    field: {
      ...rest,
      ...(isRedButValid && { 'aria-invalid': false }),
      ...field,
      ...(onChange && {
        onChange: (...event: unknown[]) => {
          onChange(...event);
          field.onChange(...event);
        },
      }),
      ...(onBlur && {
        onBlur: (...event: unknown[]) => {
          onBlur(...event);
          field.onBlur();
        },
      }),
      ref: mergedRef,
      ...error,
    } as UseFormFieldReturn<TFieldValues, TName, TProps>['field'],
    fieldState,
    formState,
  };
}
