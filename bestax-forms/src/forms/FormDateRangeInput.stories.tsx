import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { z } from 'zod';
import { Form } from './Form';
import { FormDateRangeInput } from './FormDateRangeInput';
import { FormSubmit } from './FormSubmit';
import { useForm } from './useForm';

const meta: Meta<typeof FormDateRangeInput> = {
  title: 'Forms/FormDateRangeInput',
  component: FormDateRangeInput,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'A `DateRangeInput` bound to a field of a form, which holds the two dates as a pair, start first. It takes every prop `DateRangeInput` takes, less `value` and `defaultValue`, which the form holds, and shows the field’s error, or one date’s, as its own `color` and `message`.',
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
    min: { control: false, description: 'The earliest date it takes' },
    max: { control: false, description: 'The latest date it takes' },
    format: { control: 'text', description: 'How the dates is written' },
    monthsToShow: {
      control: 'number',
      description: 'How many months the calendar shows',
    },
  },
};
export default meta;

type Story = StoryObj<typeof FormDateRangeInput>;

const schema = z.object({
  stay: z.tuple(
    [z.date('Pick the first night'), z.date('Pick the last night')],
    'Pick your nights'
  ),
});

function StayForm(props: { disabled?: boolean; stay?: [Date, Date] }) {
  const form = useForm({ schema, defaultValues: { stay: props.stay } });
  return (
    <Form form={form} aria-label="Booking" onSubmit={() => {}}>
      <FormDateRangeInput
        name="stay"
        control={form.control}
        label="Stay"
        message="Check-in is from three"
        openOnFocus={false}
        disabled={props.disabled}
      />
      <FormSubmit>Book</FormSubmit>
    </Form>
  );
}

/** The form holds a pair, the start first. */
export const Default: Story = {
  render: () => (
    <StayForm stay={[new Date(2026, 5, 16), new Date(2026, 5, 19)]} />
  ),
};

/** A field starts empty, and a failed submit shows the error in place of the help text and moves focus to the start input. */
export const ErrorAfterSubmit: Story = {
  render: () => <StayForm />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const stay = canvas.getByRole('group', { name: 'Stay' });
    const start = canvas.getByRole('combobox', { name: 'Start date' });
    await expect(stay).toHaveAccessibleDescription('Check-in is from three');
    await userEvent.click(canvas.getByRole('button', { name: 'Book' }));
    await expect(start).toHaveAttribute('aria-invalid', 'true');
    await expect(stay).toHaveAccessibleDescription('Pick your nights');
    await expect(start).toHaveFocus();
  },
};

/** `disabled` disables both inputs and leaves the field out of the submitted values. */
export const Disabled: Story = {
  render: () => (
    <StayForm disabled stay={[new Date(2026, 5, 16), new Date(2026, 5, 19)]} />
  ),
};
