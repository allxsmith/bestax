import type { FieldErrors, FieldValues } from 'react-hook-form';
import type { FormProblem } from '../blocks/inquiry-form';

/**
 * What a send found wrong, in the order the form asks. Each field's `id` is
 * its name after `prefix`, so a line of `ErrorSummary` leads to its field.
 */
export function problemsIn<T extends FieldValues>(
  errors: FieldErrors<T>,
  fields: readonly (keyof T & string)[],
  prefix: string
): FormProblem[] {
  return fields.flatMap(field => {
    const message = errors[field]?.message;
    return typeof message === 'string'
      ? [{ field: prefix + field, message }]
      : [];
  });
}
