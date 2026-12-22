import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { z } from 'zod';
import { Form } from './Form';
import { FormRate } from './FormRate';
import { FormSubmit } from './FormSubmit';
import { useForm } from './useForm';

const meta: Meta<typeof FormRate> = {
  title: 'Forms/FormRate',
  component: FormRate,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'A `Rate` bound to a field of a form, which holds a number. It takes every prop `Rate` takes, less `value` and `defaultValue`, which the form holds, and shows the field’s error as its own `color` and `message`.',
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
    max: { control: 'number', description: 'How many stars there are' },
    precision: {
      control: 'number',
      description: 'The step of a rating, `0.5` for half stars',
    },
  },
};
export default meta;

type Story = StoryObj<typeof FormRate>;

const schema = z.object({
  overall: z.number().min(1, 'Pick a rating'),
  service: z.number(),
});

function ReviewForm(props: { disabled?: boolean; overall?: number }) {
  const form = useForm({
    schema,
    defaultValues: { overall: props.overall ?? 0, service: 3.5 },
  });
  return (
    <Form form={form} aria-label="Review" onSubmit={() => {}}>
      <FormRate
        name="overall"
        control={form.control}
        label="Overall"
        message="Pick the same star again to take it back"
        disabled={props.disabled}
      />
      <FormRate
        name="service"
        control={form.control}
        label="Service"
        precision={0.5}
        showScore
        disabled={props.disabled}
      />
      <FormSubmit>Send</FormSubmit>
    </Form>
  );
}

/** No stars is 0, so a rating that has to be given is `z.number().min(1)`. */
export const Default: Story = {
  render: () => <ReviewForm />,
};

/** A failed submit turns the stars red, shows the error in place of the help text, and moves focus to the group. */
export const ErrorAfterSubmit: Story = {
  render: () => <ReviewForm />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const overall = canvas.getByRole('radiogroup', { name: 'Overall' });
    await expect(overall).toHaveAccessibleDescription(
      'Pick the same star again to take it back'
    );
    await userEvent.click(canvas.getByRole('button', { name: 'Send' }));
    await expect(overall).toHaveAttribute('aria-invalid', 'true');
    await expect(overall).toHaveAccessibleDescription('Pick a rating');
    await expect(overall).toHaveFocus();
  },
};

/** `disabled` disables the rating and leaves the field out of the submitted values. */
export const Disabled: Story = {
  render: () => <ReviewForm disabled overall={4} />,
};
