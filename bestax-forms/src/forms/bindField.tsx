import React from 'react';
import type {
  FieldBinding,
  FieldBindingOptions,
  FieldState,
} from '@allxsmith/bestax-bulma';
import type { FieldPath, FieldPathValue, FieldValues } from 'react-hook-form';
import {
  errorMessage,
  useFieldController,
  type UseFormFieldOptions,
} from './useFormField';

/**
 * What a field holds, to the control it's bound to. A schema that takes
 * anything, as `z.coerce.number()` does, has a field typed `unknown`, which
 * no control's value would match, so any control takes it.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type BoundValue<TValue> = unknown extends TValue ? any : TValue;

/**
 * What a field can be told beside its name: React Hook Form's
 * `useController` options, under its names.
 *
 * - `rules` are its validation rules (`required`, `minLength`, `validate` and
 *   the rest), for a form with no `schema`. A form with one skips those checks
 *   and still reads `deps`.
 * - `defaultValue` is the field's default when the form's `defaultValues`
 *   gives it none. Prefer `defaultValues`, which a reset goes back to.
 * - `shouldUnregister` drops the value from the form when the control
 *   unmounts.
 * - `disabled` disables the control, as its own `disabled` does.
 * - `control` is the form's. `form.field` passes it, and `bindField` needs it
 *   only outside a `Form`.
 */
export type FieldOptions<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
  TTransformedValues = TFieldValues,
> = Omit<UseFormFieldOptions<TFieldValues, TName, TTransformedValues>, 'name'>;

/**
 * The type of `form.field`: it takes the name of one of the form's fields,
 * and returns what a bestax control's `bind` takes. The name is checked
 * against the form's values, and the binding carries the type of that field,
 * so a control that can't show it fails the build.
 */
export type FieldBinder<
  TFieldValues extends FieldValues = FieldValues,
  TTransformedValues = TFieldValues,
> = <TName extends FieldPath<TFieldValues>>(
  name: TName,
  options?: Omit<
    FieldOptions<TFieldValues, TName, TTransformedValues>,
    'control'
  >
) => FieldBinding<BoundValue<FieldPathValue<TFieldValues, TName>>>;

/** Reads the field here, so a change to it renders its control and nothing else. */
function ConnectedField({
  field: options,
  draw,
}: {
  field: UseFormFieldOptions;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  draw: (field: FieldState<any>) => React.ReactElement;
}) {
  const { field, fieldState } = useFieldController(options);
  return draw({
    name: field.name,
    value: field.value,
    setValue: field.onChange,
    onBlur: field.onBlur,
    ref: field.ref,
    disabled: field.disabled,
    error: fieldState.invalid
      ? (errorMessage(fieldState.error) ?? true)
      : undefined,
  });
}

/**
 * Makes the `bind` of a bestax control from a field's name. It's what
 * `form.field` is written with, for a component inside a `Form` that doesn't
 * hold the form.
 *
 * It finds the form it's rendered in. Pass the form's `control` outside a
 * `Form`, or to have the name checked and the field's type known: with
 * neither that nor type arguments, any name is taken.
 *
 * It isn't a hook, so call it anywhere: in a loop, in a condition, or in the
 * props of the control.
 *
 * @function
 * @param name - The field's name in the form's values, dotted for a nested one.
 * @param options - React Hook Form's options for the field, such as `rules`.
 * @returns What a control's `bind` takes.
 *
 * @example
 * function AddressFields() {
 *   return <Input label="City" bind={bindField('address.city')} />;
 * }
 */
export function bindField<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
  TTransformedValues = TFieldValues,
>(
  name: TName,
  options?: FieldOptions<TFieldValues, TName, TTransformedValues>
): FieldBinding<BoundValue<FieldPathValue<TFieldValues, TName>>> {
  return {
    connect: (draw, { disabled }: FieldBindingOptions) => (
      <ConnectedField
        draw={draw}
        // The element's props can't be generic over the form's values.
        field={
          {
            ...options,
            name,
            disabled: options?.disabled ?? disabled,
          } as unknown as UseFormFieldOptions
        }
      />
    ),
  };
}
