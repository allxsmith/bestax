import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { z } from 'zod';
import { Form } from './Form';
import { FormTextArea } from './FormTextArea';
import { FormSubmit } from './FormSubmit';
import { useForm } from './useForm';

const meta: Meta<typeof FormTextArea> = {
  title: 'Forms/FormTextArea',
  component: FormTextArea,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'A `TextArea` bound to a field of a form. It takes every prop `TextArea` takes, less `value` and `defaultValue`, which the form holds, and shows the field’s error as its own `color` and `message`.',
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
    rows: { control: 'number', description: 'How many lines tall it is' },
  },
};
export default meta;

type Story = StoryObj<typeof FormTextArea>;

const schema = z.object({
  feedback: z
    .string()
    .min(10, 'Tell us a little more')
    .max(280, 'Keep it under 280 characters'),
});

function FeedbackForm(props: { disabled?: boolean; text?: string }) {
  const form = useForm({
    schema,
    defaultValues: { feedback: props.text ?? '' },
  });
  return (
    <Form form={form} aria-label="Send feedback" onSubmit={() => {}}>
      <FormTextArea
        name="feedback"
        control={form.control}
        label="Feedback"
        message="Up to 280 characters"
        rows={4}
        disabled={props.disabled}
      />
      <FormSubmit>Send</FormSubmit>
    </Form>
  );
}

/** A text area whose length a zod schema checks. */
export const Default: Story = {
  render: () => <FeedbackForm />,
};

/** A failed submit shows the error in place of the help text, and moves focus to the text area. */
export const ErrorAfterSubmit: Story = {
  render: () => <FeedbackForm />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const area = canvas.getByLabelText('Feedback');
    await userEvent.type(area, 'Nice');
    await userEvent.click(canvas.getByRole('button', { name: 'Send' }));
    await expect(area).toHaveAttribute('aria-invalid', 'true');
    await expect(area).toHaveAccessibleDescription('Tell us a little more');
    await expect(area).toHaveFocus();
  },
};

/** `disabled` disables the text area and leaves the field out of the submitted values. */
export const Disabled: Story = {
  render: () => <FeedbackForm disabled text="Sent last week." />,
};
