/**
 * What TypeScript checks about a bound control's props, read by
 * `pnpm typecheck:tests`: the `@ts-expect-error` lines fail the type check
 * once the error they expect is gone. A group of bound controls adds its
 * own to the `Probe` below.
 */
import { useRef } from 'react';
import type React from 'react';
import { render } from '@testing-library/react';
import { expectTypeOf } from 'vitest';
import { z } from 'zod';
import { Form } from '../Form';
import { FormAutocomplete } from '../FormAutocomplete';
import { FormDateInput } from '../FormDateInput';
import { FormDateRangeInput } from '../FormDateRangeInput';
import { FormDateTimeInput } from '../FormDateTimeInput';
import { FormInput, type FormInputProps } from '../FormInput';
import { FormPasswordInput } from '../FormPasswordInput';
import { FormPinInput } from '../FormPinInput';
import { FormTextArea } from '../FormTextArea';
import { FormTimeInput } from '../FormTimeInput';
import { useForm } from '../useForm';

const schema = z.object({
  email: z.email(),
  code: z.string(),
  seats: z.number(),
  agreed: z.boolean(),
  address: z.object({ city: z.string() }),
  nickname: z.string().optional(),
  middle: z.string().nullable(),
  day: z.date(),
  until: z.date().nullable(),
  stay: z.tuple([z.date(), z.date()]),
});
type In = z.input<typeof schema>;
const defaults: In = {
  email: '',
  code: '',
  seats: 1,
  agreed: false,
  address: { city: '' },
  middle: null,
  day: new Date(2026, 5, 16),
  until: null,
  stay: [new Date(2026, 5, 16), new Date(2026, 5, 19)],
};

describe("a bound control's types", () => {
  it('checks `name` against the form when `control` is passed', () => {
    function Probe() {
      const form = useForm({ schema, defaultValues: defaults });
      const { control } = form;
      const ref = useRef<HTMLInputElement>(null);
      return (
        <Form form={form} onSubmit={() => {}}>
          <FormInput name="email" control={control} label="Email" ref={ref} />
          <FormInput name="address.city" control={control} />
          {/* A text control shows an optional or a nullable string as empty. */}
          <FormInput name="nickname" control={control} />
          <FormInput name="middle" control={control} defaultValue={null} />
          {/* @ts-expect-error: not a field of the form */}
          <FormInput name="emial" control={control} />
          {/* @ts-expect-error: `seats` holds a number, not a string */}
          <FormInput name="seats" control={control} />
          {/* @ts-expect-error: `address` holds an object */}
          <FormInput name="address" control={control} />
          {/* @ts-expect-error: the default has to be the field's type */}
          <FormInput name="email" control={control} defaultValue={1} />
          {/* @ts-expect-error: the form owns the value */}
          <FormInput name="email" control={control} value="x" />
          {/* @ts-expect-error: not an Input prop */}
          <FormInput name="email" control={control} length={4} />

          <FormPinInput name="code" control={control} length={4} />
          <FormPinInput
            name="code"
            control={control}
            onChange={code => expectTypeOf(code).toEqualTypeOf<string>()}
          />

          <FormTextArea name="nickname" control={control} rows={3} />
          {/* @ts-expect-error: `seats` holds a number, not a string */}
          <FormTextArea name="seats" control={control} />
          <FormPasswordInput name="code" control={control} variant="text" />
          {/* @ts-expect-error: the toggle takes the right icon's place */}
          <FormPasswordInput name="code" control={control} iconRightName="x" />
          {/* @ts-expect-error: not a field of the form */}
          <FormPasswordInput name="pass" control={control} />
          <FormAutocomplete
            name="address.city"
            control={control}
            data={['Oslo']}
            onInput={text => expectTypeOf(text).toEqualTypeOf<string>()}
          />
          {/* @ts-expect-error: `data` is required, as on Autocomplete */}
          <FormAutocomplete name="email" control={control} />
          {/* @ts-expect-error: `seats` holds a number, not a string */}
          <FormAutocomplete name="seats" control={control} data={[]} />

          <FormDateInput
            name="day"
            control={control}
            onChange={day => expectTypeOf(day).toEqualTypeOf<Date | null>()}
          />
          <FormDateInput name="until" control={control} min={new Date()} />
          <FormTimeInput name="day" control={control} />
          <FormDateTimeInput name="until" control={control} />
          <FormDateRangeInput name="stay" control={control} monthsToShow={2} />
          {/* One end of a range is a date field of its own. */}
          <FormDateInput name="stay.0" control={control} />
          {/* @ts-expect-error: not a field of the form */}
          <FormTimeInput name="at" control={control} />
        </Form>
      );
    }
    render(<Probe />);

    // Never rendered: a PinInput handed a boolean throws.
    function Unrendered() {
      const { control } = useForm({ schema, defaultValues: defaults });
      // @ts-expect-error: `agreed` holds a boolean, not a string
      return <FormPinInput name="agreed" control={control} />;
    }
    expect(Unrendered).toBeTypeOf('function');

    // Never rendered: each is handed a value of the other shape.
    function UnrenderedDates() {
      const { control } = useForm({ schema, defaultValues: defaults });
      return (
        <>
          {/* @ts-expect-error: `email` holds a string, not a date */}
          <FormDateInput name="email" control={control} />
          {/* @ts-expect-error: `seats` holds a number, not a date */}
          <FormDateTimeInput name="seats" control={control} />
          {/* @ts-expect-error: `day` holds one date, not a pair */}
          <FormDateRangeInput name="day" control={control} />
          {/* @ts-expect-error: `stay` holds a pair, not one date */}
          <FormDateInput name="stay" control={control} />
        </>
      );
    }
    expect(UnrenderedDates).toBeTypeOf('function');
  });

  it('checks `name` against explicit type arguments', () => {
    function Probe() {
      const form = useForm({ schema, defaultValues: defaults });
      return (
        <Form form={form} onSubmit={() => {}}>
          <FormInput<In> name="email" />
          {/* @ts-expect-error: `seats` holds a number, not a string */}
          <FormInput<In> name="seats" />
          {/* @ts-expect-error: not a field of the form */}
          <FormPinInput<In> name="pin" />
        </Form>
      );
    }
    render(<Probe />);
  });

  it('takes any name from context alone', () => {
    function Probe() {
      const form = useForm({ schema, defaultValues: defaults });
      return (
        <Form form={form} onSubmit={() => {}}>
          <FormInput name="email" />
          <FormPinInput name="code" />
        </Form>
      );
    }
    render(<Probe />);
  });

  it("matches the component's props to its props interface", () => {
    expectTypeOf<
      FormInputProps<In, 'email'> & React.RefAttributes<HTMLInputElement>
    >().toExtend<Parameters<typeof FormInput<In, 'email'>>[0]>();
    expectTypeOf<Parameters<typeof FormInput<In, 'email'>>[0]>().toExtend<
      FormInputProps<In, 'email'>
    >();
    // @ts-expect-error: the interface holds `name` to the string fields too
    type _Wrong = FormInputProps<In, 'seats'>;
  });
});
