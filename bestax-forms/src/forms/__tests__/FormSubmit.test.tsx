import { createRef, type Ref } from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConfigProvider } from '@allxsmith/bestax-bulma';
import { Form } from '../Form';
import { FormSubmit, type FormSubmitProps } from '../FormSubmit';
import { useForm } from '../useForm';

function Host({
  onSubmit = () => {},
  outside = false,
  buttonRef,
  ...props
}: FormSubmitProps<{ name: string }> & {
  onSubmit?: () => void | Promise<void>;
  outside?: boolean;
  buttonRef?: Ref<HTMLButtonElement>;
}) {
  const form = useForm({ defaultValues: { name: 'Ada' } });
  return (
    <>
      <Form form={form} onSubmit={onSubmit} id="f">
        {!outside && (
          <FormSubmit ref={buttonRef} {...props}>
            Save
          </FormSubmit>
        )}
      </Form>
      {outside && (
        <FormSubmit control={form.control} form="f" {...props}>
          Save
        </FormSubmit>
      )}
    </>
  );
}

describe('FormSubmit', () => {
  it('is a bestax Button that submits, and takes Button props', async () => {
    const onSubmit = vi.fn();
    const ref = createRef<HTMLButtonElement>();
    render(
      <Host
        onSubmit={onSubmit}
        color="primary"
        isRounded
        m="2"
        buttonRef={ref}
        id="go"
      />
    );
    const button = screen.getByRole('button', { name: 'Save' });
    expect(button).toHaveAttribute('type', 'submit');
    expect(button).toHaveClass('button', 'is-primary', 'is-rounded', 'm-2');
    expect(button).toHaveAttribute('id', 'go');
    expect(ref.current).toBe(button);
    expect(button).not.toHaveClass('is-loading');
    await userEvent.click(button);
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('stays a submit button whatever type it is given', () => {
    // The types refuse `type`, so a JavaScript caller is who gets here.
    render(<Host {...({ type: 'button' } as object)} />);
    expect(screen.getByRole('button')).toHaveAttribute('type', 'submit');
  });

  it('is loading while the form submits, and drops a second click', async () => {
    let finish!: () => void;
    const onSubmit = vi.fn(
      () => new Promise<void>(resolve => (finish = resolve))
    );
    render(<Host onSubmit={onSubmit} />);
    const button = screen.getByRole('button', { name: 'Save' });
    await userEvent.click(button);
    await waitFor(() => expect(button).toHaveClass('is-loading'));
    expect(button).toHaveAttribute('aria-busy', 'true');
    await userEvent.click(button);
    expect(onSubmit).toHaveBeenCalledTimes(1);
    await act(async () => finish());
    expect(button).not.toHaveClass('is-loading');
    expect(button).not.toHaveAttribute('aria-busy');
  });

  it("is loading for the caller's own isLoading too", () => {
    render(<Host isLoading />);
    expect(screen.getByRole('button')).toHaveClass('is-loading');
  });

  it('reads the form from control when outside the Form', async () => {
    let finish!: () => void;
    const onSubmit = vi.fn(
      () => new Promise<void>(resolve => (finish = resolve))
    );
    render(<Host outside onSubmit={onSubmit} />);
    const button = screen.getByRole('button', { name: 'Save' });
    await userEvent.click(button);
    await waitFor(() => expect(button).toHaveClass('is-loading'));
    await act(async () => finish());
    expect(button).not.toHaveClass('is-loading');
  });

  it('follows the class prefix', () => {
    render(
      <ConfigProvider classPrefix="bx-">
        <Host color="link" />
      </ConfigProvider>
    );
    expect(screen.getByRole('button')).toHaveClass('bx-button', 'bx-is-link');
  });

  it('says what is missing when it has no form', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      expect(() => render(<FormSubmit>Save</FormSubmit>)).toThrow(
        /FormSubmit has no form\. Render it inside a <Form>/
      );
    } finally {
      error.mockRestore();
    }
  });
});
