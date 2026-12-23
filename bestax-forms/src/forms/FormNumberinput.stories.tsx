import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { z } from 'zod';
import { Form } from './Form';
import { FormNumberinput } from './FormNumberinput';
import { FormSubmit } from './FormSubmit';
import { useForm } from './useForm';

const meta: Meta<typeof FormNumberinput> = {
  title: 'Forms/FormNumberinput',
  component: FormNumberinput,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'A `Numberinput` bound to a field of a form, which holds a number. It takes every prop `Numberinput` takes, less `value` and `defaultValue`, which the form holds, and `allowEmpty`, which is always on, and shows the field’s error as its own `color` and `message`.',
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
    min: { control: 'number', description: 'The lowest number it takes' },
    max: { control: 'number', description: 'The highest number it takes' },
    variant: {
      control: 'select',
      options: ['plusminus', 'stepper'],
      description: 'How the buttons are drawn',
    },
  },
};
export default meta;

type Story = StoryObj<typeof FormNumberinput>;

const schema = z.object({
  guests: z.number('Say how many are coming').min(2, 'Tables start at two'),
  highchairs: z.number().nullable(),
});

function BookingForm(props: { disabled?: boolean; guests?: number }) {
  const form = useForm({
    schema,
    defaultValues: { guests: props.guests ?? 1, highchairs: null },
  });
  return (
    <Form form={form} aria-label="Book a table" onSubmit={() => {}}>
      <FormNumberinput
        name="guests"
        control={form.control}
        label="Guests"
        min={0}
        max={12}
        message="Up to twelve at one table"
        disabled={props.disabled}
      />
      <FormNumberinput
        name="highchairs"
        control={form.control}
        label="High chairs"
        variant="stepper"
        min={0}
        message="Leave it empty for none"
        disabled={props.disabled}
      />
      <FormSubmit>Book</FormSubmit>
    </Form>
  );
}

/** The form holds numbers. An optional one can start empty, and be cleared again. */
export const Default: Story = {
  render: () => <BookingForm />,
};

/** A failed submit turns the input and its buttons red, shows the error in place of the help text, and moves focus to the input. */
export const ErrorAfterSubmit: Story = {
  render: () => <BookingForm />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const guests = canvas.getByLabelText('Guests');
    await expect(guests).toHaveAccessibleDescription(
      'Up to twelve at one table'
    );
    await userEvent.click(canvas.getByRole('button', { name: 'Book' }));
    await expect(guests).toHaveAttribute('aria-invalid', 'true');
    await expect(guests).toHaveAccessibleDescription('Tables start at two');
    await expect(guests).toHaveFocus();
  },
};

const stepperSchema = z.object({
  copies: z.number('Say how many copies'),
});

function CopiesForm() {
  const form = useForm({ schema: stepperSchema });
  return (
    <Form form={form} aria-label="Print" onSubmit={() => {}}>
      <FormNumberinput
        name="copies"
        control={form.control}
        label="Copies"
        variant="stepper"
        min={1}
      />
      <FormSubmit>Print</FormSubmit>
    </Form>
  );
}

/** A field with no default starts empty, so a required number fails until one is typed. A stepper’s input turns red too. */
export const RequiredFromEmpty: Story = {
  render: () => <CopiesForm />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const copies = canvas.getByLabelText('Copies');
    await userEvent.click(canvas.getByRole('button', { name: 'Print' }));
    await expect(copies).toHaveAccessibleDescription('Say how many copies');
  },
};

/** `disabled` disables the input and its buttons, and leaves the field out of the submitted values. */
export const Disabled: Story = {
  render: () => <BookingForm disabled guests={4} />,
};
