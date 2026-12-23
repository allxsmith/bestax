import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  Checkbox,
  Checkboxes,
  Fieldset,
  Input,
  Numberinput,
} from '@allxsmith/bestax-bulma';
import type { UseFormReturn } from 'react-hook-form';
import { z } from 'zod';
import { Form } from '../Form';
import { FormField } from '../FormField';
import { useForm } from '../useForm';
import type { UseFormFieldReturn } from '../useFormField';

const schema = z.object({
  email: z.email('Enter an email address'),
  seats: z.number().min(1, 'Book at least one seat'),
});
type Values = z.infer<typeof schema>;

let form!: UseFormReturn<Values, unknown, Values>;
let seen!: UseFormFieldReturn<Values, 'email'>;
const expose = {
  form: (value: typeof form) => {
    form = value;
  },
  seen: (value: typeof seen) => {
    seen = value;
  },
};

function Booking({
  defaults = { email: '', seats: 0 },
  disabled,
}: {
  defaults?: Values;
  disabled?: boolean;
}) {
  const form = useForm({ schema, defaultValues: defaults, mode: 'onBlur' });
  expose.form(form);
  return (
    <Form form={form} onSubmit={() => {}}>
      <FormField
        name="email"
        control={form.control}
        disabled={disabled}
        render={props => {
          expose.seen(props);
          return (
            <Input
              label="Email"
              message="We only use it for the receipt"
              color="info"
              {...props.field}
            />
          );
        }}
      />
      <FormField
        name="seats"
        control={form.control}
        render={({ field }) => <Numberinput label="Seats" {...field} />}
      />
      <button type="submit">Book</button>
    </Form>
  );
}

describe('FormField', () => {
  it("hands render React Hook Form's field, with no error props at rest", () => {
    render(<Booking defaults={{ email: 'a@b.co', seats: 2 }} />);
    expect(Object.keys(seen.field).sort()).toEqual([
      'name',
      'onBlur',
      'onChange',
      'ref',
      'value',
    ]);
    expect(seen.field.name).toBe('email');
    expect(seen.field.value).toBe('a@b.co');
    expect(seen.fieldState.invalid).toBe(false);
    expect(seen.formState.isSubmitted).toBe(false);
    const input = screen.getByLabelText('Email');
    expect(input).toHaveValue('a@b.co');
    expect(input).toHaveAttribute('name', 'email');
    expect(input).not.toHaveAttribute('aria-invalid');
    // The caller's own help text and color show while there's no error.
    expect(input).toHaveClass('is-info');
    expect(input).toHaveAccessibleDescription('We only use it for the receipt');
  });

  it('binds a control whose onChange passes an event', async () => {
    render(<Booking />);
    await userEvent.type(screen.getByLabelText('Email'), 'a@b.co');
    expect(form.getValues('email')).toBe('a@b.co');
    expect(screen.getByLabelText('Email')).toHaveValue('a@b.co');
  });

  it('binds a control whose onChange passes the value', async () => {
    render(<Booking defaults={{ email: '', seats: 2 }} />);
    await userEvent.click(
      screen.getByRole('button', { name: 'Increase value' })
    );
    expect(form.getValues('seats')).toBe(3);
    expect(screen.getByLabelText('Seats')).toHaveValue(3);
  });

  it("shows the field's error on the control, and takes it away again", async () => {
    render(<Booking />);
    const input = screen.getByLabelText('Email');
    await userEvent.type(input, 'nope');
    await userEvent.tab();
    expect(seen.field.color).toBe('danger');
    expect(seen.field['aria-invalid']).toBe(true);
    expect(seen.field.message).toBe('Enter an email address');
    expect(seen.field.messageColor).toBe('danger');
    expect(seen.fieldState.error?.message).toBe('Enter an email address');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveClass('is-danger');
    expect(input).not.toHaveClass('is-info');
    // The error is the control's description, which a screen reader reads
    // with its name when it takes focus.
    expect(input).toHaveAccessibleDescription('Enter an email address');
    expect(screen.getByText('Enter an email address')).toHaveClass(
      'help',
      'is-danger'
    );
    expect(
      screen.queryByText('We only use it for the receipt')
    ).not.toBeInTheDocument();

    await userEvent.clear(input);
    await userEvent.type(input, 'a@b.co');
    await userEvent.tab();
    expect(seen.field).not.toHaveProperty('color');
    expect(seen.field).not.toHaveProperty('message');
    expect(seen.field).not.toHaveProperty('messageColor');
    expect(seen.field).not.toHaveProperty('aria-invalid');
    expect(input).not.toHaveAttribute('aria-invalid');
    expect(input).toHaveClass('is-info');
    expect(input).toHaveAccessibleDescription('We only use it for the receipt');
  });

  it('focuses the first field with an error after a failed submit', async () => {
    render(<Booking defaults={{ email: 'a@b.co', seats: 0 }} />);
    await userEvent.click(screen.getByRole('button', { name: 'Book' }));
    const seats = screen.getByLabelText('Seats');
    expect(seats).toHaveFocus();
    expect(seats).toHaveAttribute('aria-invalid', 'true');
    expect(seats).toHaveAccessibleDescription('Book at least one seat');
  });

  it('passes disabled to the control', () => {
    render(<Booking disabled />);
    expect(seen.field.disabled).toBe(true);
    expect(screen.getByLabelText('Email')).toBeDisabled();
  });

  it('finds the form from context, with no control', async () => {
    function Host() {
      const local = useForm({ schema, defaultValues: { email: '', seats: 1 } });
      expose.form(local);
      return (
        <Form form={local} onSubmit={() => {}}>
          <FormField
            name="email"
            render={({ field }) => <Input label="Email" {...field} />}
          />
        </Form>
      );
    }
    render(<Host />);
    await userEvent.type(screen.getByLabelText('Email'), 'x');
    expect(form.getValues('email')).toBe('x');
  });

  it('works outside a Form when given the control', async () => {
    function Host() {
      const local = useForm({ schema, defaultValues: { email: '', seats: 1 } });
      expose.form(local);
      return (
        <FormField
          name="email"
          control={local.control}
          render={({ field }) => <Input label="Email" {...field} />}
        />
      );
    }
    render(<Host />);
    await userEvent.type(screen.getByLabelText('Email'), 'x');
    expect(form.getValues('email')).toBe('x');
  });

  it('says what is missing with neither a Form nor a control', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() =>
      render(
        <FormField
          name="email"
          render={({ field }) => <Input label="Email" {...field} />}
        />
      )
    ).toThrow(
      'bestax-forms: the field "email" has no form. Render it inside a ' +
        "<Form>, or pass it the form's `control`."
    );
    error.mockRestore();
  });

  it("validates with React Hook Form's rules when there's no schema", async () => {
    function Host() {
      const local = useForm({ defaultValues: { code: '' } });
      return (
        <Form form={local} onSubmit={() => {}}>
          <FormField
            name="code"
            control={local.control}
            rules={{ required: 'Enter the code' }}
            render={({ field }) => <Input label="Code" {...field} />}
          />
          <button type="submit">Go</button>
        </Form>
      );
    }
    render(<Host />);
    await userEvent.click(screen.getByRole('button', { name: 'Go' }));
    const code = screen.getByLabelText('Code');
    expect(code).toHaveAttribute('aria-invalid', 'true');
    expect(code).toHaveAccessibleDescription('Enter the code');
  });

  it('keeps the help text for an error that has no message', async () => {
    function Host() {
      const local = useForm({ defaultValues: { code: '' } });
      return (
        <Form form={local} onSubmit={() => {}}>
          <FormField
            name="code"
            control={local.control}
            rules={{ required: true }}
            render={({ field }) => (
              <Input label="Code" message="As printed" {...field} />
            )}
          />
          <button type="submit">Go</button>
        </Form>
      );
    }
    render(<Host />);
    await userEvent.click(screen.getByRole('button', { name: 'Go' }));
    const code = screen.getByLabelText('Code');
    expect(code).toHaveAttribute('aria-invalid', 'true');
    expect(code).toHaveClass('is-danger');
    expect(code).toHaveAccessibleDescription('As printed');
    expect(screen.getByText('As printed')).not.toHaveClass('is-danger');
  });

  it("shows an item's error on the control that holds the whole list", async () => {
    const tagged = z.object({
      tags: z.array(z.string().min(2, 'A tag needs two letters')),
    });
    function Host() {
      const local = useForm({
        schema: tagged,
        defaultValues: { tags: ['ok', 'x'] },
      });
      return (
        <Form form={local} onSubmit={() => {}}>
          <FormField
            name="tags"
            control={local.control}
            render={({ field }) => (
              <Input
                label="Tags"
                {...field}
                value={field.value.join(',')}
                onChange={event =>
                  field.onChange(event.target.value.split(','))
                }
              />
            )}
          />
          <button type="submit">Go</button>
        </Form>
      );
    }
    render(<Host />);
    await userEvent.click(screen.getByRole('button', { name: 'Go' }));
    const tags = screen.getByLabelText('Tags');
    expect(tags).toHaveAttribute('aria-invalid', 'true');
    expect(tags).toHaveAccessibleDescription('A tag needs two letters');
  });

  it('shows an error set from outside, such as one from the server', async () => {
    render(<Booking defaults={{ email: 'a@b.co', seats: 1 }} />);
    act(() => form.setError('email', { message: 'Already registered' }));
    expect(screen.getByLabelText('Email')).toHaveAccessibleDescription(
      'Already registered'
    );
  });

  describe('in a disabled Fieldset', () => {
    const onSubmit = vi.fn();
    beforeEach(() => onSubmit.mockClear());

    function Company({
      fieldset,
      disabled,
    }: {
      fieldset: boolean;
      disabled?: boolean;
    }) {
      const form = useForm({ defaultValues: { vat: '', note: 'kept' } });
      return (
        <Form form={form} onSubmit={values => onSubmit(values)}>
          <Fieldset legend="Company" disabled={fieldset}>
            <FormField
              name="vat"
              control={form.control}
              rules={{ required: 'Enter it' }}
              disabled={disabled}
              render={({ field }) => <Input label="VAT number" {...field} />}
            />
          </Fieldset>
          <button type="submit">Save</button>
        </Form>
      );
    }

    it("doesn't validate or submit a field its Fieldset disables", async () => {
      render(<Company fieldset />);
      expect(screen.getByLabelText('VAT number')).toBeDisabled();
      await userEvent.click(screen.getByRole('button', { name: 'Save' }));
      expect(onSubmit).toHaveBeenCalledWith({ vat: undefined, note: 'kept' });
    });

    it('validates it once the Fieldset is enabled', async () => {
      render(<Company fieldset={false} />);
      await userEvent.click(screen.getByRole('button', { name: 'Save' }));
      expect(onSubmit).not.toHaveBeenCalled();
      expect(screen.getByLabelText('VAT number')).toHaveAccessibleDescription(
        'Enter it'
      );
    });

    it("lets the Fieldset win over a `disabled={false}` of the field's own, as the browser does", async () => {
      render(<Company fieldset disabled={false} />);
      // Nobody can edit it, so the form doesn't hold it to its rules.
      expect(screen.getByLabelText('VAT number')).toBeDisabled();
      await userEvent.click(screen.getByRole('button', { name: 'Save' }));
      expect(onSubmit).toHaveBeenCalledWith({ vat: undefined, note: 'kept' });
    });

    it("keeps the field's own `disabled` outside a disabled Fieldset", async () => {
      render(<Company fieldset={false} disabled />);
      expect(screen.getByLabelText('VAT number')).toBeDisabled();
      await userEvent.click(screen.getByRole('button', { name: 'Save' }));
      expect(onSubmit).toHaveBeenCalledWith({ vat: undefined, note: 'kept' });
    });

    // React Hook Form skips a disabled field's `rules`, not the schema.
    it('leaves a schema to check a disabled field as it stands', async () => {
      function WithSchema() {
        const form = useForm({
          schema: z.object({ vat: z.string().min(1, 'Enter it') }),
          defaultValues: { vat: '' },
        });
        return (
          <Form form={form} onSubmit={values => onSubmit(values)}>
            <Fieldset legend="Company" disabled>
              <FormField
                name="vat"
                control={form.control}
                render={({ field }) => <Input label="VAT number" {...field} />}
              />
            </Fieldset>
            <button type="submit">Save</button>
          </Form>
        );
      }
      render(<WithSchema />);
      await userEvent.click(screen.getByRole('button', { name: 'Save' }));
      expect(onSubmit).not.toHaveBeenCalled();
    });
  });

  // Checkboxes has no `color` prop, so `color` there is the text color
  // helper. The FormField page says to take it out of the spread.
  describe('a control with no color prop', () => {
    function Toppings({ keepColor }: { keepColor: boolean }) {
      const form = useForm({ defaultValues: { toppings: [] as string[] } });
      return (
        <Form form={form} onSubmit={() => {}}>
          <FormField
            name="toppings"
            control={form.control}
            rules={{ required: 'Pick at least one' }}
            render={({ field: { color, ...field } }) => (
              <Checkboxes
                label="Toppings"
                {...field}
                {...(keepColor ? { color } : {})}
              >
                <Checkbox value="cheese">Cheese</Checkbox>
              </Checkboxes>
            )}
          />
          <button type="submit">Save</button>
        </Form>
      );
    }

    it.each([
      ['turns the text red with the plain spread', true],
      ['keeps the text as it is with color taken out', false],
    ])('%s, and the message is red either way', async (_, keepColor) => {
      render(<Toppings keepColor={keepColor} />);
      await userEvent.click(screen.getByRole('button', { name: 'Save' }));
      const group = screen.getByRole('group', { name: 'Toppings' });
      expect(group.classList.contains('has-text-danger')).toBe(keepColor);
      expect(group).toHaveAttribute('aria-invalid', 'true');
      expect(screen.getByText('Pick at least one')).toHaveClass('is-danger');
    });
  });
});
