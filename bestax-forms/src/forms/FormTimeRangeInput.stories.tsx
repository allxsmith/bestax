import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { z } from 'zod';
import { Form } from './Form';
import { FormSubmit } from './FormSubmit';
import { FormTimeRangeInput } from './FormTimeRangeInput';
import { useForm } from './useForm';

const meta: Meta<typeof FormTimeRangeInput> = {
  title: 'Forms/FormTimeRangeInput',
  component: FormTimeRangeInput,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'A `TimeRangeInput` bound to a field of a form, which holds the two times as a pair of `Date`s, start first. It takes every prop `TimeRangeInput` takes, less `value` and `defaultValue`, which the form holds, and shows the field’s error, or one time’s, as its own `color` and `message`.',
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
    min: { control: false, description: 'The earliest time either end takes' },
    max: { control: false, description: 'The latest time either end takes' },
    format: { control: 'text', description: 'How the times are written' },
    allowOvernight: {
      control: 'boolean',
      description: 'Lets the end come before the start, over midnight',
    },
  },
};
export default meta;

type Story = StoryObj<typeof FormTimeRangeInput>;

const schema = z.object({
  hours: z.tuple(
    [z.date('Pick an opening time'), z.date('Pick a closing time')],
    'Pick your hours'
  ),
});

function HoursForm(props: { disabled?: boolean; hours?: [Date, Date] }) {
  const form = useForm({ schema, defaultValues: { hours: props.hours } });
  return (
    <Form form={form} aria-label="Shop" onSubmit={() => {}}>
      <FormTimeRangeInput
        name="hours"
        control={form.control}
        label="Opening hours"
        message="The same on every weekday"
        openOnFocus={false}
        disabled={props.disabled}
      />
      <FormSubmit>Save</FormSubmit>
    </Form>
  );
}

const open: [Date, Date] = [
  new Date(2026, 5, 16, 9, 0),
  new Date(2026, 5, 16, 17, 30),
];

/** The form holds a pair, the start first. */
export const Default: Story = {
  render: () => <HoursForm hours={open} />,
};

/** A field starts empty, and a failed submit shows the error in place of the help text and moves focus to the start input. */
export const ErrorAfterSubmit: Story = {
  render: () => <HoursForm />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const hours = canvas.getByRole('group', { name: 'Opening hours' });
    const start = canvas.getByRole('combobox', { name: 'Start time' });
    await expect(hours).toHaveAccessibleDescription(
      'The same on every weekday'
    );
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    await expect(start).toHaveAttribute('aria-invalid', 'true');
    await expect(hours).toHaveAccessibleDescription('Pick your hours');
    await expect(start).toHaveFocus();
  },
};

/** `disabled` disables both inputs and leaves the field out of the submitted values. */
export const Disabled: Story = {
  render: () => <HoursForm disabled hours={open} />,
};
