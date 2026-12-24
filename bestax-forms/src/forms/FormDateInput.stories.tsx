import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { z } from 'zod';
import { Form } from './Form';
import { FormDateInput } from './FormDateInput';
import { FormSubmit } from './FormSubmit';
import { useForm } from './useForm';

const meta: Meta<typeof FormDateInput> = {
  title: 'Forms/FormDateInput',
  component: FormDateInput,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'A `DateInput` bound to a field of a form, which holds a `Date`, or `null` while nothing is picked. It takes every prop `DateInput` takes, less `value` and `defaultValue`, which the form holds, and shows the field’s error as its own `color` and `message`.',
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
    format: { control: 'text', description: 'How the date is written' },
  },
};
export default meta;

type Story = StoryObj<typeof FormDateInput>;

const schema = z.object({ day: z.date('Pick a day') });

function BookForm(props: { disabled?: boolean; day?: Date }) {
  const form = useForm({ schema, defaultValues: { day: props.day } });
  return (
    <Form form={form} aria-label="Visit" onSubmit={() => {}}>
      <FormDateInput
        name="day"
        control={form.control}
        label="Day"
        message="We are closed on Mondays"
        openOnFocus={false}
        disabled={props.disabled}
      />
      <FormSubmit>Book</FormSubmit>
    </Form>
  );
}

/** The form holds a `Date` at local midnight. */
export const Default: Story = {
  render: () => <BookForm day={new Date(2026, 5, 16)} />,
};

/** A field starts empty, and a failed submit shows the error in place of the help text and moves focus to the input. */
export const ErrorAfterSubmit: Story = {
  render: () => <BookForm />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('combobox', { name: 'Day' });
    await expect(input).toHaveAccessibleDescription('We are closed on Mondays');
    await userEvent.click(canvas.getByRole('button', { name: 'Book' }));
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(input).toHaveAccessibleDescription('Pick a day');
    await expect(input).toHaveFocus();
  },
};

/** `disabled` disables the input and leaves the field out of the submitted values. */
export const Disabled: Story = {
  render: () => <BookForm disabled day={new Date(2026, 5, 16)} />,
};
