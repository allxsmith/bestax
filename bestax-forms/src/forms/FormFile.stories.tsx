import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { z } from 'zod';
import { Button, Buttons } from '@allxsmith/bestax-bulma';
import { Form } from './Form';
import { FormFile } from './FormFile';
import { FormSubmit } from './FormSubmit';
import { useForm } from './useForm';

const meta: Meta<typeof FormFile> = {
  title: 'Forms/FormFile',
  component: FormFile,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'A `File` bound to a field of a form, which holds the picked files as an array. It takes every prop `File` takes, less `value` and `defaultValue`, which a file input can’t have, and shows the field’s error as its own `color` and `message`.',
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
    accept: { control: 'text', description: 'The file types it offers' },
    multiple: { control: 'boolean', description: 'Takes several files' },
    hasName: {
      control: 'boolean',
      description: 'Shows what was picked beside the button',
    },
  },
};
export default meta;

type Story = StoryObj<typeof FormFile>;

const schema = z.object({
  cv: z.array(z.file()).min(1, 'Attach your CV'),
});

function ApplyForm(props: { disabled?: boolean; cv?: File[] }) {
  const form = useForm({ schema, defaultValues: { cv: props.cv ?? [] } });
  return (
    <Form form={form} aria-label="Apply" onSubmit={() => {}}>
      <FormFile
        name="cv"
        control={form.control}
        label="CV"
        accept=".pdf"
        hasName
        message="A PDF"
        disabled={props.disabled}
      />
      <Buttons>
        <FormSubmit>Apply</FormSubmit>
        <Button type="button" onClick={() => form.reset()}>
          Start over
        </Button>
      </Buttons>
    </Form>
  );
}

/** The form holds a `File[]`, with one file picked or several. */
export const Default: Story = {
  render: () => <ApplyForm />,
};

/** A failed submit shows the error in place of the help text, and moves focus to the input. */
export const ErrorAfterSubmit: Story = {
  render: () => <ApplyForm />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const cv = canvas.getByLabelText('CV');
    await expect(cv).toHaveAccessibleDescription('A PDF');
    await userEvent.click(canvas.getByRole('button', { name: 'Apply' }));
    await expect(cv).toHaveAttribute('aria-invalid', 'true');
    await expect(cv).toHaveAccessibleDescription('Attach your CV');
    await expect(cv).toHaveFocus();
  },
};

/** `form.reset()` empties the input and its name area. */
export const Reset: Story = {
  render: () => <ApplyForm />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.upload(
      canvas.getByLabelText('CV'),
      new File(['cv'], 'ada.pdf', { type: 'application/pdf' })
    );
    await expect(canvas.getByText('ada.pdf')).toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: 'Start over' }));
    await expect(canvas.queryByText('ada.pdf')).not.toBeInTheDocument();
    await expect(
      canvas.getByLabelText<HTMLInputElement>('CV').files
    ).toHaveLength(0);
  },
};

/** `disabled` disables the input and leaves the field out of the submitted values. The schema still checks it, so the form holds a file. */
export const Disabled: Story = {
  render: () => <ApplyForm disabled cv={[new File(['cv'], 'ada.pdf')]} />,
};
