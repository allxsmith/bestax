import { useEffect, useMemo } from 'react';
import { standardSchemaResolver } from '@hookform/resolvers/standard-schema';
import type { StandardSchemaV1 } from '@standard-schema/spec';
import {
  useForm as useHookForm,
  type FieldValues,
  type UseFormProps,
  type UseFormReturn,
} from 'react-hook-form';
import { bindField, type FieldBinder } from './bindField';

// Local declaration because the package's tsconfig has no Node types. The
// reference stays a bare `process.env.NODE_ENV` so a bundler can replace it.
declare const process: { env: { NODE_ENV?: string } };

// With no bundler and no Node, as in a page that imports the module from a
// CDN, reading `process` throws. That counts as production: no warning.
const isDev = (): boolean => {
  try {
    return process.env.NODE_ENV !== 'production';
  } catch {
    return false;
  }
};

/**
 * A validator `useForm` takes as its `schema`: anything that implements
 * [Standard Schema](https://standardschema.dev) v1, such as a zod, valibot or
 * ArkType schema, whose input is an object of field values.
 */
export type FormSchema<
  TInput extends FieldValues = FieldValues,
  TOutput = unknown,
> = StandardSchemaV1<TInput, TOutput>;

/**
 * The values a schema's fields hold while the form is edited: what the
 * schema takes in, before any transform or coercion it applies.
 */
export type FormSchemaInput<TSchema extends FormSchema> =
  StandardSchemaV1.InferInput<TSchema> extends FieldValues
    ? StandardSchemaV1.InferInput<TSchema>
    : FieldValues;

/**
 * The values a schema hands `onSubmit`: what it gives back once the input
 * is valid, after any transform or coercion.
 */
export type FormSchemaOutput<TSchema extends FormSchema> =
  StandardSchemaV1.InferOutput<TSchema>;

/**
 * The options of `useForm` with a `schema`: React Hook Form's own, less
 * `resolver`, which the schema takes the place of.
 */
export type UseFormSchemaOptions<
  TSchema extends FormSchema,
  TContext = unknown,
> = Omit<
  UseFormProps<FormSchemaInput<TSchema>, TContext, FormSchemaOutput<TSchema>>,
  'resolver'
> & {
  /**
   * The validator the form's values are checked with, and the source of
   * their types: any Standard Schema v1 validator, such as a zod schema.
   * The fields hold the schema's input type, and `onSubmit` gets its output
   * type. Each issue the validator reports becomes the error of the field
   * its path names, and an issue with no path becomes `errors.root`.
   *
   * It checks the whole form each time, a disabled field included, with
   * the value that field holds. React Hook Form skips a disabled field's
   * `rules`, not the schema, so a schema that requires a field the form
   * can disable blocks the submit. Let the schema accept it.
   */
  schema: TSchema;
  /**
   * Not taken with `schema`, which sets the resolver itself. Passing both
   * is a type error, and at runtime the schema wins and development builds
   * warn.
   */
  resolver?: never;
};

/**
 * The options of `useForm` without a `schema`: React Hook Form's own,
 * unchanged.
 */
export type UseFormOptions<
  TFieldValues extends FieldValues = FieldValues,
  TContext = unknown,
  TTransformedValues = TFieldValues,
> = UseFormProps<TFieldValues, TContext, TTransformedValues> & {
  /** Leave out, or see `UseFormSchemaOptions`. */
  schema?: undefined;
};

/**
 * What `useForm` returns: React Hook Form's `UseFormReturn`, with `field`.
 */
export type BestaxForm<
  TFieldValues extends FieldValues = FieldValues,
  TContext = unknown,
  TTransformedValues = TFieldValues,
> = UseFormReturn<TFieldValues, TContext, TTransformedValues> & {
  /**
   * Binds a control to one of the form's fields:
   * `<Input label="Email" bind={form.field('email')} />`. The control then
   * shows the field's value and its error, reports each change and blur, and
   * takes focus when a submit finds it invalid first.
   *
   * The name is checked against the form's values, and so is the control: a
   * number field doesn't fit an `Input`. The second argument takes React Hook
   * Form's options for the field, such as `rules` for a form with no
   * `schema`.
   */
  field: FieldBinder<TFieldValues, TTransformedValues>;
};

/** Gives React Hook Form's object its `field`, once: it's the same object each render. */
function withField(form: UseFormReturn): BestaxForm {
  const own = form as BestaxForm;
  own.field ??= ((name: string, options?: object) =>
    bindField(name, {
      ...options,
      control: form.control,
    })) as BestaxForm['field'];
  return own;
}

/**
 * React Hook Form's `useForm` with one more option, `schema`, and one more method, `field`.
 *
 * With a `schema`, any Standard Schema v1 validator such as a zod schema,
 * the form validates with it and takes its types from it: the fields hold
 * the schema's input type and `onSubmit` gets its output type. Without one
 * it's React Hook Form's hook as it is, so a `resolver` of your own or
 * per-field `rules` work as they do there. Either way it returns React Hook
 * Form's own object, the same one each render, with `field` added, which
 * ties a bestax control to one of the form's fields through its `bind`.
 *
 * @function
 * @param options - React Hook Form's `useForm` options, plus `schema`.
 * @returns React Hook Form's `UseFormReturn`, with `field`.
 *
 * @example
 * const schema = z.object({ email: z.email() });
 * const form = useForm({ schema, defaultValues: { email: '' } });
 *
 * <Input label="Email" type="email" bind={form.field('email')} />
 */
export function useForm<TSchema extends FormSchema, TContext = unknown>(
  options: UseFormSchemaOptions<TSchema, TContext>
): BestaxForm<FormSchemaInput<TSchema>, TContext, FormSchemaOutput<TSchema>>;
// eslint-disable-next-line no-redeclare -- an overload, not a second function
export function useForm<
  TFieldValues extends FieldValues = FieldValues,
  TContext = unknown,
  TTransformedValues = TFieldValues,
>(
  options?: UseFormOptions<TFieldValues, TContext, TTransformedValues>
): BestaxForm<TFieldValues, TContext, TTransformedValues>;
// eslint-disable-next-line no-redeclare -- the overloads' implementation
export function useForm(
  options: Omit<UseFormProps, 'resolver'> & {
    schema?: FormSchema;
    resolver?: UseFormProps['resolver'];
  } = {}
  // The overloads above are the contract. The body sees the widest form.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
): BestaxForm<any, any, any> {
  const { schema, ...rest } = options;
  const schemaResolver = useMemo(
    () => (schema ? standardSchemaResolver(schema) : undefined),
    [schema]
  );
  const hasBoth = !!schema && !!rest.resolver;
  useEffect(() => {
    if (hasBoth && isDev()) {
      console.warn(
        'bestax-forms: useForm got both `schema` and `resolver`. The schema ' +
          'is used and the resolver is ignored. Pass one of them.'
      );
    }
  }, [hasBoth]);
  const form = useHookForm(
    schemaResolver ? { ...rest, resolver: schemaResolver } : rest
  );
  return withField(form as UseFormReturn);
}
