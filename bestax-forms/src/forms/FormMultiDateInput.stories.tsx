import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { z } from 'zod';
import { Form } from './Form';
import { FormSubmit } from './FormSubmit';
import { FormMultiDateInput } from './FormMultiDateInput';
import { useForm } from './useForm';

const meta: Meta<typeof FormMultiDateInput> = {
  title: 'Forms/FormMultiDateInput',
  component: FormMultiDateInput,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'A `MultiDateInput` bound to a field of a form, which holds the picked dates as an array, earliest first. It takes every prop `MultiDateInput` takes, less `value` and `defaultValue`, which the form holds, and shows the field’s error, or one date’s, as its own `color` and `message`.',
      },
    },
  },
  argTypes: {
    openOnFocus: {
      control: 'boolean',
      description:
        'Opens the popover on focus, which a failed submit gives it, over the error',
    },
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
    maxSelected: {
      control: 'number',
      description: 'How many dates can be picked',
    },
    min: { control: false, description: 'The earliest date to pick' },
    max: { control: false, description: 'The latest date to pick' },
    format: { control: 'text', description: 'How each date is written' },
    inline: {
      control: 'boolean',
      description: 'Shows the calendar on the page, with no field',
    },
  },
};
export default meta;

type Story = StoryObj<typeof FormMultiDateInput>;

const schema = z.object({
  days: z.array(z.date()).min(1, 'Pick at least one day'),
});

function DaysForm(props: { disabled?: boolean; days?: Date[] }) {
  const form = useForm({
    schema,
    defaultValues: { days: props.days ?? [] },
  });
  return (
    <Form form={form} aria-label="Time off" onSubmit={() => {}}>
      <FormMultiDateInput
        name="days"
        control={form.control}
        label="Days off"
        message="They don’t have to run together"
        openOnFocus={false}
        disabled={props.disabled}
      />
      <FormSubmit>Request</FormSubmit>
    </Form>
  );
}

const picked = [new Date(2026, 5, 16), new Date(2026, 5, 19)];

/** The form holds an array of dates, the earliest first. */
export const Default: Story = {
  render: () => <DaysForm days={picked} />,
};

/** An empty list fails the schema's `min(1)`: the error shows in place of the help text, and focus moves to the input. */
export const ErrorAfterSubmit: Story = {
  render: () => <DaysForm />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const days = canvas.getByRole('combobox', { name: 'Days off' });
    await expect(days).toHaveAccessibleDescription(
      'They don’t have to run together'
    );
    await userEvent.click(canvas.getByRole('button', { name: 'Request' }));
    await expect(days).toHaveAttribute('aria-invalid', 'true');
    await expect(days).toHaveAccessibleDescription('Pick at least one day');
    await expect(days).toHaveFocus();
  },
};

/** `disabled` disables the input and leaves the field out of the submitted values. */
export const Disabled: Story = {
  render: () => <DaysForm disabled days={picked} />,
};
