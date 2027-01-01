import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import {
  Block,
  Field,
  InputBase,
  Paragraph,
  SegmentedControl,
} from '@allxsmith/bestax-bulma';
import { z } from 'zod';
import { Form } from './Form';
import { FormField } from './FormField';
import { FormSubmit } from './FormSubmit';
import { useForm } from './useForm';

const meta: Meta<typeof FormField> = {
  title: 'Forms/FormField',
  component: FormField,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Binds one field of a form to a control of your own, or another library’s. A bestax form control takes the field through its `bind` prop instead. `render` gets `field`: the value, the change and blur handlers, the ref, and the field’s error as `color="danger"`, `aria-invalid` and `message` while there is one.',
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
        'The form’s `control`: types `name` and the value, and is needed outside a `Form`',
    },
    render: {
      control: false,
      description:
        'Renders the control from `field`, `fieldState` and `formState`',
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
  },
};
export default meta;

type Story = StoryObj<typeof FormField>;

const booking = z.object({
  view: z.enum(['garden', 'sea'], 'Pick a view'),
});

function ViewForm() {
  const form = useForm({
    schema: booking,
    defaultValues: { view: undefined },
  });
  const [saved, setSaved] = useState('');
  return (
    <Form
      form={form}
      aria-label="Room"
      onSubmit={values => setSaved(`Booked a ${values.view} view`)}
    >
      <FormField
        name="view"
        control={form.control}
        render={({ field: { value, onChange, onBlur, ref, message } }) => (
          <Block>
            <SegmentedControl
              ref={ref}
              aria-label="View"
              aria-describedby={message ? 'view-error' : undefined}
              value={value ?? null}
              onChange={onChange}
              onBlur={onBlur}
            >
              <SegmentedControl.Segment value="garden">
                Garden
              </SegmentedControl.Segment>
              <SegmentedControl.Segment value="sea">
                Sea
              </SegmentedControl.Segment>
            </SegmentedControl>
            <Paragraph id="view-error" textColor="danger">
              {message}
            </Paragraph>
          </Block>
        )}
      />
      <FormSubmit>Book</FormSubmit>
      <Paragraph mt="3" role="status">
        {saved}
      </Paragraph>
    </Form>
  );
}

/** A `SegmentedControl`, which has a value but shows no error of its own. Submit with nothing picked to see the one `render` draws. */
export const Default: Story = {
  render: () => <ViewForm />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Book' }));
    await expect(
      await canvas.findByRole('radiogroup', { name: 'View' })
    ).toHaveAccessibleDescription('Pick a view');
    await userEvent.click(canvas.getByRole('radio', { name: 'Sea' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Book' }));
    await expect(await canvas.findByText('Booked a sea view')).toBeVisible();
  },
};

function RulesForm() {
  const form = useForm({ defaultValues: { code: '' } });
  return (
    <Form form={form} aria-label="Discount" onSubmit={() => {}}>
      <FormField
        name="code"
        control={form.control}
        rules={{
          required: 'Enter the code',
          pattern: { value: /^[A-Z]{4}\d{2}$/, message: 'Like SAVE10' },
        }}
        render={({ field: { message, messageColor, ...field } }) => (
          <Field label="Discount code">
            <InputBase
              aria-describedby={message ? 'code-error' : undefined}
              {...field}
            />
            {message && (
              <Paragraph id="code-error" textColor={messageColor}>
                {message}
              </Paragraph>
            )}
          </Field>
        )}
      />
      <FormSubmit>Apply</FormSubmit>
    </Form>
  );
}

/** A bare `InputBase`, with React Hook Form’s own `rules` in place of a schema. */
export const Rules: Story = {
  render: () => <RulesForm />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Apply' }));
    await expect(
      await canvas.findByLabelText('Discount code')
    ).toHaveAccessibleDescription('Enter the code');
  },
};
