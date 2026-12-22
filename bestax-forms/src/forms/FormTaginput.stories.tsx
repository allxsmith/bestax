import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { z } from 'zod';
import { Form } from './Form';
import { FormTaginput } from './FormTaginput';
import { FormSubmit } from './FormSubmit';
import { useForm } from './useForm';

const meta: Meta<typeof FormTaginput> = {
  title: 'Forms/FormTaginput',
  component: FormTaginput,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'A `Taginput` bound to a field of a form, which holds the tags as an array. It takes every prop `Taginput` takes, less `value` and `defaultValue`, which the form holds, and shows the field’s error, or one tag’s, as its own `color` and `message`.',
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
    data: { control: 'object', description: 'Suggestions to pick from' },
    maxTags: { control: 'number', description: 'How many tags it takes' },
  },
};
export default meta;

type Story = StoryObj<typeof FormTaginput>;

const schema = z.object({
  topics: z
    .array(z.string().max(12, 'Keep each topic to 12 letters'))
    .min(1, 'Add at least one topic'),
});

function PostForm(props: { disabled?: boolean; topics?: string[] }) {
  const form = useForm({
    schema,
    defaultValues: { topics: props.topics ?? [] },
  });
  return (
    <Form form={form} aria-label="Post" onSubmit={() => {}}>
      <FormTaginput
        name="topics"
        control={form.control}
        label="Topics"
        message="Press Enter after each one"
        disabled={props.disabled}
      />
      <FormSubmit>Publish</FormSubmit>
    </Form>
  );
}

/** The form holds an array of the tags. */
export const Default: Story = {
  render: () => <PostForm topics={['design', 'react']} />,
};

/** A failed submit shows the list’s error in place of the help text, and moves focus to the input. */
export const ErrorAfterSubmit: Story = {
  render: () => <PostForm />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const topics = canvas.getByLabelText('Topics');
    await userEvent.click(canvas.getByRole('button', { name: 'Publish' }));
    await expect(topics).toHaveAttribute('aria-invalid', 'true');
    await expect(topics).toHaveAccessibleDescription('Add at least one topic');
    await expect(topics).toHaveFocus();
  },
};

/** The error of one tag shows on the control as a whole. */
export const ErrorOnOneTag: Story = {
  render: () => <PostForm topics={['design', 'internationalization']} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Publish' }));
    await expect(canvas.getByLabelText('Topics')).toHaveAccessibleDescription(
      'Keep each topic to 12 letters'
    );
  },
};

/** `disabled` disables the input and leaves the field out of the submitted values. */
export const Disabled: Story = {
  render: () => <PostForm disabled topics={['design', 'react']} />,
};
