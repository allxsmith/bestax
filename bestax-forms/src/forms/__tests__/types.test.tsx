/**
 * What the types promise, checked by `pnpm typecheck:tests`: Vitest strips
 * types, so the assertions here that matter are the `expectTypeOf` calls and
 * the `@ts-expect-error` lines, each of which fails the type check once the
 * error it expects is gone. The tests still render, so a line that compiles
 * but throws fails the run.
 */
import React from 'react';
import { render } from '@testing-library/react';
import { Input, Numberinput } from '@allxsmith/bestax-bulma';
import type { Control, Resolver, UseFormReturn } from 'react-hook-form';
import { expectTypeOf } from 'vitest';
import { z } from 'zod';
import { Form } from '../Form';
import { FormField } from '../FormField';
import { useForm, type BestaxForm } from '../useForm';
import type { FormFieldName } from '../useFormField';
import { FormInput, FormNumberinput } from './fixtures';

const schema = z.object({
  email: z.email(),
  age: z.coerce.number<string>(),
  seats: z.number(),
  address: z.object({ city: z.string() }),
  nickname: z.string().optional(),
});
type In = z.input<typeof schema>;
type Out = z.output<typeof schema>;
const defaults: In = {
  email: '',
  age: '',
  seats: 1,
  address: { city: '' },
};

describe('the types', () => {
  it("takes the form's value types from the schema", () => {
    function Probe() {
      const form = useForm({ schema, defaultValues: defaults });
      expectTypeOf(form).toEqualTypeOf<BestaxForm<In, unknown, Out>>();
      expectTypeOf(form).toExtend<UseFormReturn<In, unknown, Out>>();
      expectTypeOf(form.getValues('age')).toEqualTypeOf<string>();
      expectTypeOf(form.getValues('address.city')).toEqualTypeOf<string>();
      // @ts-expect-error: not a field of the schema
      form.getValues('missing');
      // A partial set of defaults leaves the types the schema's.
      const partial = useForm({ schema, defaultValues: { email: '' } });
      expectTypeOf(partial).toEqualTypeOf<BestaxForm<In, unknown, Out>>();
      return (
        <Form
          form={form}
          onSubmit={(values, event) => {
            // The schema's output: `age` has been coerced to a number.
            expectTypeOf(values).toEqualTypeOf<Out>();
            expectTypeOf(values.age).toEqualTypeOf<number>();
            expectTypeOf(event).toEqualTypeOf<
              React.BaseSyntheticEvent | undefined
            >();
          }}
          onInvalid={errors => {
            expectTypeOf(errors.email?.message).toEqualTypeOf<
              string | undefined
            >();
            // @ts-expect-error: not a field of the schema
            void errors.missing;
          }}
        />
      );
    }
    render(<Probe />);
  });

  it('refuses a schema and a resolver together', () => {
    function Probe() {
      const resolver = (() => ({ values: {}, errors: {} })) as Resolver<In>;
      // @ts-expect-error: `resolver` is not taken with `schema`
      useForm({ schema, resolver, defaultValues: defaults });
      // @ts-expect-error: a default that isn't the field's type
      useForm({ schema, defaultValues: { email: 1 } });
      return null;
    }
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(<Probe />);
    warn.mockRestore();
  });

  it("is React Hook Form's hook without a schema", () => {
    function Probe() {
      const form = useForm<{ name: string }>({ defaultValues: { name: '' } });
      expectTypeOf(form).toEqualTypeOf<
        BestaxForm<{ name: string }, unknown, { name: string }>
      >();
      const loose = useForm();
      expectTypeOf(loose.getValues('anything')).toBeAny();
      return null;
    }
    render(<Probe />);
  });

  it("types FormField's name and value from control", () => {
    function Probe() {
      const form = useForm({ schema, defaultValues: defaults });
      return (
        <Form form={form} onSubmit={() => {}}>
          <FormField
            name="email"
            control={form.control}
            render={({ field }) => {
              expectTypeOf(field.value).toEqualTypeOf<string>();
              expectTypeOf(field.name).toEqualTypeOf<'email'>();
              return <Input {...field} />;
            }}
          />
          <FormField
            name="address.city"
            control={form.control}
            render={({ field }) => {
              expectTypeOf(field.value).toEqualTypeOf<string>();
              return <Input {...field} />;
            }}
          />
          <FormField
            name="seats"
            control={form.control}
            render={({ field }) => {
              expectTypeOf(field.value).toEqualTypeOf<number>();
              return <Numberinput {...field} />;
            }}
          />
          <FormField
            // @ts-expect-error: not a field of the form
            name="missing"
            control={form.control}
            render={() => <span />}
          />
          <FormField
            name="address"
            control={form.control}
            // @ts-expect-error: an object field's value doesn't fit a text input
            render={({ field }) => <Input {...field} />}
          />
        </Form>
      );
    }
    render(<Probe />);
  });

  it("types FormField's name from an explicit type argument", () => {
    function Probe() {
      const form = useForm({ schema, defaultValues: defaults });
      return (
        <Form form={form} onSubmit={() => {}}>
          {/* TypeScript infers all of a component's type arguments or
              none, so the name is spelled out with the values' type. */}
          <FormField<In, 'email'>
            name="email"
            render={({ field }) => {
              expectTypeOf(field.value).toEqualTypeOf<string>();
              return <Input {...field} />;
            }}
          />
          <FormField<In>
            // @ts-expect-error: not a field of the form
            name="missing"
            render={() => <span />}
          />
        </Form>
      );
    }
    render(<Probe />);
  });

  it('takes any name, with an untyped value, from context alone', () => {
    function Probe() {
      const form = useForm({ schema, defaultValues: defaults });
      return (
        <Form form={form} onSubmit={() => {}}>
          <FormField
            name="email"
            render={({ field }) => {
              expectTypeOf(field.value).toBeAny();
              expectTypeOf(field.name).toEqualTypeOf<'email'>();
              return <Input {...field} />;
            }}
          />
        </Form>
      );
    }
    render(<Probe />);
  });

  it('types the error props so they fit a bestax control', () => {
    function Probe() {
      const form = useForm({ schema, defaultValues: defaults });
      return (
        <FormField
          name="email"
          control={form.control}
          render={({ field, fieldState, formState }) => {
            expectTypeOf(field.color).toEqualTypeOf<'danger' | undefined>();
            expectTypeOf(field.message).toEqualTypeOf<string | undefined>();
            expectTypeOf(field.messageColor).toEqualTypeOf<
              'danger' | undefined
            >();
            expectTypeOf(field['aria-invalid']).toEqualTypeOf<
              true | undefined
            >();
            expectTypeOf(fieldState.invalid).toEqualTypeOf<boolean>();
            expectTypeOf(formState.errors.email?.message).toEqualTypeOf<
              string | undefined
            >();
            return <Input {...field} />;
          }}
        />
      );
    }
    render(<Probe />);
  });

  it('restricts a bound control to the fields its value fits', () => {
    expectTypeOf<FormFieldName<In, string>>().toEqualTypeOf<
      'email' | 'age' | 'address.city'
    >();
    expectTypeOf<FormFieldName<In, string | undefined>>().toEqualTypeOf<
      'email' | 'age' | 'address.city' | 'nickname'
    >();
    expectTypeOf<FormFieldName<In, number>>().toEqualTypeOf<'seats'>();

    function Probe() {
      const form = useForm({ schema, defaultValues: defaults });
      const control: Control<In, unknown, Out> = form.control;
      return (
        <Form form={form} onSubmit={() => {}}>
          {/* An event-style control: Input holds a string. */}
          <FormInput name="email" control={control} label="Email" />
          <FormInput name="address.city" control={control} />
          {/* @ts-expect-error: `seats` holds a number, not a string */}
          <FormInput name="seats" control={control} />
          {/* @ts-expect-error: not a field of the form */}
          <FormInput name="missing" control={control} />
          {/* @ts-expect-error: not an Input prop */}
          <FormInput name="email" control={control} isSwitch />

          {/* A value-style control: Numberinput holds a number. */}
          <FormNumberinput name="seats" control={control} label="Seats" />
          {/* @ts-expect-error: `email` holds a string, not a number */}
          <FormNumberinput name="email" control={control} />

          {/* The same checks from an explicit type argument. */}
          <FormInput<In> name="email" />
          {/* @ts-expect-error: `seats` holds a number, not a string */}
          <FormInput<In> name="seats" />
          <FormNumberinput<In> name="seats" />

          {/* From context alone, any name is taken. */}
          <FormInput name="email" />
          <FormNumberinput name="seats" min={1} />
        </Form>
      );
    }
    render(<Probe />);
  });
});
