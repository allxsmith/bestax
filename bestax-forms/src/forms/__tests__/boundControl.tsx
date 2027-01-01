/**
 * What every bestax control does with a field in its `bind`, as one suite a
 * control's test file runs with `describeBoundControl`. It's a test helper,
 * not an export.
 *
 * A control's own test file calls it with the control, a value to start
 * from and the way a user changes it, and then tests what only that control
 * does. The lines here are the ones #2911 asks of each bound
 * control: the form's value shows, a change and a blur reach the form, the
 * error shows on the control and takes focus on a failed submit, `disabled`
 * and `reset` work, and the caller's own handlers and ref still do.
 */
import React, { createRef } from 'react';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConfigProvider } from '@allxsmith/bestax-bulma';
import type { UseFormReturn } from 'react-hook-form';
import { bindField, type FieldOptions } from '../bindField';
import { Form } from '../Form';
import { useForm } from '../useForm';

type User = ReturnType<typeof userEvent.setup>;
type Values = { first: unknown; field: unknown };
type Props = Record<string, unknown>;

export interface BoundControlCase {
  /** The control's name. */
  title: string;
  /**
   * Renders the control. `props` carries `bind`, `label` and what a test adds
   * (`disabled`, handlers, a ref), and the case adds what the control can't
   * render without, such as `data`.
   */
  render: (props: Props) => React.ReactElement;
  /** The control's own empty value, shown for an `undefined` or `null` field. */
  empty: unknown;
  /** A value the form starts with. */
  sample: unknown;
  /** The value the form holds after `change`. */
  changed: unknown;
  /** A user changes the control's value from `sample` to `changed`. */
  change: (user: User, control: HTMLElement) => Promise<void>;
  /**
   * The element the label names, which takes focus and carries
   * `aria-invalid`. By default, the one labelled by `label`.
   */
  control?: (label: string) => HTMLElement;
  /** What the control shows, to compare with a value. By default its `value`. */
  shown?: (control: HTMLElement) => unknown;
  /** What `shown` reads for a value, when it isn't the value itself. */
  display?: (value: unknown) => unknown;
  /**
   * What the caller's `onChange` gets on `change`: `'event'`, or `'value'`
   * for a control that passes the new value. Left out by a control whose
   * change handler has another name, which tests it itself.
   */
  onChange?: 'event' | 'value';
  /** The class the control's element has, without a prefix, such as `input`. */
  className: string;
  /** The element that has `className` and the color class. By default, the control. */
  styled?: (control: HTMLElement) => Element;
  /**
   * The element that carries `name`. By default, the control. A group that
   * posts through a hidden input gives that input.
   */
  named?: (control: HTMLElement) => Element;
  /**
   * Asserts the control is disabled. By default,
   * `expect(control).toBeDisabled()`. A group asserts it of its inputs, or
   * of its `aria-disabled`.
   */
  isDisabled?: (control: HTMLElement) => void;
  /**
   * Puts focus in the control, for the blur lines. By default,
   * `control.focus()`. A group focuses one of its inputs.
   */
  focus?: (control: HTMLElement) => void;
  /**
   * Asserts focus is in the control after a failed submit. By default,
   * `expect(control).toHaveFocus()`. A group asserts it of the input that
   * takes focus.
   */
  isFocused?: (control: HTMLElement) => void;
  /**
   * The element that carries `aria-invalid`. By default, the control. A
   * group whose message is tied to the group and whose inputs are the ones
   * marked invalid gives one of those inputs. `null` is for a group that
   * nothing marks, since ARIA doesn't support it there: its error is its
   * message alone.
   */
  invalid?: ((control: HTMLElement) => Element) | null;
  /**
   * The element the caller's ref gets. By default, the control. A control
   * whose ref is another element than the one its label names gives it.
   */
  refTarget?: (control: HTMLElement) => Element | null;
}

/** Runs the lines every bound control is held to. */
export function describeBoundControl(c: BoundControlCase) {
  const find = c.control ?? ((label: string) => screen.getByLabelText(label));
  const shown =
    c.shown ?? ((control: HTMLElement) => (control as HTMLInputElement).value);
  const display = c.display ?? ((value: unknown) => value);
  const styled = c.styled ?? ((control: HTMLElement) => control);
  const named = c.named ?? ((control: HTMLElement) => control);
  const isDisabled =
    c.isDisabled ?? ((control: HTMLElement) => expect(control).toBeDisabled());
  const focus = c.focus ?? ((control: HTMLElement) => control.focus());
  const isFocused =
    c.isFocused ?? ((control: HTMLElement) => expect(control).toHaveFocus());
  const refTarget = c.refTarget ?? ((control: HTMLElement) => control);
  const invalid = c.invalid ?? ((control: HTMLElement) => control);

  let form!: UseFormReturn<Values>;
  const submitted = vi.fn();

  function Host({
    field,
    children,
    inForm = true,
    both = false,
  }: {
    field: unknown;
    /**
     * Starts `first` from the same value as `field`, for a test that binds
     * a second control to it. Otherwise `first` holds `''`, which only a
     * text control can show.
     */
    both?: boolean;
    children: (form: UseFormReturn<Values>) => React.ReactNode;
    inForm?: boolean;
  }) {
    const made = useForm<Values>({
      defaultValues: { first: both ? field : '', field },
    });
    form = made;
    if (!inForm) return <>{children(made)}</>;
    return (
      <Form form={made} onSubmit={values => submitted(values)}>
        {children(made)}
        <button type="submit">Save</button>
      </Form>
    );
  }

  // To the form's button rather than by Tab, which can go to another part of
  // the same control, and that isn't a blur.
  const leave = () =>
    act(() => screen.getByRole('button', { name: 'Save' }).focus());

  // The field's own options go to `bindField`, and the rest to the control.
  const one = ({
    name = 'field',
    control,
    rules,
    defaultValue,
    ...props
  }: Props = {}) =>
    c.render({
      label: 'Field',
      bind: bindField(
        name as string,
        { control, rules, defaultValue } as FieldOptions
      ),
      ...props,
    });
  const required = {
    validate: (value: unknown) =>
      JSON.stringify(value ?? c.empty) === JSON.stringify(c.empty)
        ? 'Fill this in'
        : true,
  };

  describe(`${c.title}, bound as every control is`, () => {
    beforeEach(() => submitted.mockClear());

    it("shows the field's value", () => {
      render(<Host field={c.sample}>{() => one()}</Host>);
      expect(shown(find('Field'))).toEqual(display(c.sample));
      expect(named(find('Field'))).toHaveAttribute('name', 'field');
    });

    it.each([undefined, null])('shows a field holding %s as empty', held => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => {});
      render(<Host field={held}>{() => one()}</Host>);
      expect(shown(find('Field'))).toEqual(display(c.empty));
      // React warns here about a control that goes from uncontrolled to
      // controlled, and about a `null` value.
      expect(error).not.toHaveBeenCalled();
      error.mockRestore();
    });

    it('reports a change to the form', async () => {
      const user = userEvent.setup();
      render(<Host field={c.sample}>{() => one()}</Host>);
      await c.change(user, find('Field'));
      expect(form.getValues('field')).toEqual(c.changed);
      expect(shown(find('Field'))).toEqual(display(c.changed));
      expect(form.getFieldState('field').isDirty).toBe(true);
    });

    it('marks the field touched on blur', () => {
      render(<Host field={c.sample}>{() => one()}</Host>);
      expect(form.getFieldState('field').isTouched).toBe(false);
      act(() => focus(find('Field')));
      leave();
      expect(form.getFieldState('field').isTouched).toBe(true);
    });

    it('shows the error on the control, in place of the help text', async () => {
      const user = userEvent.setup();
      render(
        <Host field={c.empty}>
          {() => one({ rules: required, message: 'Some help' })}
        </Host>
      );
      const control = find('Field');
      expect(invalid(control)).not.toHaveAttribute('aria-invalid');
      expect(control).toHaveAccessibleDescription('Some help');
      expect(styled(control)).not.toHaveClass('is-danger');

      await user.click(screen.getByRole('button', { name: 'Save' }));
      expect(submitted).not.toHaveBeenCalled();
      if (c.invalid === null) {
        expect(find('Field')).not.toHaveAttribute('aria-invalid');
      } else {
        expect(invalid(find('Field'))).toHaveAttribute('aria-invalid', 'true');
      }
      expect(find('Field')).toHaveAccessibleDescription('Fill this in');
      expect(styled(find('Field'))).toHaveClass('is-danger');
      expect(screen.getByText('Fill this in')).toHaveClass('is-danger');

      await act(async () => {
        form.setValue('field', c.sample);
        await form.trigger('field');
      });
      expect(invalid(find('Field'))).not.toHaveAttribute('aria-invalid');
      expect(find('Field')).toHaveAccessibleDescription('Some help');
    });

    // The control marks itself for a red `message` (#2917), and with no error
    // in the form the red is only the caller's look.
    it.each(['color', 'messageColor'])(
      "isn't marked invalid by the caller's own red %s while the field has no error",
      color => {
        const { container } = render(
          <Host field={c.sample}>
            {() => one({ [color]: 'danger', message: 'Some help' })}
          </Host>
        );
        expect(screen.getByText('Some help')).toBeInTheDocument();
        expect(container.querySelector('[aria-invalid="true"]')).toBeNull();
      }
    );

    it('takes focus on a failed submit when it is the first invalid field', async () => {
      const user = userEvent.setup();
      render(
        <Host field={c.empty} both>
          {() => (
            <>
              {one({ rules: required })}
              {one({ name: 'first', label: 'Later', rules: required })}
            </>
          )}
        </Host>
      );
      await user.click(screen.getByRole('button', { name: 'Save' }));
      isFocused(find('Field'));
    });

    it('is disabled by `disabled`, and its value is left out of the submit', async () => {
      const user = userEvent.setup();
      render(<Host field={c.sample}>{() => one({ disabled: true })}</Host>);
      isDisabled(find('Field'));
      await user.click(screen.getByRole('button', { name: 'Save' }));
      expect(submitted).toHaveBeenCalledWith({ first: '', field: undefined });
    });

    it('goes back to the default on reset', async () => {
      const user = userEvent.setup();
      render(<Host field={c.sample}>{() => one()}</Host>);
      await c.change(user, find('Field'));
      act(() => form.reset());
      expect(shown(find('Field'))).toEqual(display(c.sample));
      act(() => form.reset({ first: '', field: c.empty }));
      expect(shown(find('Field'))).toEqual(display(c.empty));
    });

    // With an input from `form.register` in the form, React Hook Form's
    // `reset()` with no values resets the `<form>` itself, and a control
    // that answered that reset a task later would overwrite the default the
    // form had just put back (bestax-bulma #2920).
    it('keeps its default through a reset that resets the <form> too', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      const handler = c.onChange ? { onChange } : {};
      render(
        <Host field={c.sample}>
          {made => (
            <>
              <input aria-label="Note" {...made.register('first')} />
              {one(handler)}
              <button type="reset">Start over</button>
            </>
          )}
        </Host>
      );
      const settle = () =>
        act(() => new Promise<void>(done => setTimeout(done, 20)));
      const holdsDefault = () => {
        expect(form.getValues('field')).toEqual(c.sample);
        expect(shown(find('Field'))).toEqual(display(c.sample));
        expect(form.formState.isDirty).toBe(false);
      };

      act(() => form.reset());
      await settle();
      holdsDefault();
      expect(onChange).not.toHaveBeenCalled();

      await c.change(user, find('Field'));
      onChange.mockClear();
      act(() => form.reset());
      await settle();
      holdsDefault();
      expect(onChange).not.toHaveBeenCalled();

      await c.change(user, find('Field'));
      onChange.mockClear();
      await user.click(screen.getByRole('button', { name: 'Start over' }));
      await settle();
      holdsDefault();
      expect(onChange).not.toHaveBeenCalled();
    });

    // `null`, not `undefined`: React Hook Form shows a field set to
    // `undefined` as its default value.
    it('empties when the form sets the field to null', () => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => {});
      render(<Host field={c.sample}>{() => one()}</Host>);
      act(() => form.setValue('field', null));
      expect(shown(find('Field'))).toEqual(display(c.empty));
      expect(error).not.toHaveBeenCalled();
      error.mockRestore();
    });

    it("keeps the caller's onBlur and ref", () => {
      const onBlur = vi.fn();
      const ref = createRef<HTMLElement>();
      render(<Host field={c.sample}>{() => one({ onBlur, ref })}</Host>);
      expect(ref.current).toBe(refTarget(find('Field')));
      act(() => focus(find('Field')));
      leave();
      expect(onBlur).toHaveBeenCalled();
      expect(form.getFieldState('field').isTouched).toBe(true);
    });

    if (c.onChange) {
      it("keeps the caller's onChange", async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        render(<Host field={c.sample}>{() => one({ onChange })}</Host>);
        await c.change(user, find('Field'));
        const last = onChange.mock.lastCall?.[0];
        expect(c.onChange === 'event' ? last.target.value : last).toEqual(
          c.changed
        );
        expect(form.getValues('field')).toEqual(c.changed);
      });
    }

    it("binds through `control` outside a Form, and takes the field's default", () => {
      render(
        <Host field={undefined} inForm={false}>
          {made => one({ control: made.control, defaultValue: c.sample })}
        </Host>
      );
      expect(shown(find('Field'))).toEqual(display(c.sample));
      expect(form.getValues('field')).toEqual(c.sample);
    });

    it('throws a readable error with no form', () => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => {});
      expect(() => render(one())).toThrow(/the field "field" has no form/);
      error.mockRestore();
    });

    it('follows classPrefix', () => {
      render(
        <ConfigProvider classPrefix="bx-">
          <Host field={c.sample}>{() => one()}</Host>
        </ConfigProvider>
      );
      expect(styled(find('Field'))).toHaveClass(`bx-${c.className}`);
      expect(styled(find('Field'))).not.toHaveClass(c.className);
    });
  });
}
