import React, { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ColorPicker } from '@allxsmith/bestax-bulma';
import type { UseFormReturn } from 'react-hook-form';
import { z } from 'zod';
import { Form } from '../Form';
import { useForm } from '../useForm';
import { errorMessage, useFormField } from '../useFormField';
import { FormInput, FormNumberinput } from './fixtures';

const schema = z.object({
  email: z.email('Enter an email address'),
  seats: z.number().min(1, 'Book at least one seat'),
});
type Values = z.infer<typeof schema>;

let form!: UseFormReturn<Values, unknown, Values>;
const expose = (value: typeof form) => {
  form = value;
};

function Host({ children }: { children: React.ReactNode }) {
  const form = useForm({
    schema,
    defaultValues: { email: '', seats: 0 },
    mode: 'onChange',
  });
  expose(form);
  return (
    <Form form={form} onSubmit={() => {}}>
      {children}
      <button type="submit">Book</button>
    </Form>
  );
}

describe('useFormField, through a bound control', () => {
  it("passes the control's own props through", () => {
    render(
      <Host>
        <FormInput
          name="email"
          label="Email"
          placeholder="you@example.com"
          message="For the receipt"
          color="info"
          isRounded
        />
      </Host>
    );
    const input = screen.getByLabelText('Email');
    expect(input).toHaveAttribute('placeholder', 'you@example.com');
    expect(input).toHaveAttribute('name', 'email');
    expect(input).toHaveClass('is-info', 'is-rounded');
    expect(input).toHaveAccessibleDescription('For the receipt');
  });

  it("puts the error in place of the caller's message and color", async () => {
    render(
      <Host>
        <FormInput
          name="email"
          label="Email"
          message="For the receipt"
          messageColor="info"
          color="info"
        />
      </Host>
    );
    const input = screen.getByLabelText('Email');
    await userEvent.type(input, 'no');
    expect(input).toHaveClass('is-danger');
    expect(input).not.toHaveClass('is-info');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Enter an email address');
    expect(screen.getByText('Enter an email address')).toHaveClass('is-danger');
    await userEvent.clear(input);
    await userEvent.type(input, 'a@b.co');
    expect(input).toHaveClass('is-info');
    expect(input).toHaveAccessibleDescription('For the receipt');
    expect(screen.getByText('For the receipt')).toHaveClass('is-info');
  });

  it("doesn't let the caller's own red mark a valid field invalid", async () => {
    render(
      <Host>
        <FormInput
          name="email"
          label="Email"
          message="Can't be changed later"
          color="danger"
        />
        <FormInput
          name="email"
          label="Again"
          message="Can't be changed later"
          messageColor="danger"
          aria-invalid="true"
        />
        <FormNumberinput
          name="seats"
          label="Seats"
          message="Non-refundable"
          inputColor="danger"
        />
      </Host>
    );
    const input = screen.getByLabelText('Email');
    expect(input).toHaveAttribute('aria-invalid', 'false');
    // The caller's own still wins.
    expect(screen.getByLabelText('Again')).toHaveAttribute(
      'aria-invalid',
      'true'
    );
    expect(screen.getByLabelText('Seats')).toHaveAttribute(
      'aria-invalid',
      'false'
    );
    // An error still marks it.
    await userEvent.type(input, 'no');
    expect(input).toHaveAttribute('aria-invalid', 'true');
  });

  it("runs the caller's onChange and onBlur before the form's", async () => {
    const order: string[] = [];
    const onChange = vi.fn((event: React.ChangeEvent<HTMLInputElement>) => {
      order.push(`change ${event.target.value} ${form.getValues('email')}`);
    });
    const onBlur = vi.fn(() => {
      order.push(`blur ${form.getFieldState('email').isTouched}`);
    });
    render(
      <Host>
        <FormInput
          name="email"
          label="Email"
          onChange={onChange}
          onBlur={onBlur}
        />
      </Host>
    );
    await userEvent.type(screen.getByLabelText('Email'), 'a');
    await userEvent.tab();
    // Each ran while the form still held the state from before the event.
    expect(order).toEqual(['change a ', 'blur false']);
    expect(form.getValues('email')).toBe('a');
    expect(form.getFieldState('email').isTouched).toBe(true);
  });

  it("runs a value-style control's onChange with the value", async () => {
    const onChange = vi.fn();
    render(
      <Host>
        <FormNumberinput name="seats" label="Seats" onChange={onChange} />
      </Host>
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'Increase value' })
    );
    expect(onChange).toHaveBeenCalledWith(1);
    expect(form.getValues('seats')).toBe(1);
  });

  it("gives the element to the caller's ref and to the form", async () => {
    const ref = createRef<HTMLInputElement>();
    render(
      <Host>
        <FormInput name="email" label="Email" ref={ref} />
      </Host>
    );
    const input = screen.getByLabelText('Email');
    expect(ref.current).toBe(input);
    // The form focuses the field through its own ref after a failed submit.
    await userEvent.click(screen.getByRole('button', { name: 'Book' }));
    expect(input).toHaveFocus();
  });

  it('focuses inside a control whose ref holds the element around it', async () => {
    const user = userEvent.setup();
    const ref = createRef<HTMLDivElement>();
    function Accent() {
      const { field } = useFormField(
        { name: 'accent', rules: { validate: () => 'Pick a darker one' } },
        { ref }
      );
      // ColorPicker has no `color`.
      const { color: _color, ...picker } = field;
      return <ColorPicker label="Accent" {...picker} />;
    }
    function Probe() {
      const form = useForm({ defaultValues: { accent: '#ff0000' } });
      return (
        <Form form={form} onSubmit={() => {}}>
          <Accent />
          <button type="submit">Save</button>
        </Form>
      );
    }
    render(<Probe />);
    const group = screen.getByRole('group', { name: 'Accent' });
    // The caller's ref gets the element, not what the form focuses through.
    expect(ref.current).toBe(group);
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(group).toHaveAccessibleDescription('Pick a darker one');
    expect(group).not.toHaveFocus();
    expect(group).toContainElement(document.activeElement as HTMLElement);
  });

  it('hands the form a custom element itself, with the methods it has', async () => {
    const user = userEvent.setup();
    const reported: string[] = [];
    const give = (element: HTMLElement | null) => {
      if (!element) return;
      Object.assign(element, {
        setCustomValidity: (message: string) => reported.push(message),
        reportValidity: () => false,
      });
    };
    function Custom() {
      const { field } = useFormField(
        { name: 'custom', rules: { validate: () => 'Not yet' } },
        { ref: give }
      );
      return React.createElement('my-input', { ref: field.ref });
    }
    function Probe() {
      const form = useForm({
        defaultValues: { custom: '' },
        shouldUseNativeValidation: true,
      });
      return (
        <Form form={form} onSubmit={() => {}}>
          <Custom />
          <button type="submit">Save</button>
        </Form>
      );
    }
    render(<Probe />);
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(reported).toContain('Not yet');
  });

  it('takes the control prop outside a Form', async () => {
    function Outside() {
      const form = useForm({ schema, defaultValues: { email: '', seats: 0 } });
      expose(form);
      return <FormInput name="email" control={form.control} label="Email" />;
    }
    render(<Outside />);
    await userEvent.type(screen.getByLabelText('Email'), 'x');
    expect(form.getValues('email')).toBe('x');
  });
});

describe('errorMessage', () => {
  it("is the error's own message", () => {
    expect(errorMessage({ type: 'min', message: 'Too low' })).toBe('Too low');
  });

  it('is undefined for no error, or one with no message anywhere', () => {
    expect(errorMessage(undefined)).toBeUndefined();
    expect(errorMessage(null)).toBeUndefined();
    expect(errorMessage('nope')).toBeUndefined();
    expect(errorMessage({ type: 'required', message: '' })).toBeUndefined();
    expect(errorMessage({ type: 'required' })).toBeUndefined();
    expect(errorMessage([undefined, { type: 'x' }])).toBeUndefined();
  });

  it("is the first message among a list value's item errors", () => {
    expect(
      errorMessage([undefined, { type: 'min', message: 'Too short' }])
    ).toBe('Too short');
  });

  it("is the root message of a list or an object value's error", () => {
    expect(
      errorMessage({ root: { type: 'min', message: 'Pick at least one' } })
    ).toBe('Pick at least one');
    expect(
      errorMessage({ start: { type: 'x', message: 'Pick a start date' } })
    ).toBe('Pick a start date');
  });

  it("never reads the control's element or the list of types", () => {
    const ref = document.createElement('input');
    Object.assign(ref, { message: 'from the element' });
    expect(
      errorMessage({ type: 'required', ref, types: { required: 'x' } })
    ).toBeUndefined();
    // An element nested in a value is not walked either.
    expect(errorMessage({ nested: ref })).toBeUndefined();
    // A value's own fields can be named `ref` or `types`: in a group of
    // nested errors, which has no `type` of its own, they're read.
    expect(
      errorMessage({ ref: { type: 'too_small', message: 'Add a reference' } })
    ).toBe('Add a reference');
    expect(
      errorMessage({ types: { type: 'custom', message: 'Pick a type' } })
    ).toBe('Pick a type');
  });
});
