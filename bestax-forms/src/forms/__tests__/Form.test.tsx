import React, { createRef } from 'react';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConfigProvider, Input } from '@allxsmith/bestax-bulma';
import { useFormContext, type UseFormReturn } from 'react-hook-form';
import { z } from 'zod';
import { Form, type FormProps } from '../Form';
import { FormField } from '../FormField';
import { useForm } from '../useForm';

const schema = z.object({
  email: z.email('Enter an email address'),
  name: z.string().min(1, 'Enter your name'),
});
type Values = z.infer<typeof schema>;

type SignupProps = Partial<
  Omit<FormProps<Values, unknown, Values>, 'form' | 'ref'>
> & {
  defaults?: Values;
  formRef?: React.Ref<HTMLFormElement>;
  expose?: (form: UseFormReturn<Values, unknown, Values>) => void;
  extra?: React.ReactNode;
};

function Signup({
  defaults = { email: '', name: '' },
  onSubmit = () => {},
  formRef,
  expose,
  extra,
  ...props
}: SignupProps) {
  const form = useForm({ schema, defaultValues: defaults });
  expose?.(form);
  return (
    <Form
      form={form}
      onSubmit={onSubmit}
      ref={formRef}
      aria-label="Sign up"
      {...props}
    >
      <FormField
        name="name"
        render={({ field }) => <Input label="Name" {...field} />}
      />
      <FormField
        name="email"
        render={({ field }) => <Input label="Email" {...field} />}
      />
      {extra}
      <button type="submit">Send</button>
    </Form>
  );
}

describe('Form', () => {
  it('renders a form with noValidate and passes other props to it', () => {
    const ref = createRef<HTMLFormElement>();
    render(<Signup formRef={ref} id="signup" data-testid="f" className="x" />);
    const form = screen.getByRole('form', { name: 'Sign up' });
    expect(form.tagName).toBe('FORM');
    expect(form).toHaveAttribute('novalidate');
    expect(form).toHaveAttribute('id', 'signup');
    expect(form).toHaveClass('x');
    expect(ref.current).toBe(form);
  });

  it('lets noValidate be turned off', () => {
    render(<Signup noValidate={false} />);
    expect(screen.getByRole('form')).not.toHaveAttribute('novalidate');
  });

  it('adds no class or style of its own', () => {
    render(<Signup />);
    const form = screen.getByRole('form');
    expect(form).not.toHaveAttribute('class');
    expect(form).not.toHaveAttribute('style');
  });

  it('takes the Bulma helper props, under a class prefix too', () => {
    const { unmount } = render(<Signup m="4" className="mine" />);
    expect(screen.getByRole('form')).toHaveClass('m-4', 'mine');
    unmount();
    render(
      <ConfigProvider classPrefix="bx-">
        <Signup m="4" />
      </ConfigProvider>
    );
    expect(screen.getByRole('form')).toHaveClass('bx-m-4');
  });

  it('takes textColor and bgColor as the color helpers', () => {
    render(<Signup textColor="primary" bgColor="light" />);
    expect(screen.getByRole('form')).toHaveClass(
      'has-text-primary',
      'has-background-light'
    );
  });

  it('calls onSubmit with the valid values and the event', async () => {
    const onSubmit = vi.fn();
    const onInvalid = vi.fn();
    render(
      <Signup
        defaults={{ email: 'a@b.co', name: 'Ada' }}
        onSubmit={onSubmit}
        onInvalid={onInvalid}
      />
    );
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit.mock.calls[0][0]).toEqual({ email: 'a@b.co', name: 'Ada' });
    expect(onSubmit.mock.calls[0][1].type).toBe('submit');
    expect(onInvalid).not.toHaveBeenCalled();
  });

  it('calls onInvalid with the errors, shows them and focuses the first', async () => {
    const onSubmit = vi.fn();
    const onInvalid = vi.fn();
    render(<Signup onSubmit={onSubmit} onInvalid={onInvalid} />);
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(onInvalid).toHaveBeenCalledTimes(1);
    expect(Object.keys(onInvalid.mock.calls[0][0])).toEqual(['email', 'name']);
    expect(onInvalid.mock.calls[0][1].type).toBe('submit');
    expect(screen.getByText('Enter your name')).toBeInTheDocument();
    expect(screen.getByText('Enter an email address')).toBeInTheDocument();
    // The first field in the document with an error takes focus.
    expect(screen.getByLabelText('Name')).toHaveFocus();
  });

  it('provides the form to everything inside', () => {
    const seen = vi.fn();
    function Probe() {
      seen(useFormContext().control);
      return null;
    }
    let form!: UseFormReturn<Values, unknown, Values>;
    render(<Signup expose={f => (form = f)} extra={<Probe />} />);
    expect(seen).toHaveBeenLastCalledWith(form.control);
  });

  it('is submitting while the promise onSubmit returned is pending', async () => {
    let finish!: () => void;
    const onSubmit = vi.fn(
      () => new Promise<void>(resolve => (finish = resolve))
    );
    let form!: UseFormReturn<Values, unknown, Values>;
    function Watch() {
      const { formState } = useFormContext();
      return <output>{String(formState.isSubmitting)}</output>;
    }
    render(
      <Signup
        defaults={{ email: 'a@b.co', name: 'Ada' }}
        onSubmit={onSubmit}
        expose={f => (form = f)}
        extra={<Watch />}
      />
    );
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(screen.getByRole('status')).toHaveTextContent('true');
    await act(async () => finish());
    expect(screen.getByRole('status')).toHaveTextContent('false');
    expect(form.formState.isSubmitSuccessful).toBe(true);
  });

  it('does not catch an error onSubmit throws', async () => {
    // The promise React Hook Form's handler returns is where an error from
    // onSubmit lands. Form hands that handler to the <form> as it is, so the
    // test reads the promise there, and settles it so the run sees no
    // unhandled rejection of its own.
    const failure = new Error('The server said no');
    let settled: Promise<unknown> | undefined;
    const onSettled = (result: Promise<unknown>) => (settled = result);
    let form!: UseFormReturn<Values, unknown, Values>;
    function Watch() {
      const { formState } = useFormContext();
      return (
        <output>
          {`${formState.isSubmitting} ${formState.isSubmitSuccessful}`}
        </output>
      );
    }
    function Host({ expose }: { expose: (f: typeof form) => void }) {
      const form = useForm({
        schema,
        defaultValues: { email: 'a@b.co', name: 'Ada' },
      });
      expose(form);
      const handleSubmit = ((valid, invalid) => {
        const handler = form.handleSubmit(valid, invalid);
        return (event?: React.BaseSyntheticEvent) => {
          const result = handler(event).then(
            () => 'resolved',
            (error: unknown) => error
          );
          onSettled(result);
          return result;
        };
      }) as typeof form.handleSubmit;
      return (
        <Form
          form={{ ...form, handleSubmit }}
          aria-label="Sign up"
          onSubmit={async () => {
            throw failure;
          }}
        >
          <Watch />
        </Form>
      );
    }
    render(<Host expose={f => (form = f)} />);
    fireEvent.submit(screen.getByRole('form'));
    await waitFor(() => expect(settled).toBeDefined());
    await act(async () => {
      expect(await settled).toBe(failure);
    });
    expect(screen.getByRole('status')).toHaveTextContent('false false');
    expect(form.formState.isSubmitSuccessful).toBe(false);
  });
});
