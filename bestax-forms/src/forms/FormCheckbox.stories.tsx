import { Field } from '@allxsmith/bestax-bulma';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { z } from 'zod';
import { Form } from './Form';
import { FormCheckbox } from './FormCheckbox';
import { FormSubmit } from './FormSubmit';
import { useForm } from './useForm';

const meta: Meta<typeof FormCheckbox> = {
  title: 'Forms/FormCheckbox',
  component: FormCheckbox,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'A `Checkbox` bound to a field of a form. The form holds a boolean, and the field’s error shows under the box, which it describes.',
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
    message: {
      control: 'text',
      description: 'Help text, shown while the field has no error',
    },
    messageColor: {
      control: 'text',
      description: 'Bulma color for the help text',
    },
    children: { control: 'text', description: 'The checkbox’s label' },
    color: { control: 'text', description: 'The checkbox’s color' },
    value: {
      control: 'text',
      description:
        'What a native post sends for a checked box. The form never reads it',
    },
  },
};
export default meta;

type Story = StoryObj<typeof FormCheckbox>;

const schema = z.object({
  terms: z.boolean().refine(agreed => agreed, 'Accept the terms to go on'),
});

function JoinForm(props: { disabled?: boolean }) {
  const form = useForm({ schema, defaultValues: { terms: false } });
  return (
    <Form form={form} aria-label="Join" onSubmit={() => {}}>
      <Field>
        <FormCheckbox
          name="terms"
          control={form.control}
          message="They changed in May"
          {...props}
        >
          I accept the terms
        </FormCheckbox>
      </Field>
      <FormSubmit>Join</FormSubmit>
    </Form>
  );
}

/** A box that has to be checked, with help text under it. Submit it unchecked to see the error. */
export const Default: Story = {
  render: () => <JoinForm />,
};

/** A failed submit shows the field’s error in place of its help text, and moves focus to it. */
export const ErrorAfterSubmit: Story = {
  render: () => <JoinForm />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const control = canvas.getByLabelText('I accept the terms');
    await expect(control).toHaveAccessibleDescription('They changed in May');
    await userEvent.click(canvas.getByRole('button', { name: 'Join' }));
    await expect(control).toHaveAttribute('aria-invalid', 'true');
    await expect(control).toHaveAccessibleDescription(
      'Accept the terms to go on'
    );
    await expect(control).toHaveFocus();
  },
};

/** `disabled` disables the control and leaves the field out of the submitted values. */
export const Disabled: Story = {
  render: () => <JoinForm disabled />,
};
