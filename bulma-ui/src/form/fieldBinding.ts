import type React from 'react';

/**
 * A field of a form, as whoever holds the form hands it to a control: what
 * the field holds now, how to change it, and its error.
 *
 * It's written in the field's own terms, not in props, so a form library, or
 * a store of your own, needs to know nothing about the control on the other
 * end. The control turns it into its own props: which prop holds the value,
 * what counts as empty, and how an error shows.
 */
export interface FieldState<TValue = unknown> {
  /** The field's name, which the control's `name` becomes. */
  name: string;
  /** What the field holds. `undefined` and `null` show as the control's empty value. */
  value: TValue | null | undefined;
  /** Called with the new value, not an event, each time the user changes it. */
  setValue: (value: TValue) => void;
  /** Called when focus leaves the control as a whole. */
  onBlur?: (() => void) | undefined;
  /**
   * Gets the element the control forwards its ref to. In some controls
   * that's an element around the part that takes focus, so focus it with
   * `focusControl`.
   */
  // A control says which element its ref gets, and a field takes any.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ref?: React.Ref<any> | undefined;
  /** Disables the control. Left out, the control's own `disabled` stands. */
  disabled?: boolean | undefined;
  /**
   * The field's error, or nothing while it has none. The control turns red,
   * is marked `aria-invalid`, and shows this as its `message` in place of the
   * help text. `true` is an error with nothing to say: the control is marked,
   * and its `message` stays the caller's. A group of checkboxes and an
   * inline picker are never marked, since ARIA doesn't support that on them,
   * so give those an error with words.
   */
  error?: React.ReactNode;
}

/** What a control tells the field it's bound to. */
export interface FieldBindingOptions {
  /** The control's own `disabled`, for a form that leaves a disabled field out. */
  disabled?: boolean | undefined;
}

/**
 * What a control's `bind` takes: one field of a form.
 * `form.field('email')` from `@allxsmith/bestax-forms` makes one, and so can
 * any other holder of a form's values, such as a store of your own.
 *
 * `connect` returns an element that reads the field and calls `draw` with
 * it. That element is where the field's state lives, so a change to one
 * field renders its control and not the form around it.
 *
 * @example
 * // A field held in a store of your own
 * function Connect({ name, draw }) {
 *   const [value, setValue] = useMyStore(name);
 *   return draw({ name, value, setValue });
 * }
 * const field = name => ({
 *   connect: draw => <Connect name={name} draw={draw} />,
 * });
 *
 * <Input label="Email" bind={field('email')} />
 */
export interface FieldBinding<out TValue = unknown> {
  /* eslint-disable @typescript-eslint/no-explicit-any */
  // `any` keeps a binding assignable by what its field holds alone, which
  // `valueType` below says: a field of one of three strings binds to a control
  // that takes any string.
  /** Returns an element that reads the field and calls `draw` with it. */
  connect: (
    draw: (field: FieldState<any>) => React.ReactElement,
    options: FieldBindingOptions
  ) => React.ReactElement;
  /* eslint-enable @typescript-eslint/no-explicit-any */
  /** Never set. It carries the type of what the field holds, for TypeScript. */
  readonly valueType?: TValue | undefined;
}
