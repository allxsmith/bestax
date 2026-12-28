import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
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
  DateTimeRangeInput,
  Dropzone,
  Field,
  Fieldset,
  File as FileInput,
  Input,
  MultiDateInput,
  Numberinput,
  Paragraph,
  PasswordInput,
  PinInput,
  Radio,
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
import { z } from 'zod';
import { bindField } from './bindField';
import { Form } from './Form';
import { FormSubmit } from './FormSubmit';
import { useForm } from './useForm';

const meta: Meta<typeof Form> = {
  title: 'Forms/Binding controls',
  component: Form,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          "Every bestax-bulma form control takes a field of a form through its `bind` prop: `<Input bind={form.field('email')} />`. The control holds the field’s value and shows its error, so there is one set of controls, in a form or out of one. Submit any of these empty to see the errors.",
      },
    },
  },
  argTypes: {
    form: {
      control: false,
      description:
        'The form, as `useForm` returns it. `form.field(name)` makes what a control’s `bind` takes',
    },
    onSubmit: {
      control: false,
      description: 'Called with the valid values',
    },
  },
};
export default meta;

type Story = StoryObj<typeof Form>;

const day = z.date('Pick a day');
const time = z.date('Pick a time');
const pair = (message: string) => z.tuple([z.date(message), z.date(message)]);

const account = z.object({
  name: z.string().min(1, 'Enter your name'),
  city: z.string().min(1, 'Enter a city'),
  password: z.string().min(8, 'Use 8 characters or more'),
  code: z.string().length(4, 'Enter all 4 digits'),
  bio: z.string().min(1, 'Say a little about yourself'),
});

function TextForm() {
  const form = useForm({
    schema: account,
    defaultValues: { name: '', city: '', password: '', code: '', bio: '' },
  });
  const [saved, setSaved] = useState('');
  return (
    <Form
      form={form}
      aria-label="Account"
      onSubmit={values => setSaved(`Saved ${values.name}`)}
    >
      <Input
        label="Name"
        autoComplete="name"
        message="As it’s written on your card"
        bind={form.field('name')}
      />
      <Autocomplete
        label="City"
        data={['Cork', 'Dublin', 'Galway', 'Limerick']}
        openOnFocus
        bind={form.field('city')}
      />
      <PasswordInput
        label="Password"
        autoComplete="new-password"
        bind={form.field('password')}
      />
      <PinInput label="Code" length={4} bind={form.field('code')} />
      <TextArea label="About you" rows={2} bind={form.field('bio')} />
      <FormSubmit color="primary">Save</FormSubmit>
      <Paragraph mt="3" role="status">
        {saved}
      </Paragraph>
    </Form>
  );
}

/** `Input`, `Autocomplete`, `PasswordInput`, `PinInput` and `TextArea`. A field’s error takes the place of its help text, which comes back once it’s fixed. */
export const Text: Story = {
  render: () => <TextForm />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    const name = await canvas.findByRole('textbox', {
      name: 'Name',
      description: 'Enter your name',
    });
    await expect(name).toBeInvalid();
    await expect(name).toHaveFocus();
    await userEvent.type(name, 'Ada');
    await expect(name).toHaveAccessibleDescription(
      'As it’s written on your card'
    );
    await expect(canvas.getByLabelText('About you')).toBeInvalid();
  },
};

const plan = z.object({
  size: z.string().min(1, 'Pick a size'),
  crust: z.string().min(1, 'Pick a crust'),
  toppings: z.array(z.string()).min(1, 'Pick at least one'),
  sauce: z.string('Pick a sauce'),
  shop: z.string('Pick a shop'),
  area: z.string('Pick an area'),
  gift: z.boolean().refine(on => on, 'Tick it to go on'),
  terms: z.boolean().refine(on => on, 'Accept the terms'),
  updates: z.boolean().refine(on => on, 'Turn it on'),
});

const shops = [
  {
    value: 'dublin',
    label: 'Dublin',
    children: [
      { value: 'north', label: 'Northside' },
      { value: 'south', label: 'Southside' },
    ],
  },
  { value: 'cork', label: 'Cork' },
];

function ChoicesForm() {
  const form = useForm({
    schema: plan,
    defaultValues: {
      size: '',
      crust: '',
      toppings: [],
      gift: false,
      terms: false,
      updates: false,
    },
  });
  return (
    <Form form={form} aria-label="Order" onSubmit={() => {}}>
      <Select label="Size" bind={form.field('size')}>
        <option value="">Choose one</option>
        <option value="small">Small</option>
        <option value="large">Large</option>
      </Select>
      <Radios label="Crust" bind={form.field('crust')}>
        <Radio value="thin">Thin</Radio>
        <Radio value="deep">Deep</Radio>
      </Radios>
      <Checkboxes label="Toppings" bind={form.field('toppings')}>
        <Checkbox value="olives">Olives</Checkbox>
        <Checkbox value="basil">Basil</Checkbox>
      </Checkboxes>
      <Combobox
        label="Sauce"
        data={['Tomato', 'Pesto', 'Garlic']}
        bind={form.field('sauce')}
      />
      <TreeSelect label="Shop" data={shops} bind={form.field('shop')} />
      <Cascader label="Area" data={shops} bind={form.field('area')} />
      <Field>
        <CheckboxCard
          title="Gift wrap"
          description="In brown paper"
          bind={form.field('gift')}
        />
      </Field>
      <Field>
        <Checkbox bind={form.field('terms')}>I accept the terms</Checkbox>
      </Field>
      <Field>
        <Switch bind={form.field('updates')}>Text me updates</Switch>
      </Field>
      <FormSubmit color="primary">Order</FormSubmit>
    </Form>
  );
}

/** Every control that picks: `Select`, `Radios`, `Checkboxes`, `Combobox`, `TreeSelect`, `Cascader`, `CheckboxCard`, `Checkbox` and `Switch`. The last three hold a boolean, and go in a `Field` for the space around them. */
export const Choices: Story = {
  render: () => <ChoicesForm />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Order' }));
    const terms = await canvas.findByRole('checkbox', {
      name: 'I accept the terms',
      description: 'Accept the terms',
    });
    await userEvent.click(terms);
    await expect(terms).toBeChecked();
    await expect(terms).toBeValid();
  },
};

const review = z.object({
  guests: z.number('Say how many').min(1, 'At least one guest'),
  stars: z.number().min(1, 'Give it at least one star'),
  volume: z.number().max(80, 'Keep it at 80 or lower'),
});

function NumbersForm() {
  const form = useForm({
    schema: review,
    defaultValues: { guests: 0, stars: 0, volume: 90 },
  });
  return (
    <Form form={form} aria-label="Review" onSubmit={() => {}}>
      <Numberinput label="Guests" min={0} bind={form.field('guests')} />
      <Rate label="Rating" bind={form.field('stars')} />
      <Slider label="Volume" bind={form.field('volume')} />
      <FormSubmit color="primary">Send</FormSubmit>
    </Form>
  );
}

/** `Numberinput`, `Rate` and `Slider` hold a number, never a string. A `Numberinput` that’s cleared holds `null`. */
export const Numbers: Story = {
  render: () => <NumbersForm />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Send' }));
    await expect(
      await canvas.findByRole('spinbutton', { name: 'Guests' })
    ).toHaveAccessibleDescription('At least one guest');
  },
};

const trip = z.object({
  leave: day,
  stay: pair('Pick both days'),
  stops: z.array(z.date()).min(1, 'Pick a day'),
  alarm: time,
  quiet: pair('Pick both times'),
  call: day,
  hire: pair('Pick a start and an end'),
  dinner: time,
});

function DatesForm() {
  const form = useForm({ schema: trip, defaultValues: { stops: [] } });
  return (
    <Form form={form} aria-label="Trip" onSubmit={() => {}}>
      <DateInput label="Leaving" bind={form.field('leave')} />
      <DateRangeInput label="Hotel" bind={form.field('stay')} />
      <MultiDateInput label="Day trips" bind={form.field('stops')} />
      <TimeInput label="Wake-up call" bind={form.field('alarm')} />
      <TimeRangeInput label="Quiet hours" bind={form.field('quiet')} />
      <DateTimeInput label="Taxi" bind={form.field('call')} />
      <DateTimeRangeInput label="Car hire" bind={form.field('hire')} />
      <TimeGrid
        label="Dinner"
        min="18:00"
        max="21:00"
        bind={form.field('dinner')}
      />
      <FormSubmit color="primary">Book</FormSubmit>
    </Form>
  );
}

/** The date and time pickers hold a `Date`, a pair of them or a list. */
export const DatesAndTimes: Story = {
  render: () => <DatesForm />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Book' }));
    await expect(await canvas.findAllByText('Pick a day')).toHaveLength(3);
  },
};

const brand = z.object({
  accent: z.string().min(1, 'Pick a color'),
  ink: z.string().min(1, 'Pick an ink'),
  tags: z.array(z.string()).min(1, 'Add a tag'),
  logo: z.array(z.file()).min(1, 'Choose a logo'),
  photos: z.array(z.file()).min(1, 'Add a photo'),
});

function FilesForm() {
  const form = useForm({
    schema: brand,
    defaultValues: { accent: '', ink: '', tags: [], logo: [], photos: [] },
  });
  return (
    <Form form={form} aria-label="Brand" onSubmit={() => {}}>
      <ColorInput label="Accent" bind={form.field('accent')} />
      <ColorPicker label="Ink" bind={form.field('ink')} />
      <Taginput label="Tags" bind={form.field('tags')} />
      <FileInput label="Logo" hasName bind={form.field('logo')} />
      <Dropzone label="Photos" multiple bind={form.field('photos')} />
      <FormSubmit color="primary">Save</FormSubmit>
    </Form>
  );
}

/** `ColorInput`, `ColorPicker`, `Taginput`, `File` and `Dropzone`. The last two hold an array of files. */
export const ColorsTagsAndFiles: Story = {
  render: () => <FilesForm />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    await expect(await canvas.findByText('Add a photo')).toBeVisible();
  },
};

const address = z.object({
  street: z.string().min(1, 'Enter a street'),
  town: z.string().min(1, 'Enter a town'),
});

/** A piece of a form in a component of its own, with no `form` passed to it. */
function AddressFields() {
  return (
    <Fieldset legend="Address">
      <Input
        label="Street"
        autoComplete="address-line1"
        bind={bindField('street')}
      />
      <Input
        label="Town"
        autoComplete="address-level2"
        bind={bindField('town')}
      />
    </Fieldset>
  );
}

function NestedForm() {
  const form = useForm({
    schema: address,
    defaultValues: { street: '', town: '' },
  });
  return (
    <Form form={form} aria-label="Delivery" onSubmit={() => {}}>
      <AddressFields />
      <FormSubmit color="primary">Deliver</FormSubmit>
    </Form>
  );
}

/** `bindField` binds a control in a component that has no `form` in reach: the `Form` around it provides one. */
export const InAnotherComponent: Story = {
  render: () => <NestedForm />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Deliver' }));
    await expect(
      await canvas.findByLabelText('Street')
    ).toHaveAccessibleDescription('Enter a street');
  },
};
