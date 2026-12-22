import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { z } from 'zod';
import { Form } from './Form';
import { FormSlider } from './FormSlider';
import { FormSubmit } from './FormSubmit';
import { useForm } from './useForm';

const meta: Meta<typeof FormSlider> = {
  title: 'Forms/FormSlider',
  component: FormSlider,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'A `Slider` bound to a field of a form, which holds a number, or a pair with `range`. It takes every prop `Slider` takes, less `value` and `defaultValue`, which the form holds, and shows the field’s error as its own `color` and `message`.',
      },
    },
  },
  argTypes: {
    name: {
      control: false,
      description: 'The field’s name in the form’s values',
    },
    control: {
      control: false,
      description:
        'The form’s `control`: types `name`, and is needed outside a `Form`',
    },
    rules: {
      control: false,
      description:
        'React Hook Form’s validation rules, for a form with no schema',
    },
    defaultValue: {
      control: false,
      description:
        'The field’s default value, when the form’s `defaultValues` has none',
    },
    shouldUnregister: {
      control: 'boolean',
      description: 'Drops the field’s value when the control unmounts',
    },
    disabled: {
      control: 'boolean',
      description:
        'Disables the control and leaves the field out of the submitted values',
    },
    label: { control: 'text', description: 'The field’s label' },
    message: {
      control: 'text',
      description: 'Help text, shown while the field has no error',
    },
    range: {
      control: 'boolean',
      description: 'Two thumbs. The field holds a pair with it',
    },
    min: { control: 'number', description: 'The lowest value' },
    max: { control: 'number', description: 'The highest value' },
    step: { control: 'number', description: 'How far apart the values are' },
  },
};
export default meta;

type Story = StoryObj<typeof FormSlider>;

const schema = z.object({
  brightness: z.number().min(20, 'Too dark to read below 20'),
});

function DisplayForm(props: { disabled?: boolean }) {
  const form = useForm({ schema, defaultValues: { brightness: 10 } });
  return (
    <Form form={form} aria-label="Display" onSubmit={() => {}}>
      <FormSlider
        name="brightness"
        control={form.control}
        label="Brightness"
        message="How bright the screen is"
        showOutput
        disabled={props.disabled}
      />
      <FormSubmit>Save</FormSubmit>
    </Form>
  );
}

/** One thumb. The form holds a number. */
export const Default: Story = {
  render: () => <DisplayForm />,
};

/** A failed submit turns the slider red, shows the error in place of the help text, and moves focus to the thumb. */
export const ErrorAfterSubmit: Story = {
  render: () => <DisplayForm />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const slider = canvas.getByLabelText('Brightness');
    await expect(slider).toHaveAccessibleDescription(
      'How bright the screen is'
    );
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    await expect(slider).toHaveAttribute('aria-invalid', 'true');
    await expect(slider).toHaveAccessibleDescription(
      'Too dark to read below 20'
    );
    await expect(slider).toHaveFocus();
  },
};

const priceSchema = z.object({
  price: z
    .tuple([z.number(), z.number()])
    .refine(([low, high]) => high - low >= 50, 'Leave at least $50 between'),
});

function PriceForm() {
  const form = useForm({
    schema: priceSchema,
    defaultValues: { price: [120, 150] },
  });
  return (
    <Form form={form} aria-label="Filter hotels" onSubmit={() => {}}>
      <FormSlider
        name="price"
        control={form.control}
        label="Price a night"
        range
        max={400}
        step={10}
        tooltip="always"
        formatOutput={value => `$${value}`}
        mt="5"
      />
      <FormSubmit>Filter</FormSubmit>
    </Form>
  );
}

/** With `range`, the form holds a pair. The error describes both thumbs. */
export const Range: Story = {
  render: () => <PriceForm />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Filter' }));
    const low = canvas.getByRole('slider', {
      name: 'Price a night Minimum value',
    });
    await expect(low).toHaveAccessibleDescription('Leave at least $50 between');
    await expect(low).toHaveFocus();
  },
};

/** `disabled` disables the slider and leaves the field out of the submitted values. */
export const Disabled: Story = {
  render: () => <DisplayForm disabled />,
};
