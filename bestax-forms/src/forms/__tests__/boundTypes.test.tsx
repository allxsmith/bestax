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
import { FormCascader } from '../FormCascader';
import { FormCheckbox } from '../FormCheckbox';
import { FormCheckboxCard } from '../FormCheckboxCard';
import { FormCheckboxes } from '../FormCheckboxes';
import { FormColorInput } from '../FormColorInput';
import { FormColorPicker } from '../FormColorPicker';
import { FormCombobox } from '../FormCombobox';
import { FormDropzone } from '../FormDropzone';
import { FormFile } from '../FormFile';
import { FormInput, type FormInputProps } from '../FormInput';
import { FormPasswordInput } from '../FormPasswordInput';
import { FormPinInput } from '../FormPinInput';
import { FormRadios } from '../FormRadios';
import { FormSelect } from '../FormSelect';
import { FormSwitch } from '../FormSwitch';
import { FormTaginput } from '../FormTaginput';
import { FormTextArea } from '../FormTextArea';
import { FormTreeSelect } from '../FormTreeSelect';
import { useForm } from '../useForm';

const schema = z.object({
  email: z.email(),
  code: z.string(),
  seats: z.number(),
  agreed: z.boolean(),
  address: z.object({ city: z.string() }),
  nickname: z.string().optional(),
  middle: z.string().nullable(),
  tags: z.array(z.string()),
  photos: z.array(z.file()),
});
type In = z.input<typeof schema>;
const defaults: In = {
  email: '',
  code: '',
  seats: 1,
  agreed: false,
  address: { city: '' },
  middle: null,
  tags: [],
  photos: [],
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

          <FormColorInput name="nickname" control={control} format="hex" />
          <FormColorPicker name="middle" control={control} swatches="bulma" />
          {/* @ts-expect-error: ColorPicker takes no `color` */}
          <FormColorPicker name="middle" control={control} color="danger" />
          <FormTaginput name="tags" control={control} data={['red']} />
          {/* @ts-expect-error: `photos` holds files, not tags */}
          <FormTaginput name="photos" control={control} />
          <FormFile
            name="photos"
            control={control}
            onChange={event =>
              expectTypeOf(event).toEqualTypeOf<
                React.ChangeEvent<HTMLInputElement>
              >()
            }
          />
          {/* @ts-expect-error: a file input can't be given a value */}
          <FormFile name="photos" control={control} value="cv.pdf" />
          <FormDropzone
            name="photos"
            control={control}
            maxSize={5_000_000}
            onFilesChange={files => expectTypeOf(files).toEqualTypeOf<File[]>()}
          />
          {/* @ts-expect-error: the form owns the files */}
          <FormDropzone name="photos" control={control} files={[]} />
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

    // Never rendered: each is handed a string where it holds a list.
    function UnrenderedLists() {
      const { control } = useForm({ schema, defaultValues: defaults });
      return (
        <>
          {/* @ts-expect-error: `seats` holds a number, not a string */}
          <FormColorInput name="seats" control={control} />
          {/* @ts-expect-error: `email` holds a string, not tags */}
          <FormTaginput name="email" control={control} />
          {/* @ts-expect-error: `email` holds a string, not files */}
          <FormFile name="email" control={control} />
          {/* @ts-expect-error: `tags` holds strings, not files */}
          <FormDropzone name="tags" control={control} />
        </>
      );
    }
    expect(UnrenderedLists).toBeTypeOf('function');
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

  it('holds each choice control to the fields it can show', () => {
    const choices = z.object({
      agreed: z.boolean(),
      maybe: z.boolean().optional(),
      plan: z.enum(['free', 'team']),
      city: z.string().nullable(),
      tags: z.array(z.string()),
      seats: z.number(),
      size: z.coerce.number<string>(),
    });

    // Never rendered: only the types are read here.
    function Unrendered() {
      const { control } = useForm({ schema: choices });
      return (
        <>
          <FormCheckbox name="agreed" control={control} message="Help" />
          <FormSwitch name="maybe" control={control} value="yes" />
          <FormCheckboxCard name="agreed" control={control} title="Card" />
          {/* @ts-expect-error: `plan` holds a string, not a boolean */}
          <FormCheckbox name="plan" control={control} />
          {/* @ts-expect-error: the form owns `checked` */}
          <FormSwitch name="agreed" control={control} checked />
          {/* @ts-expect-error: `tags` holds an array, not a boolean */}
          <FormCheckboxCard name="tags" control={control} />

          <FormCheckboxes name="tags" control={control} />
          {/* @ts-expect-error: `plan` holds one string, not an array */}
          <FormCheckboxes name="plan" control={control} />
          <FormRadios name="plan" control={control}>
            {null}
          </FormRadios>
          {/* @ts-expect-error: `tags` holds an array, not one string */}
          <FormRadios name="tags" control={control}>
            {null}
          </FormRadios>

          <FormSelect name="plan" control={control} />
          {/* A number to `onSubmit`, and a string to the field. */}
          <FormSelect name="size" control={control} />
          <FormSelect name="tags" control={control} multiple />
          {/* @ts-expect-error: an array field needs `multiple` */}
          <FormSelect name="tags" control={control} />
          {/* @ts-expect-error: `multiple` needs an array field */}
          <FormSelect name="plan" control={control} multiple />

          <FormCombobox
            name="city"
            control={control}
            data={['Oslo']}
            onChange={city => expectTypeOf(city).toEqualTypeOf<string | null>()}
          />
          <FormCombobox
            name="tags"
            control={control}
            data={['new']}
            multiple
            onChange={tags => expectTypeOf(tags).toEqualTypeOf<string[]>()}
          />
          {/* @ts-expect-error: an array field needs `multiple` */}
          <FormCombobox name="tags" control={control} data={[]} />
          {/* @ts-expect-error: `data` is required: parts bind with FormField */}
          <FormCombobox name="city" control={control} />

          <FormTreeSelect name="city" control={control} data={[]} clearable />
          <FormTreeSelect
            name="tags"
            control={control}
            data={[]}
            selectionMode="checkbox"
            checkedStrategy="parent"
          />
          {/* @ts-expect-error: an array field needs a checkbox mode */}
          <FormTreeSelect name="tags" control={control} data={[]} />

          <FormCascader name="city" control={control} data={[]} />
          {/* @ts-expect-error: `seats` holds a number, not a string */}
          <FormCascader name="seats" control={control} data={[]} />
        </>
      );
    }
    expect(Unrendered).toBeTypeOf('function');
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
