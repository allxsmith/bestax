import React, { createRef } from 'react';
import { createPortal } from 'react-dom';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  Checkbox,
  ConfigProvider,
  Input,
  Select,
} from '@allxsmith/bestax-bulma';
import { useFormContext, type UseFormReturn } from 'react-hook-form';
import { z } from 'zod';
import { Form, type FormProps } from '../Form';
import { FormSubmit } from '../FormSubmit';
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

describe('Form, on a reset', () => {
  type Order = { note: string; gift: boolean; size: string; plain?: string };
  const defaults: Order = { note: 'Ring twice', gift: false, size: 'm' };
  let order!: UseFormReturn<Order>;
  const expose = (form: UseFormReturn<Order>) => {
    order = form;
  };
  const onSubmit = vi.fn();
  beforeEach(() => onSubmit.mockClear());

  function OrderForm({
    onReset,
    registered = true,
  }: {
    onReset?: React.FormEventHandler<HTMLFormElement>;
    registered?: boolean;
  }) {
    const form = useForm<Order>({ defaultValues: defaults });
    expose(form);
    return (
      <Form form={form} onSubmit={values => onSubmit(values)} onReset={onReset}>
        <FormField
          name="note"
          control={form.control}
          render={({ field }) => <Input label="Note" {...field} />}
        />
        <FormField
          name="gift"
          control={form.control}
          render={({ field: { value, ...field } }) => (
            <Checkbox {...field} checked={value}>
              Gift wrap
            </Checkbox>
          )}
        />
        <FormField
          name="size"
          control={form.control}
          render={({ field }) => (
            <Select label="Size" {...field}>
              <option value="s">Small</option>
              <option value="m">Medium</option>
              <option value="l">Large</option>
            </Select>
          )}
        />
        {registered && <input aria-label="Plain" {...form.register('plain')} />}
        <button type="reset">Start over</button>
        <button type="submit">Order</button>
      </Form>
    );
  }

  // The form's reset runs in a task after the browser's.
  const settle = () =>
    act(async () => {
      await new Promise(resolve => setTimeout(resolve));
    });
  const startOver = async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Start over' }));
    await settle();
  };

  const change = async () => {
    const user = userEvent.setup();
    await user.clear(screen.getByLabelText('Note'));
    await user.type(screen.getByLabelText('Note'), 'Leave it');
    await user.click(screen.getByLabelText('Gift wrap'));
    await user.selectOptions(screen.getByLabelText('Size'), 'l');
    await user.type(screen.getByLabelText('Plain'), 'typed');
    return user;
  };
  const expectDefaults = () => {
    expect(screen.getByLabelText('Note')).toHaveValue('Ring twice');
    expect(screen.getByLabelText('Gift wrap')).not.toBeChecked();
    expect(screen.getByLabelText('Size')).toHaveValue('m');
    expect(order.getValues()).toMatchObject(defaults);
  };

  it('puts what shows and what the form holds back together on a native reset', async () => {
    render(<OrderForm />);
    const user = await change();
    expect(order.getValues()).toMatchObject({
      note: 'Leave it',
      gift: true,
      size: 'l',
    });
    await startOver();
    expectDefaults();
    // An input with no default in the form is cleared by the browser's reset.
    expect(screen.getByLabelText('Plain')).toHaveValue('');
    expect(order.formState.isDirty).toBe(false);
    await user.click(screen.getByRole('button', { name: 'Order' }));
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining(defaults));
  });

  it('keeps a select on its default when nothing had changed', async () => {
    // The browser's own reset would put it on its first option.
    render(<OrderForm />);
    await startOver();
    expectDefaults();
  });

  it("resets from code, to the defaults or to the values it's given", async () => {
    render(<OrderForm />);
    await change();
    await act(async () => {
      order.reset();
      await new Promise(resolve => setTimeout(resolve));
    });
    expectDefaults();
    act(() => order.reset({ note: 'New', gift: true, size: 's' }));
    expect(screen.getByLabelText('Note')).toHaveValue('New');
    expect(screen.getByLabelText('Gift wrap')).toBeChecked();
    expect(screen.getByLabelText('Size')).toHaveValue('s');
    // Those are the defaults a reset button goes back to from then on.
    await startOver();
    expect(order.getValues()).toMatchObject({
      note: 'New',
      gift: true,
      size: 's',
    });
    expect(screen.getByLabelText('Gift wrap')).toBeChecked();
  });

  it("calls the caller's onReset first, and leaves the form alone when it prevents the reset", async () => {
    const seen: boolean[] = [];
    const onReset = vi.fn((event: React.FormEvent<HTMLFormElement>) => {
      seen.push(order.getValues('gift'));
      event.preventDefault();
    });
    render(<OrderForm onReset={onReset} />);
    await change();
    await startOver();
    expect(onReset).toHaveBeenCalledTimes(1);
    // It ran before anything was reset, and nothing was.
    expect(seen).toEqual([true]);
    expect(screen.getByLabelText('Gift wrap')).toBeChecked();
    expect(order.getValues()).toMatchObject({ note: 'Leave it', size: 'l' });
  });

  it("goes to the values a caller's onReset resets the form to", async () => {
    const mine = { note: 'Mine', gift: true, size: 'l' };
    render(<OrderForm onReset={() => order.reset(mine)} />);
    await change();
    await startOver();
    const expectMine = () => {
      expect(screen.getByLabelText('Note')).toHaveValue('Mine');
      expect(screen.getByLabelText('Gift wrap')).toBeChecked();
      expect(screen.getByLabelText('Size')).toHaveValue('l');
      expect(order.getValues()).toMatchObject(mine);
    };
    expectMine();
    // And stays there when nothing has changed since.
    await startOver();
    expectMine();
  });

  it.each([
    ['with a registered input', true],
    ['with bound fields alone', false],
  ])(
    "goes to a caller's values when onReset prevents the reset and sets them, %s",
    async (_, registered) => {
      const mine = { note: 'Mine', gift: true, size: 'l' };
      render(
        <OrderForm
          registered={registered}
          onReset={event => {
            event.preventDefault();
            order.reset(mine);
          }}
        />
      );
      const expectMine = () => {
        expect(screen.getByLabelText('Note')).toHaveValue('Mine');
        expect(screen.getByLabelText('Gift wrap')).toBeChecked();
        expect(screen.getByLabelText('Size')).toHaveValue('l');
        expect(order.getValues()).toMatchObject(mine);
      };
      await startOver();
      expectMine();
      // They're the defaults now: a later reset from code goes to them.
      await userEvent.clear(screen.getByLabelText('Note'));
      act(() => order.reset());
      await settle();
      expectMine();
    }
  );

  // The limit the `onReset` TSDoc names: without `preventDefault()`, the
  // form's own reset follows and wins over values set another way.
  it("puts a setValues() made in the caller's onReset back to the defaults", async () => {
    render(
      <OrderForm
        onReset={() =>
          order.setValues({ ...defaults, note: 'Mine', gift: true, size: 'l' })
        }
      />
    );
    await change();
    await startOver();
    expectDefaults();
  });

  it("still resets when the caller's onReset leads to a setValue", async () => {
    function Stamped() {
      const [resets, setResets] = React.useState(0);
      const form = useForm<Order>({ defaultValues: defaults });
      expose(form);
      const { setValue } = form;
      React.useEffect(() => {
        if (resets) setValue('note', `Reset ${resets}`);
      }, [resets, setValue]);
      return (
        <Form
          form={form}
          onSubmit={() => {}}
          onReset={() => setResets(count => count + 1)}
        >
          <FormField
            name="gift"
            control={form.control}
            render={({ field: { value, ...field } }) => (
              <Checkbox {...field} checked={value}>
                Gift wrap
              </Checkbox>
            )}
          />
          <button type="reset">Start over</button>
        </Form>
      );
    }
    render(<Stamped />);
    await userEvent.click(screen.getByLabelText('Gift wrap'));
    expect(order.getValues('gift')).toBe(true);
    await startOver();
    // The effect's setValue wasn't taken for the form's own reset.
    expect(screen.getByLabelText('Gift wrap')).not.toBeChecked();
    expect(order.getValues('gift')).toBe(false);
  });

  it('keeps what a reset from code is told to keep', async () => {
    render(<OrderForm />);
    await change();
    act(() => order.setError('note', { message: 'Too short' }));
    await act(async () => {
      order.reset(undefined, { keepErrors: true, keepTouched: true });
      await new Promise(resolve => setTimeout(resolve));
    });
    expectDefaults();
    expect(order.getFieldState('note').error?.message).toBe('Too short');
    expect(order.getFieldState('note').isTouched).toBe(true);
    // A reset button after it clears them.
    await startOver();
    expect(order.getFieldState('note').error).toBeUndefined();
    expect(order.getFieldState('note').isTouched).toBe(false);
  });

  it("can't stop a reset from code with onReset, only a reset button's", async () => {
    const onReset = vi.fn((event: React.FormEvent<HTMLFormElement>) =>
      event.preventDefault()
    );
    render(<OrderForm onReset={onReset} />);
    await change();
    await act(async () => {
      order.reset();
      await new Promise(resolve => setTimeout(resolve));
    });
    expect(onReset).toHaveBeenCalledTimes(1);
    expectDefaults();
  });

  // React Hook Form resets the `<form>` only through a registered input's
  // element. A bound field's ref is an object, so no event comes of it.
  it('resets from code without a reset event when no input is registered, and a reset button still works after', async () => {
    const user = userEvent.setup();
    const onReset = vi.fn();
    const native = vi.spyOn(HTMLFormElement.prototype, 'reset');
    try {
      render(<OrderForm onReset={onReset} registered={false} />);
      const edit = async () => {
        await user.click(screen.getByLabelText('Gift wrap'));
        await user.selectOptions(screen.getByLabelText('Size'), 'l');
      };
      await edit();
      await act(async () => {
        order.reset();
        await new Promise(resolve => setTimeout(resolve));
      });
      expect(native).not.toHaveBeenCalled();
      expect(onReset).not.toHaveBeenCalled();
      expectDefaults();

      // Nothing waits on an event that never came.
      await edit();
      await startOver();
      expect(onReset).toHaveBeenCalledTimes(1);
      expectDefaults();
    } finally {
      native.mockRestore();
    }
  });

  it('goes back to defaults set a moment before, with no render between', async () => {
    render(<OrderForm />);
    await change();
    await act(async () => {
      order.reset({ note: 'New', gift: true, size: 's' });
      document.querySelector('form')!.reset();
      await new Promise(resolve => setTimeout(resolve));
    });
    expect(order.getValues()).toMatchObject({
      note: 'New',
      gift: true,
      size: 's',
    });
    expect(screen.getByLabelText('Size')).toHaveValue('s');
  });

  it('resets once: one event for a reset button, and one for a reset from code', async () => {
    const onReset = vi.fn();
    const native = vi.spyOn(HTMLFormElement.prototype, 'reset');
    try {
      render(<OrderForm onReset={onReset} />);
      await change();
      await startOver();
      // The browser's reset is the button's own, and the form's reset
      // doesn't reset the `<form>` again: the caller hears of one reset.
      expect(onReset).toHaveBeenCalledTimes(1);
      expect(native).not.toHaveBeenCalled();
      expectDefaults();

      await change();
      // With no values and a registered input, React Hook Form resets the
      // `<form>` itself, once, and the `Form` adds no reset of its own.
      await act(async () => {
        order.reset();
        await new Promise(resolve => setTimeout(resolve));
      });
      expect(native).toHaveBeenCalledTimes(1);
      expect(onReset).toHaveBeenCalledTimes(2);
      expectDefaults();
    } finally {
      native.mockRestore();
    }
  });
});

describe('Form, with another form in a portal inside it', () => {
  type Page = { title: string };
  const savePage = vi.fn();
  const pageReset = vi.fn();
  const pageInvalid = vi.fn();
  let page!: UseFormReturn<Page>;
  const expose = (form: UseFormReturn<Page>) => {
    page = form;
  };
  beforeEach(() => {
    savePage.mockClear();
    pageReset.mockClear();
    pageInvalid.mockClear();
  });

  function PageForm({ children }: { children: React.ReactNode }) {
    const form = useForm<Page>({ defaultValues: { title: '' } });
    expose(form);
    return (
      <Form
        form={form}
        id="page-form"
        onSubmit={values => savePage(values)}
        onInvalid={pageInvalid}
        onReset={pageReset}
      >
        <FormField
          name="title"
          control={form.control}
          rules={{ required: 'Give it a title' }}
          render={({ field }) => <Input label="Title" {...field} />}
        />
        {createPortal(children, document.body)}
        <button type="submit">Save page</button>
      </Form>
    );
  }

  it("leaves a plain form's submit and reset to that form", async () => {
    const user = userEvent.setup();
    const addTag = vi.fn((event: React.FormEvent) => event.preventDefault());
    render(
      <PageForm>
        <form aria-label="Tag" onSubmit={addTag}>
          <input aria-label="Tag name" defaultValue="" />
          <button type="submit">Add tag</button>
          <button type="reset">Clear tag</button>
        </form>
      </PageForm>
    );
    await user.type(screen.getByLabelText('Title'), 'Draft');
    await user.type(screen.getByLabelText('Tag name'), 'news');

    await user.click(screen.getByRole('button', { name: 'Add tag' }));
    expect(addTag).toHaveBeenCalledTimes(1);
    // The page wasn't submitted, or even validated.
    expect(savePage).not.toHaveBeenCalled();
    expect(pageInvalid).not.toHaveBeenCalled();
    expect(page.formState.submitCount).toBe(0);

    await user.click(screen.getByRole('button', { name: 'Clear tag' }));
    // The tag's own reset went through, and the page kept what was typed.
    expect(screen.getByLabelText('Tag name')).toHaveValue('');
    expect(pageReset).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Title')).toHaveValue('Draft');
    expect(page.getValues('title')).toBe('Draft');
  });

  it("submits only the inner Form when a Form is in another's portal", async () => {
    const user = userEvent.setup();
    const addTag = vi.fn();
    function TagForm() {
      const form = useForm({ defaultValues: { tag: '' } });
      return (
        <Form form={form} aria-label="Tag" onSubmit={values => addTag(values)}>
          <FormField
            name="tag"
            render={({ field }) => <Input label="Tag name" {...field} />}
          />
          <button type="submit">Add tag</button>
          <button type="reset">Clear tag</button>
        </Form>
      );
    }
    render(
      <PageForm>
        <TagForm />
      </PageForm>
    );
    await user.type(screen.getByLabelText('Title'), 'Draft');
    await user.type(screen.getByLabelText('Tag name'), 'news');
    await user.click(screen.getByRole('button', { name: 'Add tag' }));
    expect(addTag).toHaveBeenCalledWith({ tag: 'news' });
    expect(savePage).not.toHaveBeenCalled();
    expect(pageInvalid).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Clear tag' }));
    expect(screen.getByLabelText('Tag name')).toHaveValue('');
    expect(pageReset).not.toHaveBeenCalled();
    expect(page.getValues('title')).toBe('Draft');

    // The page's own submit still works.
    await user.click(screen.getByRole('button', { name: 'Save page' }));
    expect(savePage).toHaveBeenCalledWith({ title: 'Draft' });
  });

  it('submits its own form from a FormSubmit in a portal, by the form attribute', async () => {
    const user = userEvent.setup();
    render(
      <PageForm>
        <FormSubmit form="page-form">Save from the footer</FormSubmit>
      </PageForm>
    );
    await user.type(screen.getByLabelText('Title'), 'Draft');
    await user.click(
      screen.getByRole('button', { name: 'Save from the footer' })
    );
    expect(savePage).toHaveBeenCalledWith({ title: 'Draft' });
  });
});
