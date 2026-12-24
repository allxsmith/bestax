import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { z } from 'zod';
import { Form } from './Form';
import { FormTimeInput } from './FormTimeInput';
import { FormSubmit } from './FormSubmit';
import { useForm } from './useForm';

const meta: Meta<typeof FormTimeInput> = {
  title: 'Forms/FormTimeInput',
  component: FormTimeInput,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'A `TimeInput` bound to a field of a form, which holds a `Date` whose time of day is the one picked. It takes every prop `TimeInput` takes, less `value` and `defaultValue`, which the form holds, and shows the field’s error as its own `color` and `message`.',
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
    min: { control: false, description: 'The earliest time it takes' },
    max: { control: false, description: 'The latest time it takes' },
    format: { control: 'text', description: 'How the time is written' },
  },
};
export default meta;

type Story = StoryObj<typeof FormTimeInput>;

const schema = z.object({ at: z.date('Pick a time') });

function BookForm(props: { disabled?: boolean; at?: Date }) {
  const form = useForm({ schema, defaultValues: { at: props.at } });
  return (
    <Form form={form} aria-label="Table" onSubmit={() => {}}>
      <FormTimeInput
        name="at"
        control={form.control}
        label="Time"
        message="The kitchen closes at ten"
        openOnFocus={false}
        disabled={props.disabled}
      />
      <FormSubmit>Book</FormSubmit>
    </Form>
  );
}

/** The form holds a `Date`, of which only the time of day was picked. */
export const Default: Story = {
  render: () => <BookForm at={new Date(2026, 5, 16, 19, 30)} />,
};

/** A field starts empty, and a failed submit shows the error in place of the help text and moves focus to the input. */
export const ErrorAfterSubmit: Story = {
  render: () => <BookForm />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('combobox', { name: 'Time' });
    await expect(input).toHaveAccessibleDescription(
      'The kitchen closes at ten'
    );
    await userEvent.click(canvas.getByRole('button', { name: 'Book' }));
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(input).toHaveAccessibleDescription('Pick a time');
    await expect(input).toHaveFocus();
  },
};

/** `disabled` disables the input and leaves the field out of the submitted values. */
export const Disabled: Story = {
  render: () => <BookForm disabled at={new Date(2026, 5, 16, 19, 30)} />,
};
