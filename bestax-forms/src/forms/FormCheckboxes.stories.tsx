import { Checkbox, CheckboxCard } from '@allxsmith/bestax-bulma';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { z } from 'zod';
import { Form } from './Form';
import { FormCheckboxes } from './FormCheckboxes';
import { FormSubmit } from './FormSubmit';
import { useForm } from './useForm';

const meta: Meta<typeof FormCheckboxes> = {
  title: 'Forms/FormCheckboxes',
  component: FormCheckboxes,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'A `Checkboxes` group bound to a field of a form. The form holds an array of the checked values, and the field’s error shows as the group’s `message`.',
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
    label: { control: 'text', description: 'The field’s label' },
    messageColor: {
      control: 'text',
      description: 'Bulma color for the help text',
    },
    children: {
      control: false,
      description: '`Checkbox`es or `CheckboxCard`s, each with a `value`',
    },
    as: {
      control: 'text',
      description: '`fieldset` renders a native `<fieldset>`',
    },
  },
};
export default meta;

type Story = StoryObj<typeof FormCheckboxes>;

const schema = z.object({
  topics: z.array(z.string()).min(1, 'Pick at least one topic'),
});

function TopicsForm(props: { disabled?: boolean }) {
  const form = useForm({ schema, defaultValues: { topics: [] } });
  return (
    <Form form={form} aria-label="Topics" onSubmit={() => {}}>
      <FormCheckboxes
        name="topics"
        control={form.control}
        label="Topics"
        message="You can change these"
        {...props}
      >
        <Checkbox value="releases">Releases</Checkbox>
        <Checkbox value="guides">Guides</Checkbox>
        <Checkbox value="events">Events</Checkbox>
      </FormCheckboxes>
      <FormSubmit>Save</FormSubmit>
    </Form>
  );
}

/** Three boxes that fill one array. Submit it with nothing checked to see the error. */
export const Default: Story = {
  render: () => <TopicsForm />,
};

/** A failed submit shows the error under the group, and moves focus to its first box. */
export const ErrorAfterSubmit: Story = {
  render: () => <TopicsForm />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const control = canvas.getByRole('group', { name: 'Topics' });
    await expect(control).toHaveAccessibleDescription('You can change these');
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    await expect(control).toHaveAttribute('aria-invalid', 'true');
    await expect(control).toHaveAccessibleDescription(
      'Pick at least one topic'
    );
    await expect(canvas.getByLabelText('Releases')).toHaveFocus();
  },
};

function ExtrasForm() {
  const form = useForm({ defaultValues: { extras: ['backups'] } });
  return (
    <Form form={form} aria-label="Extras" onSubmit={() => {}}>
      <FormCheckboxes name="extras" control={form.control} label="Add-ons">
        <CheckboxCard
          value="backups"
          title="Daily backups"
          description="Kept for 30 days."
        />
        <CheckboxCard
          value="domain"
          title="Custom domain"
          description="Bring your own."
        />
      </FormCheckboxes>
      <FormSubmit>Order</FormSubmit>
    </Form>
  );
}

/** `CheckboxCard`s go in the group as `Checkbox`es do. */
export const Cards: Story = {
  render: () => <ExtrasForm />,
};

/** `disabled` disables the control and leaves the field out of the submitted values. */
export const Disabled: Story = {
  render: () => <TopicsForm disabled />,
};
