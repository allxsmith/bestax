/**
 * What TypeScript checks between a field and the control it's bound to, read by
 * `pnpm typecheck:tests`: the `@ts-expect-error` lines fail the type check
 * once the error they expect is gone. A group of controls adds its
 * own to the `Probe` below.
 */
import {
  Autocomplete,
  Cascader,
  Checkbox,
  CheckboxCard,
  Checkboxes,
  ColorInput,
  ColorPicker,
  Combobox,
  DateInput,
  DateRangeInput,
  DateTimeInput,
  Dropzone,
  File,
  Input,
  MultiDateInput,
  Numberinput,
  PasswordInput,
  PinInput,
  Radios,
  Rate,
  Select,
  Slider,
  Switch,
  Taginput,
  TextArea,
  TimeGrid,
  TimeInput,
  TimeRangeInput,
  TreeSelect,
} from '@allxsmith/bestax-bulma';
import { bindField } from '../bindField';
import { useRef } from 'react';
import type React from 'react';
import { render } from '@testing-library/react';
import { expectTypeOf } from 'vitest';
import { z } from 'zod';
import { Form } from '../Form';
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
  day: z.date(),
  until: z.date().nullable(),
  stay: z.tuple([z.date(), z.date()]),
  days: z.array(z.date()),
  floor: z.number().nullable(),
  price: z.tuple([z.number(), z.number()]),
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
  day: new Date(2026, 5, 16),
  until: null,
  stay: [new Date(2026, 5, 16), new Date(2026, 5, 19)],
  days: [],
  floor: null,
  price: [20, 80],
};

describe("a bound control's types", () => {
  it('checks `name` against the form when `control` is passed', () => {
    function Probe() {
      const form = useForm({ schema, defaultValues: defaults });
      const { control } = form;
      const ref = useRef<HTMLInputElement>(null);
      return (
        <Form form={form} onSubmit={() => {}}>
          <Input
            bind={bindField('email', { control })}
            label="Email"
            ref={ref}
          />
          <Input bind={bindField('address.city', { control })} />
          {/* A text control shows an optional or a nullable string as empty. */}
          <Input bind={bindField('nickname', { control })} />
          <Input bind={bindField('middle', { control, defaultValue: null })} />
          {/* @ts-expect-error: not a field of the form */}
          <Input bind={bindField('emial', { control })} />
          {/* @ts-expect-error: `seats` holds a number, not a string */}
          <Input bind={bindField('seats', { control })} />
          {/* @ts-expect-error: `address` holds an object */}
          <Input bind={bindField('address', { control })} />
          {/* @ts-expect-error: the default has to be the field's type */}
          <Input bind={bindField('email', { control, defaultValue: 1 })} />
          {/* @ts-expect-error: not an Input prop */}
          <Input bind={bindField('email', { control })} length={4} />

          <PinInput bind={bindField('code', { control })} length={4} />
          <PinInput
            bind={bindField('code', { control })}
            onChange={code => expectTypeOf(code).toEqualTypeOf<string>()}
          />

          <TextArea bind={bindField('nickname', { control })} rows={3} />
          {/* @ts-expect-error: `seats` holds a number, not a string */}
          <TextArea bind={bindField('seats', { control })} />
          <PasswordInput bind={bindField('code', { control })} variant="text" />
          <PasswordInput
            bind={bindField('code', { control })}
            // @ts-expect-error: the toggle takes the right icon's place
            iconRightName="x"
          />
          {/* @ts-expect-error: not a field of the form */}
          <PasswordInput bind={bindField('pass', { control })} />
          <Autocomplete
            bind={bindField('address.city', { control })}
            data={['Oslo']}
            onInput={text => expectTypeOf(text).toEqualTypeOf<string>()}
          />
          {/* @ts-expect-error: `data` is required, as on Autocomplete */}
          <Autocomplete bind={bindField('email', { control })} />
          {/* @ts-expect-error: `seats` holds a number, not a string */}
          <Autocomplete bind={bindField('seats', { control })} data={[]} />

          <ColorInput bind={bindField('nickname', { control })} format="hex" />
          <ColorPicker
            bind={bindField('middle', { control })}
            swatches="bulma"
          />
          {/* @ts-expect-error: ColorPicker takes no `color` */}
          <ColorPicker bind={bindField('middle', { control })} color="danger" />
          <Taginput bind={bindField('tags', { control })} data={['red']} />
          {/* @ts-expect-error: `photos` holds files, not tags */}
          <Taginput bind={bindField('photos', { control })} />
          <File
            bind={bindField('photos', { control })}
            onChange={event =>
              expectTypeOf(event).toEqualTypeOf<
                React.ChangeEvent<HTMLInputElement>
              >()
            }
          />
          <Dropzone
            bind={bindField('photos', { control })}
            maxSize={5_000_000}
            onFilesChange={files =>
              expectTypeOf(files).toEqualTypeOf<globalThis.File[]>()
            }
          />
          <DateInput
            bind={bindField('day', { control })}
            onChange={day => expectTypeOf(day).toEqualTypeOf<Date | null>()}
          />
          <DateInput bind={bindField('until', { control })} min={new Date()} />
          <TimeInput bind={bindField('day', { control })} />
          <TimeGrid
            bind={bindField('until', { control })}
            min="09:00"
            onChange={at => expectTypeOf(at).toEqualTypeOf<Date | null>()}
          />
          {/* @ts-expect-error: `email` holds a string, not a `Date` */}
          <TimeGrid bind={bindField('email', { control })} />
          <DateTimeInput bind={bindField('until', { control })} />
          <DateRangeInput
            bind={bindField('stay', { control })}
            monthsToShow={2}
          />
          <TimeRangeInput
            bind={bindField('stay', { control })}
            allowOvernight
            onChange={hours =>
              expectTypeOf(hours).toEqualTypeOf<[Date | null, Date | null]>()
            }
          />
          <MultiDateInput
            bind={bindField('days', { control })}
            maxSelected={3}
            onChange={days => expectTypeOf(days).toEqualTypeOf<Date[]>()}
          />
          {/* One end of a range is a date field of its own. */}
          <DateInput bind={bindField('stay.0', { control })} />
          {/* @ts-expect-error: not a field of the form */}
          <TimeInput bind={bindField('at', { control })} />
          <Numberinput
            bind={bindField('seats', { control })}
            min={1}
            onChange={seats =>
              expectTypeOf(seats).toEqualTypeOf<number | null>()
            }
          />
          <Numberinput bind={bindField('floor', { control })} />
          {/* @ts-expect-error: the field holds the value */}
          <Numberinput bind={bindField('floor', { control })} value={1} />
          {/* @ts-expect-error: `email` holds a string, not a number */}
          <Numberinput bind={bindField('email', { control })} />
          <Rate bind={bindField('seats', { control })} max={10} />
          {/* @ts-expect-error: not a field of the form */}
          <Rate bind={bindField('stars', { control })} />
          <Slider
            bind={bindField('seats', { control })}
            onChange={seats => expectTypeOf(seats).toEqualTypeOf<number>()}
          />
          <Slider
            bind={bindField('price', { control })}
            range
            minDistance={5}
            onChange={pair =>
              expectTypeOf(pair).toEqualTypeOf<[number, number]>()
            }
          />
          {/* One end of a pair is a number field of its own. */}
          <Slider bind={bindField('price.0', { control })} />
          {/* @ts-expect-error: `minDistance` is a range Slider's */}
          <Slider bind={bindField('seats', { control })} minDistance={5} />
        </Form>
      );
    }
    render(<Probe />);

    // Never rendered: a PinInput handed a boolean throws.
    function Unrendered() {
      const { control } = useForm({ schema, defaultValues: defaults });
      // @ts-expect-error: `agreed` holds a boolean, not a string
      return <PinInput bind={bindField('agreed', { control })} />;
    }
    expect(Unrendered).toBeTypeOf('function');

    // Never rendered: each is handed a string where it holds a list.
    function UnrenderedLists() {
      const { control } = useForm({ schema, defaultValues: defaults });
      return (
        <>
          {/* @ts-expect-error: `seats` holds a number, not a string */}
          <ColorInput bind={bindField('seats', { control })} />
          {/* @ts-expect-error: `email` holds a string, not tags */}
          <Taginput bind={bindField('email', { control })} />
          {/* @ts-expect-error: `email` holds a string, not files */}
          <File bind={bindField('email', { control })} />
          {/* @ts-expect-error: `tags` holds strings, not files */}
          <Dropzone bind={bindField('tags', { control })} />
        </>
      );
    }
    expect(UnrenderedLists).toBeTypeOf('function');
    // Never rendered: each is handed a value of the other shape.
    function UnrenderedDates() {
      const { control } = useForm({ schema, defaultValues: defaults });
      return (
        <>
          {/* @ts-expect-error: `email` holds a string, not a date */}
          <DateInput bind={bindField('email', { control })} />
          {/* @ts-expect-error: `seats` holds a number, not a date */}
          <DateTimeInput bind={bindField('seats', { control })} />
          {/* @ts-expect-error: `day` holds one date, not a pair */}
          <DateRangeInput bind={bindField('day', { control })} />
          {/* @ts-expect-error: `day` holds one date, not a pair */}
          <TimeRangeInput bind={bindField('day', { control })} />
          {/* @ts-expect-error: `day` holds one date, not a list */}
          <MultiDateInput bind={bindField('day', { control })} />
          {/* @ts-expect-error: `tags` holds strings, not dates */}
          <MultiDateInput bind={bindField('tags', { control })} />
          {/* @ts-expect-error: `stay` holds a pair, not one date */}
          <DateInput bind={bindField('stay', { control })} />
        </>
      );
    }
    expect(UnrenderedDates).toBeTypeOf('function');

    // Never rendered, as above.
    function UnrenderedNumbers() {
      const { control } = useForm({ schema, defaultValues: defaults });
      return (
        <>
          {/* @ts-expect-error: `email` holds a string, not a number */}
          <Rate bind={bindField('email', { control })} />
          {/* @ts-expect-error: `price` holds a pair, which takes `range` */}
          <Slider bind={bindField('price', { control })} />
          {/* @ts-expect-error: `seats` holds a number, not a pair */}
          <Slider bind={bindField('seats', { control })} range />
        </>
      );
    }
    expect(UnrenderedNumbers).toBeTypeOf('function');
  });

  it('checks the name and the control through `form.field`', () => {
    function Probe() {
      const form = useForm({ schema, defaultValues: defaults });
      return (
        <Form form={form} onSubmit={() => {}}>
          <Input bind={form.field('email')} />
          {/* @ts-expect-error: `seats` holds a number, not a string */}
          <Input bind={form.field('seats')} />
          {/* @ts-expect-error: not a field of the form */}
          <PinInput bind={form.field('pin')} />
        </Form>
      );
    }
    render(<Probe />);
  });

  it('takes any name from `bindField` alone, and types it from type arguments', () => {
    function Probe() {
      const form = useForm({ schema, defaultValues: defaults });
      return (
        <Form form={form} onSubmit={() => {}}>
          <Input bind={bindField('email')} />
          <PinInput bind={bindField('anything')} />
          <Input bind={bindField<In, 'email'>('email')} />
          {/* @ts-expect-error: `seats` holds a number, not a string */}
          <Input bind={bindField<In, 'seats'>('seats')} />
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
          <Checkbox bind={bindField('agreed', { control })} message="Help" />
          <Switch bind={bindField('maybe', { control })} value="yes" />
          <CheckboxCard bind={bindField('agreed', { control })} title="Card" />
          {/* @ts-expect-error: `plan` holds a string, not a boolean */}
          <Checkbox bind={bindField('plan', { control })} />
          {/* @ts-expect-error: `tags` holds an array, not a boolean */}
          <CheckboxCard bind={bindField('tags', { control })} />

          <Checkboxes bind={bindField('tags', { control })} />
          {/* @ts-expect-error: `plan` holds one string, not an array */}
          <Checkboxes bind={bindField('plan', { control })} />
          <Radios bind={bindField('plan', { control })}>{null}</Radios>
          {/* @ts-expect-error: `tags` holds an array, not one string */}
          <Radios bind={bindField('tags', { control })}>{null}</Radios>

          <Select bind={bindField('plan', { control })} />
          {/* A number to `onSubmit`, and a string to the field. */}
          <Select bind={bindField('size', { control })} />
          <Select bind={bindField('tags', { control })} multiple />

          <Combobox
            bind={bindField('city', { control })}
            data={['Oslo']}
            onChange={city => expectTypeOf(city).toEqualTypeOf<string | null>()}
          />
          <Combobox
            bind={bindField('tags', { control })}
            data={['new']}
            multiple
            onChange={tags => expectTypeOf(tags).toEqualTypeOf<string[]>()}
          />
          {/* @ts-expect-error: an array field needs `multiple` */}
          <Combobox bind={bindField('tags', { control })} data={[]} />
          {/* @ts-expect-error: `data` is required: parts bind with FormField */}
          <Combobox bind={bindField('city', { control })} />

          <TreeSelect
            bind={bindField('city', { control })}
            data={[]}
            clearable
          />
          <TreeSelect
            bind={bindField('tags', { control })}
            data={[]}
            selectionMode="checkbox"
            checkedStrategy="parent"
          />
          {/* @ts-expect-error: an array field needs a checkbox mode */}
          <TreeSelect bind={bindField('tags', { control })} data={[]} />

          <Cascader bind={bindField('city', { control })} data={[]} />
          {/* @ts-expect-error: `seats` holds a number, not a string */}
          <Cascader bind={bindField('seats', { control })} data={[]} />
        </>
      );
    }
    expect(Unrendered).toBeTypeOf('function');
  });
});
