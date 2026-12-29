import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  Numberinput,
  NumberInput,
  type NumberinputProps,
} from '../Numberinput';
import { Field } from '../Field';
import { Control } from '../Control';
import { resetDevWarnings } from '../../helpers/devWarnings';

describe('Numberinput', () => {
  describe('Rendering', () => {
    it('renders with default value', () => {
      render(<Numberinput defaultValue={5} />);
      const input = screen.getByRole('spinbutton');
      expect(input).toHaveValue(5);
    });

    it('renders with controlled value', () => {
      render(<Numberinput value={10} onChange={() => {}} />);
      const input = screen.getByRole('spinbutton');
      expect(input).toHaveValue(10);
    });

    it('renders increment and decrement buttons by default', () => {
      render(<Numberinput defaultValue={5} />);
      expect(
        screen.getByRole('button', { name: /increase/i })
      ).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: /decrease/i })
      ).toBeInTheDocument();
    });

    it('applies custom className', () => {
      const { container } = render(
        <Numberinput defaultValue={5} className="custom-class" />
      );
      expect(container.querySelector('.numberinput')).toHaveClass(
        'custom-class'
      );
    });

    it('applies numberinput and field classes', () => {
      const { container } = render(<Numberinput defaultValue={5} />);
      const numberinput = container.querySelector('.numberinput');
      expect(numberinput).toHaveClass('numberinput');
      expect(numberinput).toHaveClass('field');
      expect(numberinput).toHaveClass('is-grouped');
    });
  });

  describe('Value Changes', () => {
    it('increments value when + button clicked', async () => {
      const handleChange = vi.fn();
      render(<Numberinput value={5} onChange={handleChange} />);

      const incrementBtn = screen.getByRole('button', { name: /increase/i });
      await userEvent.click(incrementBtn);

      expect(handleChange).toHaveBeenCalledWith(6);
    });

    it('decrements value when - button clicked', async () => {
      const handleChange = vi.fn();
      render(<Numberinput value={5} onChange={handleChange} />);

      const decrementBtn = screen.getByRole('button', { name: /decrease/i });
      await userEvent.click(decrementBtn);

      expect(handleChange).toHaveBeenCalledWith(4);
    });

    it('respects step value when incrementing', async () => {
      const handleChange = vi.fn();
      render(<Numberinput value={10} step={5} onChange={handleChange} />);

      const incrementBtn = screen.getByRole('button', { name: /increase/i });
      await userEvent.click(incrementBtn);

      expect(handleChange).toHaveBeenCalledWith(15);
    });

    it('respects step value when decrementing', async () => {
      const handleChange = vi.fn();
      render(<Numberinput value={10} step={5} onChange={handleChange} />);

      const decrementBtn = screen.getByRole('button', { name: /decrease/i });
      await userEvent.click(decrementBtn);

      expect(handleChange).toHaveBeenCalledWith(5);
    });

    it('calls onChange when input value changes', () => {
      const handleChange = vi.fn();
      render(<Numberinput value={5} onChange={handleChange} />);

      const input = screen.getByRole('spinbutton');
      fireEvent.change(input, { target: { value: '10' } });

      expect(handleChange).toHaveBeenCalledWith(10);
    });

    it('updates uncontrolled value internally', async () => {
      render(<Numberinput defaultValue={5} />);

      const incrementBtn = screen.getByRole('button', { name: /increase/i });
      await userEvent.click(incrementBtn);

      const input = screen.getByRole('spinbutton');
      expect(input).toHaveValue(6);
    });

    it('follows value while it is given, and its own state, as it last held it, once it goes', async () => {
      const handleChange = vi.fn();
      const { rerender } = render(
        <Numberinput defaultValue={5} onChange={handleChange} />
      );
      const input = screen.getByRole('spinbutton');
      const increase = () => screen.getByRole('button', { name: /increase/i });
      await userEvent.click(increase());
      expect(input).toHaveValue(6);

      rerender(<Numberinput value={10} onChange={handleChange} />);
      expect(input).toHaveValue(10);
      // Held by the caller, so a press or typing only reports.
      await userEvent.click(increase());
      expect(handleChange).toHaveBeenLastCalledWith(11);
      fireEvent.change(input, { target: { value: '3' } });
      expect(handleChange).toHaveBeenLastCalledWith(3);
      expect(input).toHaveValue(10);

      rerender(<Numberinput onChange={handleChange} />);
      expect(input).toHaveValue(6);
    });
  });

  describe('Min/Max Constraints', () => {
    it('clamps value to min', async () => {
      const handleChange = vi.fn();
      render(<Numberinput value={1} min={0} onChange={handleChange} />);

      const decrementBtn = screen.getByRole('button', { name: /decrease/i });
      await userEvent.click(decrementBtn);

      expect(handleChange).toHaveBeenCalledWith(0);
    });

    it('clamps value to max', async () => {
      const handleChange = vi.fn();
      render(<Numberinput value={9} max={10} onChange={handleChange} />);

      const incrementBtn = screen.getByRole('button', { name: /increase/i });
      await userEvent.click(incrementBtn);

      expect(handleChange).toHaveBeenCalledWith(10);
    });

    it('disables decrement button at min', () => {
      render(<Numberinput value={0} min={0} onChange={() => {}} />);

      const decrementBtn = screen.getByRole('button', { name: /decrease/i });
      expect(decrementBtn).toBeDisabled();
    });

    it('disables increment button at max', () => {
      render(<Numberinput value={10} max={10} onChange={() => {}} />);

      const incrementBtn = screen.getByRole('button', { name: /increase/i });
      expect(incrementBtn).toBeDisabled();
    });

    it('does not disable buttons when within range', () => {
      render(<Numberinput value={5} min={0} max={10} onChange={() => {}} />);

      expect(
        screen.getByRole('button', { name: /increase/i })
      ).not.toBeDisabled();
      expect(
        screen.getByRole('button', { name: /decrease/i })
      ).not.toBeDisabled();
    });

    it('clamps below-min value during decrement (covers if-true min branch)', async () => {
      const handleChange = vi.fn();
      // step=2, value=1, min=0 -> decrement gives -1 -> clamp to 0.
      render(
        <Numberinput value={1} min={0} step={2} onChange={handleChange} />
      );
      const decrementBtn = screen.getByRole('button', { name: /decrease/i });
      await userEvent.click(decrementBtn);
      expect(handleChange).toHaveBeenCalledWith(0);
    });

    it('clamps above-max value during increment (covers if-true max branch)', async () => {
      const handleChange = vi.fn();
      // step=2, value=9, max=10 -> increment gives 11 -> clamp to 10.
      render(
        <Numberinput value={9} max={10} step={2} onChange={handleChange} />
      );
      const incrementBtn = screen.getByRole('button', { name: /increase/i });
      await userEvent.click(incrementBtn);
      expect(handleChange).toHaveBeenCalledWith(10);
    });

    it('decrement falls back to 0 when value is undefined (covers ?? falsy branch)', async () => {
      const handleChange = vi.fn();
      // No defaultValue, no value -> internal currentValue is undefined.
      // Decrement should treat it as 0 - 1 = -1.
      render(<Numberinput onChange={handleChange} />);
      const decrementBtn = screen.getByRole('button', { name: /decrease/i });
      await userEvent.click(decrementBtn);
      expect(handleChange).toHaveBeenCalledWith(-1);
    });
  });

  describe('Sizes', () => {
    it('applies small size class', () => {
      const { container } = render(
        <Numberinput defaultValue={5} size="small" />
      );
      expect(container.querySelector('.numberinput')).toHaveClass('is-small');
    });

    it('applies medium size class', () => {
      const { container } = render(
        <Numberinput defaultValue={5} size="medium" />
      );
      expect(container.querySelector('.numberinput')).toHaveClass('is-medium');
    });

    it('applies large size class', () => {
      const { container } = render(
        <Numberinput defaultValue={5} size="large" />
      );
      expect(container.querySelector('.numberinput')).toHaveClass('is-large');
    });

    it('applies size class to buttons', () => {
      render(<Numberinput defaultValue={5} size="large" />);
      const buttons = screen.getAllByRole('button');
      buttons.forEach(button => {
        expect(button).toHaveClass('is-large');
      });
    });
  });

  describe('Colors', () => {
    it('applies primary color to buttons', () => {
      render(<Numberinput defaultValue={5} color="primary" />);
      const buttons = screen.getAllByRole('button');
      buttons.forEach(button => {
        expect(button).toHaveClass('is-primary');
      });
    });

    it('applies success color to buttons', () => {
      render(<Numberinput defaultValue={5} color="success" />);
      const buttons = screen.getAllByRole('button');
      buttons.forEach(button => {
        expect(button).toHaveClass('is-success');
      });
    });

    it('applies danger color to buttons', () => {
      render(<Numberinput defaultValue={5} color="danger" />);
      const buttons = screen.getAllByRole('button');
      buttons.forEach(button => {
        expect(button).toHaveClass('is-danger');
      });
    });

    it('applies warning color to buttons', () => {
      render(<Numberinput defaultValue={5} color="warning" />);
      const buttons = screen.getAllByRole('button');
      buttons.forEach(button => {
        expect(button).toHaveClass('is-warning');
      });
    });

    it('applies info color to buttons', () => {
      render(<Numberinput defaultValue={5} color="info" />);
      const buttons = screen.getAllByRole('button');
      buttons.forEach(button => {
        expect(button).toHaveClass('is-info');
      });
    });

    it('applies link color to buttons', () => {
      render(<Numberinput defaultValue={5} color="link" />);
      const buttons = screen.getAllByRole('button');
      buttons.forEach(button => {
        expect(button).toHaveClass('is-link');
      });
    });
  });

  describe('Controls Position', () => {
    it('uses is-grouped by default (both sides)', () => {
      const { container } = render(<Numberinput defaultValue={5} />);
      const numberinput = container.querySelector('.numberinput');
      expect(numberinput).toHaveClass('is-grouped');
      expect(numberinput).not.toHaveClass('controls-left');
      expect(numberinput).not.toHaveClass('controls-right');
    });

    it('applies controls-left class', () => {
      const { container } = render(
        <Numberinput defaultValue={5} controlsPosition="left" />
      );
      expect(container.querySelector('.numberinput')).toHaveClass(
        'controls-left'
      );
    });

    it('applies controls-right class', () => {
      const { container } = render(
        <Numberinput defaultValue={5} controlsPosition="right" />
      );
      expect(container.querySelector('.numberinput')).toHaveClass(
        'controls-right'
      );
    });

    it('renders both buttons on left when controlsPosition is left', () => {
      const { container } = render(
        <Numberinput defaultValue={5} controlsPosition="left" />
      );
      const controls = container.querySelectorAll('.control');
      // [dec control] [inc control] [input control]
      expect(controls).toHaveLength(3);
      expect(controls[0].querySelector('button')).toHaveAttribute(
        'aria-label',
        'Decrease value'
      );
      expect(controls[1].querySelector('button')).toHaveAttribute(
        'aria-label',
        'Increase value'
      );
      expect(controls[2].querySelector('input')).toBeInTheDocument();
    });

    it('renders both buttons on right when controlsPosition is right', () => {
      const { container } = render(
        <Numberinput defaultValue={5} controlsPosition="right" />
      );
      const controls = container.querySelectorAll('.control');
      // [input control] [dec control] [inc control]
      expect(controls).toHaveLength(3);
      expect(controls[0].querySelector('input')).toBeInTheDocument();
      expect(controls[1].querySelector('button')).toHaveAttribute(
        'aria-label',
        'Decrease value'
      );
      expect(controls[2].querySelector('button')).toHaveAttribute(
        'aria-label',
        'Increase value'
      );
    });

    it('renders default order: dec, input, inc', () => {
      const { container } = render(<Numberinput defaultValue={5} />);
      const controls = container.querySelectorAll('.control');
      expect(controls).toHaveLength(3);
      expect(controls[0].querySelector('button')).toHaveAttribute(
        'aria-label',
        'Decrease value'
      );
      expect(controls[1].querySelector('input')).toBeInTheDocument();
      expect(controls[2].querySelector('button')).toHaveAttribute(
        'aria-label',
        'Increase value'
      );
    });
  });

  describe('Compact Mode', () => {
    it('applies has-addons and is-compact classes', () => {
      const { container } = render(<Numberinput defaultValue={5} compact />);
      const numberinput = container.querySelector('.numberinput');
      expect(numberinput).toHaveClass('has-addons');
      expect(numberinput).toHaveClass('is-compact');
      expect(numberinput).not.toHaveClass('is-grouped');
    });
  });

  describe('Stepper Variant', () => {
    it('applies is-stepper and is-compact classes', () => {
      const { container } = render(
        <Numberinput defaultValue={5} variant="stepper" />
      );
      const numberinput = container.querySelector('.numberinput');
      expect(numberinput).toHaveClass('is-stepper');
      expect(numberinput).toHaveClass('is-compact');
      expect(numberinput).toHaveClass('has-addons');
    });

    it('renders stepper buttons with chevron SVGs', () => {
      const { container } = render(
        <Numberinput defaultValue={5} variant="stepper" />
      );
      const stepperButtons = container.querySelectorAll(
        '.numberinput-stepper-button'
      );
      expect(stepperButtons).toHaveLength(2);
      expect(stepperButtons[0]).toHaveAttribute('aria-label', 'Increase value');
      expect(stepperButtons[1]).toHaveAttribute('aria-label', 'Decrease value');
      // Each button should contain an SVG
      stepperButtons.forEach(btn => {
        expect(btn.querySelector('svg')).toBeInTheDocument();
      });
    });

    it('increments via stepper up button', async () => {
      const handleChange = vi.fn();
      render(
        <Numberinput value={5} variant="stepper" onChange={handleChange} />
      );

      const incrementBtn = screen.getByRole('button', { name: /increase/i });
      await userEvent.click(incrementBtn);

      expect(handleChange).toHaveBeenCalledWith(6);
    });

    it('decrements via stepper down button', async () => {
      const handleChange = vi.fn();
      render(
        <Numberinput value={5} variant="stepper" onChange={handleChange} />
      );

      const decrementBtn = screen.getByRole('button', { name: /decrease/i });
      await userEvent.click(decrementBtn);

      expect(handleChange).toHaveBeenCalledWith(4);
    });

    it('renders stepper container', () => {
      const { container } = render(
        <Numberinput defaultValue={5} variant="stepper" />
      );
      expect(
        container.querySelector('.numberinput-stepper')
      ).toBeInTheDocument();
    });

    it('renders input before stepper (always right-aligned)', () => {
      const { container } = render(
        <Numberinput defaultValue={5} variant="stepper" />
      );
      const controls = container.querySelectorAll('.control');
      expect(controls).toHaveLength(2);
      expect(controls[0].querySelector('input')).toBeInTheDocument();
      expect(
        controls[1].querySelector('.numberinput-stepper')
      ).toBeInTheDocument();
    });
  });

  describe('Rounded Buttons', () => {
    it('applies rounded class to buttons when controlsRounded is true', () => {
      render(<Numberinput defaultValue={5} controlsRounded />);
      const buttons = screen.getAllByRole('button');
      buttons.forEach(button => {
        expect(button).toHaveClass('is-rounded');
      });
    });

    it('does not apply rounded class by default', () => {
      render(<Numberinput defaultValue={5} />);
      const buttons = screen.getAllByRole('button');
      buttons.forEach(button => {
        expect(button).not.toHaveClass('is-rounded');
      });
    });
  });

  describe('Disabled State', () => {
    it('disables all buttons when disabled', () => {
      render(<Numberinput defaultValue={5} disabled />);
      const buttons = screen.getAllByRole('button');
      buttons.forEach(button => {
        expect(button).toBeDisabled();
      });
    });

    it('disables input when disabled', () => {
      render(<Numberinput defaultValue={5} disabled />);
      const input = screen.getByRole('spinbutton');
      expect(input).toBeDisabled();
    });

    it('applies is-disabled class to container', () => {
      const { container } = render(<Numberinput defaultValue={5} disabled />);
      expect(container.querySelector('.numberinput')).toHaveClass(
        'is-disabled'
      );
    });

    it('disables stepper buttons when disabled', () => {
      render(<Numberinput defaultValue={5} variant="stepper" disabled />);
      const buttons = screen.getAllByRole('button');
      buttons.forEach(button => {
        expect(button).toBeDisabled();
      });
    });
  });

  describe('Editable', () => {
    it('makes input readonly when editable is false', () => {
      render(<Numberinput defaultValue={5} editable={false} />);
      const input = screen.getByRole('spinbutton');
      expect(input).toHaveAttribute('readonly');
    });

    // #1978: the documented behavior, that only typing stops.
    it('still steps with the arrow keys and the buttons when not editable', async () => {
      const user = userEvent.setup();
      render(<Numberinput label="Seats" defaultValue={5} editable={false} />);
      const input = screen.getByRole('spinbutton', { name: 'Seats' });
      input.focus();
      await user.keyboard('{ArrowUp}');
      expect(input).toHaveValue(6);
      await user.click(screen.getByRole('button', { name: 'Decrease value' }));
      expect(input).toHaveValue(5);
    });

    it('allows typing by default', () => {
      render(<Numberinput defaultValue={5} />);
      const input = screen.getByRole('spinbutton');
      expect(input).not.toHaveAttribute('readonly');
    });

    // #3425: a required field with editable={false} stays in constraint
    // validation by dropping native readonly while blocking direct input.
    it('stays in constraint validation and stops an empty form when required and editable={false} (#3425)', async () => {
      const user = userEvent.setup();
      const onSubmit = vi.fn((e: React.FormEvent) => e.preventDefault());
      render(
        <form data-testid="form" onSubmit={onSubmit}>
          <Numberinput label="Guests" name="guests" required editable={false} />
          <button type="submit">Send</button>
        </form>
      );
      const form = screen.getByTestId('form') as HTMLFormElement;
      const input = screen.getByRole('spinbutton', {
        name: 'Guests',
      }) as HTMLInputElement;

      expect(input).not.toHaveAttribute('readonly');
      expect(input).toHaveAttribute('aria-readonly', 'true');
      expect(input).toHaveAttribute('inputmode', 'none');
      expect(input.checkValidity()).toBe(false);
      expect(form.checkValidity()).toBe(false);

      await user.click(screen.getByRole('button', { name: 'Send' }));
      expect(onSubmit).not.toHaveBeenCalled();

      await user.click(screen.getByRole('button', { name: 'Increase value' }));
      expect(input).toHaveValue(1);
      expect(input.checkValidity()).toBe(true);
      expect(form.checkValidity()).toBe(true);

      await user.click(screen.getByRole('button', { name: 'Send' }));
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });

    it('blocks typing, pasting, cutting, dropping, and focused wheel when required and editable={false}, while arrows and buttons still work (#3425)', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      const onPaste = vi.fn();
      const onCut = vi.fn();
      const onDrop = vi.fn();
      render(
        <Numberinput
          label="Guests"
          defaultValue={5}
          required
          editable={false}
          onChange={onChange}
          onPaste={onPaste}
          onCut={onCut}
          onDrop={onDrop}
        />
      );
      const input = screen.getByRole('spinbutton', {
        name: 'Guests',
      }) as HTMLInputElement;

      // Direct change events are ignored
      fireEvent.change(input, { target: { value: '99' } });
      expect(onChange).not.toHaveBeenCalled();
      expect(input).toHaveValue(5);

      // Typing / deletion keys are prevented; navigation & shortcut keys are not
      expect(fireEvent.keyDown(input, { key: '9' })).toBe(false);
      expect(fireEvent.keyDown(input, { key: 'Backspace' })).toBe(false);
      expect(fireEvent.keyDown(input, { key: 'Delete' })).toBe(false);
      expect(fireEvent.keyDown(input, { key: 'Tab' })).toBe(true);
      expect(fireEvent.keyDown(input, { key: 'Enter' })).toBe(true);
      expect(fireEvent.keyDown(input, { key: 'c', ctrlKey: true })).toBe(true);

      // Paste, cut, drop, and beforeinput are prevented while still invoking caller handlers
      expect(fireEvent.paste(input)).toBe(false);
      expect(onPaste).toHaveBeenCalledTimes(1);
      expect(fireEvent.cut(input)).toBe(false);
      expect(onCut).toHaveBeenCalledTimes(1);
      expect(fireEvent.drop(input)).toBe(false);
      expect(onDrop).toHaveBeenCalledTimes(1);

      const beforeInputEvent = new InputEvent('beforeinput', {
        bubbles: true,
        cancelable: true,
        data: '7',
      });
      input.dispatchEvent(beforeInputEvent);
      expect(beforeInputEvent.defaultPrevented).toBe(true);

      // Mouse wheel is prevented only while focused
      input.focus();
      const focusedWheel = new WheelEvent('wheel', {
        bubbles: true,
        cancelable: true,
        deltaY: -100,
      });
      input.dispatchEvent(focusedWheel);
      expect(focusedWheel.defaultPrevented).toBe(true);

      input.blur();
      const unfocusedWheel = new WheelEvent('wheel', {
        bubbles: true,
        cancelable: true,
        deltaY: -100,
      });
      input.dispatchEvent(unfocusedWheel);
      expect(unfocusedWheel.defaultPrevented).toBe(false);

      // Arrow keys and buttons still step
      input.focus();
      await user.keyboard('{ArrowUp}');
      expect(input).toHaveValue(6);
      await user.keyboard('{ArrowDown}');
      expect(input).toHaveValue(5);
      await user.click(screen.getByRole('button', { name: 'Increase value' }));
      expect(input).toHaveValue(6);
    });

    it('keeps readOnly and disabled fields out of validation even with required and editable={false} (#3425)', () => {
      const { rerender } = render(
        <Numberinput label="Guests" required editable={false} readOnly />
      );
      const input = screen.getByRole('spinbutton', {
        name: 'Guests',
      }) as HTMLInputElement;
      expect(input).toHaveAttribute('readonly');
      expect(input).not.toHaveAttribute('aria-readonly');
      expect(input).not.toHaveAttribute('inputmode');
      expect(input.checkValidity()).toBe(true);

      rerender(
        <Numberinput label="Guests" required editable={false} disabled />
      );
      expect(input).toHaveAttribute('readonly');
      expect(input).not.toHaveAttribute('aria-readonly');
      expect(input).not.toHaveAttribute('inputmode');
      expect(input.checkValidity()).toBe(true);
    });
  });

  // #2925: `readOnly` stops every way of changing the value, where
  // `editable={false}` stops only typing.
  describe('Read-only', () => {
    it.each(['plusminus', 'stepper'] as const)(
      'disables both %s buttons',
      variant => {
        render(
          <Numberinput
            label="Seats"
            defaultValue={5}
            readOnly
            variant={variant}
          />
        );
        expect(screen.getByRole('spinbutton')).toHaveAttribute('readonly');
        expect(
          screen.getByRole('button', { name: 'Increase value' })
        ).toBeDisabled();
        expect(
          screen.getByRole('button', { name: 'Decrease value' })
        ).toBeDisabled();
      }
    );

    it('changes nothing on the arrow keys, a button or typing', async () => {
      const user = userEvent.setup();
      const handleChange = vi.fn();
      render(
        <Numberinput
          label="Seats"
          defaultValue={5}
          readOnly
          onChange={handleChange}
        />
      );
      const input = screen.getByRole('spinbutton', { name: 'Seats' });
      input.focus();
      await user.keyboard('{ArrowUp}{ArrowDown}{ArrowDown}');
      await user.type(input, '9');
      await user.click(screen.getByRole('button', { name: 'Increase value' }));
      expect(input).toHaveValue(5);
      expect(handleChange).not.toHaveBeenCalled();
    });

    it('leaves the arrow keys to the browser', () => {
      render(<Numberinput label="Seats" defaultValue={5} readOnly />);
      const input = screen.getByRole('spinbutton');
      // fireEvent returns false when a handler called preventDefault.
      expect(fireEvent.keyDown(input, { key: 'ArrowUp' })).toBe(true);
    });

    it('still takes focus and posts its value', () => {
      render(
        <form data-testid="form">
          <Numberinput label="Seats" name="seats" defaultValue={5} readOnly />
        </form>
      );
      const input = screen.getByRole('spinbutton');
      input.focus();
      expect(input).toHaveFocus();
      const data = new FormData(screen.getByTestId<HTMLFormElement>('form'));
      expect(data.get('seats')).toBe('5');
    });

    it('still steps when readOnly is false', async () => {
      const user = userEvent.setup();
      render(<Numberinput label="Seats" defaultValue={5} readOnly={false} />);
      const input = screen.getByRole('spinbutton');
      expect(input).not.toHaveAttribute('readonly');
      await user.click(screen.getByRole('button', { name: 'Increase value' }));
      expect(input).toHaveValue(6);
    });

    it('stops the buttons beside editable={false} too', async () => {
      const user = userEvent.setup();
      render(
        <Numberinput label="Seats" defaultValue={5} editable={false} readOnly />
      );
      const input = screen.getByRole('spinbutton');
      input.focus();
      await user.keyboard('{ArrowUp}');
      expect(input).toHaveValue(5);
      expect(
        screen.getByRole('button', { name: 'Increase value' })
      ).toBeDisabled();
    });

    it('still runs a caller onKeyDown', () => {
      const handleKeyDown = vi.fn();
      render(
        <Numberinput
          label="Seats"
          defaultValue={5}
          readOnly
          onKeyDown={handleKeyDown}
        />
      );
      fireEvent.keyDown(screen.getByRole('spinbutton'), { key: 'ArrowUp' });
      expect(handleKeyDown).toHaveBeenCalledTimes(1);
    });

    it('drops a draft typed before it turned read-only', () => {
      const handleChange = vi.fn();
      const { rerender } = render(
        <Numberinput
          label="Seats"
          defaultValue={15}
          min={10}
          onChange={handleChange}
        />
      );
      const input = screen.getByRole('spinbutton');
      // The `2` of `25`: out of range, so it's held as a draft.
      fireEvent.change(input, { target: { value: '2' } });
      expect(handleChange).not.toHaveBeenCalled();
      rerender(
        <Numberinput
          label="Seats"
          defaultValue={15}
          min={10}
          readOnly
          onChange={handleChange}
        />
      );
      fireEvent.blur(input);
      expect(input).toHaveValue(15);
      expect(handleChange).not.toHaveBeenCalled();
    });

    it('lets an explicit readOnly={false} win over editable={false}', () => {
      render(
        <Numberinput
          label="Seats"
          defaultValue={5}
          editable={false}
          readOnly={false}
        />
      );
      expect(screen.getByRole('spinbutton')).not.toHaveAttribute('readonly');
    });
  });

  // #2926: the opt-in that lets the field be empty.
  describe('allowEmpty', () => {
    const clear = (input: HTMLElement) =>
      fireEvent.change(input, { target: { value: '' } });

    it('keeps a cleared field empty and reports null', () => {
      const handleChange = vi.fn();
      render(
        <Numberinput
          label="Age"
          allowEmpty
          defaultValue={5}
          onChange={handleChange}
        />
      );
      const input = screen.getByRole('spinbutton');
      clear(input);
      expect(handleChange).toHaveBeenCalledTimes(1);
      expect(handleChange).toHaveBeenCalledWith(null);
      fireEvent.blur(input);
      expect(input).toHaveValue(null);
      expect(input).not.toHaveAttribute('aria-valuenow');
      expect(handleChange).toHaveBeenCalledTimes(1);
    });

    it('puts the last value back without it, and reports nothing', () => {
      const handleChange = vi.fn();
      render(
        <Numberinput label="Age" defaultValue={5} onChange={handleChange} />
      );
      const input = screen.getByRole('spinbutton');
      clear(input);
      fireEvent.blur(input);
      expect(input).toHaveValue(5);
      expect(handleChange).not.toHaveBeenCalled();
    });

    it('shows a null value as empty and takes a number after it', () => {
      const Controlled = () => {
        const [value, setValue] = React.useState<number | null>(null);
        return (
          <>
            <Numberinput
              label="Age"
              allowEmpty
              value={value}
              onChange={setValue}
            />
            <output>{String(value)}</output>
          </>
        );
      };
      render(<Controlled />);
      const input = screen.getByRole('spinbutton');
      expect(input).toHaveValue(null);
      fireEvent.change(input, { target: { value: '7' } });
      expect(input).toHaveValue(7);
      expect(screen.getByText('7')).toBeInTheDocument();
      clear(input);
      expect(input).toHaveValue(null);
      expect(screen.getByText('null')).toBeInTheDocument();
    });

    it('reports null for a number typed outside min and max, then cleared', () => {
      const handleChange = vi.fn();
      render(
        <Numberinput
          label="Age"
          allowEmpty
          defaultValue={15}
          min={10}
          onChange={handleChange}
        />
      );
      const input = screen.getByRole('spinbutton');
      fireEvent.change(input, { target: { value: '2' } });
      clear(input);
      expect(handleChange).toHaveBeenCalledTimes(1);
      expect(handleChange).toHaveBeenCalledWith(null);
      fireEvent.blur(input);
      expect(input).toHaveValue(null);
    });

    // A lone `-` typed and deleted: the field reads '' for both, so the
    // delete fires no change, and leaving the field is where it's caught.
    it('reports null on blur for a lone minus that was deleted', () => {
      const handleChange = vi.fn();
      render(
        <Numberinput
          label="Age"
          allowEmpty
          defaultValue={5}
          onChange={handleChange}
        />
      );
      const input = screen.getByRole<HTMLInputElement>('spinbutton');
      Object.defineProperty(input, 'validity', {
        configurable: true,
        value: { badInput: true },
      });
      clear(input);
      Object.defineProperty(input, 'validity', {
        configurable: true,
        value: { badInput: false },
      });
      fireEvent.blur(input);
      expect(handleChange).toHaveBeenCalledTimes(1);
      expect(handleChange).toHaveBeenCalledWith(null);
      expect(input).toHaveValue(null);
    });

    it('keeps the props of the component a single object type', () => {
      // Both compiled before `allowEmpty`, and a union would break them.
      interface Wrapped extends React.ComponentProps<typeof Numberinput> {
        extra?: string;
      }
      type Picked = Omit<React.ComponentProps<typeof Numberinput>, 'label'>;
      const wrapped: Wrapped = { label: 'A', defaultValue: 1 };
      const picked: Picked = { defaultValue: 2 };
      const asProps: NumberinputProps = wrapped;
      render(
        <>
          <Numberinput {...asProps} />
          <Numberinput label="B" {...picked} />
        </>
      );
      expect(screen.getAllByRole('spinbutton')).toHaveLength(2);
    });

    it('takes null only with allowEmpty, in its types', () => {
      const onNumber = (value: number) => value;
      render(
        <>
          {/* @ts-expect-error null is an empty field, which needs allowEmpty */}
          <Numberinput label="A" value={null} />
          {/* @ts-expect-error onChange may get null under allowEmpty */}
          <Numberinput label="B" allowEmpty onChange={onNumber} />
          <Numberinput label="C" onChange={onNumber} />
        </>
      );
      expect(screen.getAllByRole('spinbutton')).toHaveLength(3);
    });

    // The owner clears a value it had given, with `null` or by dropping it.
    it.each([null, undefined])(
      'stays empty when a controlled value goes to %s',
      cleared => {
        const { rerender } = render(
          <Numberinput label="Age" allowEmpty defaultValue={9} value={5} />
        );
        const input = screen.getByRole('spinbutton');
        expect(input).toHaveValue(5);
        rerender(
          <Numberinput
            label="Age"
            allowEmpty
            defaultValue={9}
            value={cleared}
          />
        );
        expect(input).toHaveValue(null);
        rerender(
          <Numberinput label="Age" allowEmpty defaultValue={9} value={7} />
        );
        expect(input).toHaveValue(7);
      }
    );

    it('leaves the value to the Numberinput when none was ever given', () => {
      render(<Numberinput label="Age" allowEmpty defaultValue={9} />);
      expect(screen.getByRole('spinbutton')).toHaveValue(9);
    });

    it('starts empty from a null defaultValue', () => {
      render(<Numberinput label="Age" allowEmpty defaultValue={null} />);
      expect(screen.getByRole('spinbutton')).toHaveValue(null);
    });

    it('reports nothing for a field that is already empty', () => {
      const handleChange = vi.fn();
      render(<Numberinput label="Age" allowEmpty onChange={handleChange} />);
      clear(screen.getByRole('spinbutton'));
      expect(handleChange).not.toHaveBeenCalled();
    });

    it('holds text that is not a number yet as a draft, not as empty', () => {
      const handleChange = vi.fn();
      render(
        <Numberinput
          label="Age"
          allowEmpty
          defaultValue={5}
          onChange={handleChange}
        />
      );
      const input = screen.getByRole<HTMLInputElement>('spinbutton');
      // What a number input reports for a lone `-`: no value, and bad input.
      Object.defineProperty(input, 'validity', {
        configurable: true,
        value: { badInput: true },
      });
      clear(input);
      expect(handleChange).not.toHaveBeenCalled();
      fireEvent.blur(input);
      expect(input).toHaveValue(5);
    });

    it('still clamps and reports a number typed outside min and max', () => {
      const handleChange = vi.fn();
      render(
        <Numberinput
          label="Age"
          allowEmpty
          defaultValue={15}
          min={10}
          onChange={handleChange}
        />
      );
      const input = screen.getByRole('spinbutton');
      fireEvent.change(input, { target: { value: '2' } });
      fireEvent.blur(input);
      expect(handleChange).toHaveBeenCalledWith(10);
      expect(input).toHaveValue(10);
    });

    // An empty field isn't at a limit: `null <= 0` is true in JavaScript.
    it.each([
      ['an allowEmpty null', { allowEmpty: true as const, value: null }],
      ['a null from untyped code', { value: null as unknown as number }],
    ])('leaves both buttons enabled for %s with a min of 0', (_name, props) => {
      render(<Numberinput label="Age" min={0} max={10} {...props} />);
      expect(
        screen.getByRole('button', { name: 'Decrease value' })
      ).toBeEnabled();
      expect(
        screen.getByRole('button', { name: 'Increase value' })
      ).toBeEnabled();
    });

    it('steps from an empty field to a number inside min and max', async () => {
      const user = userEvent.setup();
      const handleChange = vi.fn();
      render(
        <Numberinput
          label="Age"
          allowEmpty
          defaultValue={null}
          min={3}
          onChange={handleChange}
        />
      );
      await user.click(screen.getByRole('button', { name: 'Decrease value' }));
      expect(handleChange).toHaveBeenCalledWith(3);
      expect(screen.getByRole('spinbutton')).toHaveValue(3);
    });

    it('posts an empty string for an empty field', () => {
      render(
        <form data-testid="form">
          <Numberinput label="Age" name="age" allowEmpty defaultValue={null} />
        </form>
      );
      const data = new FormData(screen.getByTestId<HTMLFormElement>('form'));
      expect(data.get('age')).toBe('');
    });
  });

  describe('Keyboard Support', () => {
    it('increments on ArrowUp', () => {
      const handleChange = vi.fn();
      render(<Numberinput value={5} onChange={handleChange} />);

      const input = screen.getByRole('spinbutton');
      fireEvent.keyDown(input, { key: 'ArrowUp' });

      expect(handleChange).toHaveBeenCalledWith(6);
    });

    it('decrements on ArrowDown', () => {
      const handleChange = vi.fn();
      render(<Numberinput value={5} onChange={handleChange} />);

      const input = screen.getByRole('spinbutton');
      fireEvent.keyDown(input, { key: 'ArrowDown' });

      expect(handleChange).toHaveBeenCalledWith(4);
    });

    it('respects step on keyboard navigation', () => {
      const handleChange = vi.fn();
      render(<Numberinput value={10} step={5} onChange={handleChange} />);

      const input = screen.getByRole('spinbutton');
      fireEvent.keyDown(input, { key: 'ArrowUp' });

      expect(handleChange).toHaveBeenCalledWith(15);
    });

    it('supports keyboard in stepper variant', () => {
      const handleChange = vi.fn();
      render(
        <Numberinput value={5} variant="stepper" onChange={handleChange} />
      );

      const input = screen.getByRole('spinbutton');
      fireEvent.keyDown(input, { key: 'ArrowUp' });

      expect(handleChange).toHaveBeenCalledWith(6);
    });
  });

  describe('Accessibility', () => {
    it('has aria-valuenow attribute', () => {
      render(<Numberinput value={5} onChange={() => {}} />);
      const input = screen.getByRole('spinbutton');
      expect(input).toHaveAttribute('aria-valuenow', '5');
    });

    it('has aria-valuemin attribute when min is set', () => {
      render(<Numberinput value={5} min={0} onChange={() => {}} />);
      const input = screen.getByRole('spinbutton');
      expect(input).toHaveAttribute('aria-valuemin', '0');
    });

    it('has aria-valuemax attribute when max is set', () => {
      render(<Numberinput value={5} max={10} onChange={() => {}} />);
      const input = screen.getByRole('spinbutton');
      expect(input).toHaveAttribute('aria-valuemax', '10');
    });

    it('buttons have aria-labels', () => {
      render(<Numberinput defaultValue={5} />);
      expect(
        screen.getByRole('button', { name: /increase/i })
      ).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: /decrease/i })
      ).toBeInTheDocument();
    });

    it('buttons have tabIndex -1, out of the Tab order', () => {
      render(<Numberinput defaultValue={5} />);
      const buttons = screen.getAllByRole('button');
      buttons.forEach(button => {
        expect(button).toHaveAttribute('tabindex', '-1');
      });
    });

    // #1971: tabIndex -1 keeps a button out of the Tab order, but a click
    // still focused it, so the arrow keys stopped working, and a button that
    // disabled at a limit took focus with it.
    it.each(['plusminus', 'stepper'] as const)(
      'keeps focus in the input when a %s button is clicked',
      async variant => {
        const user = userEvent.setup();
        render(
          <Numberinput
            label="Quantity"
            defaultValue={8}
            max={10}
            variant={variant}
          />
        );
        const input = screen.getByRole('spinbutton', { name: 'Quantity' });
        const increase = screen.getByRole('button', { name: 'Increase value' });
        input.focus();
        await user.click(increase);
        expect(input).toHaveFocus();
        await user.click(increase);
        expect(increase).toBeDisabled();
        expect(input).toHaveFocus();
        await user.keyboard('{ArrowDown}');
        expect(input).toHaveValue(9);
        await user.click(
          screen.getByRole('button', { name: 'Decrease value' })
        );
        expect(input).toHaveFocus();
      }
    );

    it('cancels the mouse down on every button', () => {
      render(<Numberinput defaultValue={5} />);
      render(<Numberinput defaultValue={5} variant="stepper" />);
      for (const button of screen.getAllByRole('button')) {
        expect(fireEvent.mouseDown(button)).toBe(false);
      }
    });

    // #1975: the buttons' names can be translated.
    it.each(['plusminus', 'stepper'] as const)(
      'names the %s buttons from labels',
      variant => {
        render(
          <Numberinput
            variant={variant}
            labels={{ increase: 'Augmenter', decrease: 'Diminuer' }}
          />
        );
        expect(
          screen.getByRole('button', { name: 'Augmenter' })
        ).toBeInTheDocument();
        expect(
          screen.getByRole('button', { name: 'Diminuer' })
        ).toBeInTheDocument();
      }
    );

    it('keeps the English name for a label left out or empty', () => {
      render(<Numberinput labels={{ increase: 'Augmenter' }} />);
      render(<Numberinput labels={{ decrease: 'Diminuer' }} />);
      render(
        <Numberinput
          variant="stepper"
          labels={{ increase: '', decrease: '' }}
        />
      );
      expect(
        screen.getAllByRole('button', { name: 'Decrease value' })
      ).toHaveLength(2);
      expect(
        screen.getAllByRole('button', { name: 'Increase value' })
      ).toHaveLength(2);
    });

    it('stepper buttons have tabIndex -1', () => {
      render(<Numberinput defaultValue={5} variant="stepper" />);
      const buttons = screen.getAllByRole('button');
      buttons.forEach(button => {
        expect(button).toHaveAttribute('tabindex', '-1');
      });
    });
  });

  // #1976: deleting the last digit put the value straight back, so the
  // field could never be cleared to type a new number.
  describe('Editing', () => {
    it('empties on Backspace and takes a new number', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(
        <Numberinput label="Quantity" defaultValue={8} onChange={onChange} />
      );
      const input = screen.getByRole('spinbutton', { name: 'Quantity' });
      await user.click(input);
      await user.keyboard('{End}{Backspace}');
      expect(input).toHaveValue(null);
      expect(onChange).not.toHaveBeenCalled();
      await user.keyboard('3');
      expect(input).toHaveValue(3);
      expect(onChange).toHaveBeenLastCalledWith(3);
    });

    it('takes a number typed over a selected one', async () => {
      const user = userEvent.setup();
      render(<Numberinput label="Quantity" defaultValue={8} />);
      const input = screen.getByRole('spinbutton', { name: 'Quantity' });
      await user.tripleClick(input);
      await user.keyboard('5');
      expect(input).toHaveValue(5);
    });

    it('puts the last value back when left empty', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      const onBlur = vi.fn();
      render(
        <Numberinput
          label="Quantity"
          value={8}
          onChange={onChange}
          onBlur={onBlur}
        />
      );
      const input = screen.getByRole('spinbutton', { name: 'Quantity' });
      await user.click(input);
      await user.clear(input);
      expect(input).toHaveValue(null);
      await user.tab();
      expect(input).toHaveValue(8);
      expect(onChange).not.toHaveBeenCalled();
      expect(onBlur).toHaveBeenCalledTimes(1);
    });

    it('submits the last value when Enter is pressed in an emptied field', async () => {
      const user = userEvent.setup();
      let submitted: FormDataEntryValue | null = null;
      render(
        <form
          onSubmit={event => {
            event.preventDefault();
            submitted = new FormData(event.currentTarget).get('qty');
          }}
        >
          <Numberinput label="Quantity" name="qty" defaultValue={8} />
          <button type="submit">Save</button>
        </form>
      );
      const input = screen.getByRole('spinbutton', { name: 'Quantity' });
      await user.click(input);
      await user.clear(input);
      await user.keyboard('{Enter}');
      expect(submitted).toBe('8');
      expect(input).toHaveValue(8);
    });

    it('shows a new value set from outside over a draft', async () => {
      const user = userEvent.setup();
      const { rerender } = render(
        <Numberinput label="Quantity" value={8} onChange={() => {}} />
      );
      const input = screen.getByRole('spinbutton', { name: 'Quantity' });
      await user.click(input);
      await user.clear(input);
      expect(input).toHaveValue(null);
      rerender(<Numberinput label="Quantity" value={20} onChange={() => {}} />);
      expect(input).toHaveValue(20);
    });

    it('keeps a value set from outside after it changes back', async () => {
      const user = userEvent.setup();
      const { rerender } = render(
        <Numberinput label="Quantity" value={8} onChange={() => {}} />
      );
      const input = screen.getByRole('spinbutton', { name: 'Quantity' });
      await user.click(input);
      await user.clear(input);
      rerender(<Numberinput label="Quantity" value={20} onChange={() => {}} />);
      rerender(<Numberinput label="Quantity" value={8} onChange={() => {}} />);
      expect(input).toHaveValue(8);
      expect(input).toHaveAttribute('aria-valuenow', '8');
    });

    it("puts the last value back on Enter beside a caller's onKeyDown", async () => {
      const user = userEvent.setup();
      const onKeyDown = vi.fn();
      render(
        <Numberinput label="Quantity" defaultValue={8} onKeyDown={onKeyDown} />
      );
      const input = screen.getByRole('spinbutton', { name: 'Quantity' });
      await user.click(input);
      await user.clear(input);
      expect(input).not.toHaveAttribute('aria-valuenow');
      await user.keyboard('{Enter}');
      expect(input).toHaveValue(8);
      expect(onKeyDown).toHaveBeenCalled();
    });

    it("gives a caller's onBlur the value it puts back", async () => {
      const user = userEvent.setup();
      let seen = '';
      render(
        <Numberinput
          label="Quantity"
          defaultValue={8}
          onBlur={event => {
            seen = event.target.value;
          }}
        />
      );
      const input = screen.getByRole('spinbutton', { name: 'Quantity' });
      await user.click(input);
      await user.clear(input);
      await user.tab();
      expect(seen).toBe('8');
    });

    it('waits for a number after a lone minus sign', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(
        <Numberinput label="Change" defaultValue={3} onChange={onChange} />
      );
      const input = screen.getByRole('spinbutton', { name: 'Change' });
      await user.tripleClick(input);
      await user.keyboard('-');
      expect(onChange).not.toHaveBeenCalled();
      await user.keyboard('5');
      expect(onChange).toHaveBeenLastCalledWith(-5);
      expect(input).toHaveValue(-5);
    });

    it('steps from the last value while empty', async () => {
      const user = userEvent.setup();
      render(<Numberinput label="Quantity" defaultValue={8} />);
      const input = screen.getByRole('spinbutton', { name: 'Quantity' });
      await user.click(input);
      await user.clear(input);
      await user.keyboard('{ArrowUp}');
      expect(input).toHaveValue(9);
    });

    // #2110: each keystroke was clamped, so with `min` 10 the `2` of `25`
    // became 10 and the `5` made it 105, clamped to 100.
    it('takes a number typed digit by digit through one below min', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(
        <Numberinput
          label="Quantity"
          min={10}
          max={100}
          defaultValue={50}
          onChange={onChange}
        />
      );
      const input = screen.getByRole('spinbutton', { name: 'Quantity' });
      await user.tripleClick(input);
      await user.keyboard('2');
      expect(input).toHaveValue(2);
      expect(onChange).not.toHaveBeenCalled();
      await user.keyboard('5');
      expect(input).toHaveValue(25);
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenLastCalledWith(25);
    });

    it('clamps a number outside min and max when the field is left', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      let seen = '';
      render(
        <Numberinput
          label="Quantity"
          min={0}
          max={100}
          defaultValue={50}
          onChange={onChange}
          onBlur={event => {
            seen = event.target.value;
          }}
        />
      );
      const input = screen.getByRole('spinbutton', { name: 'Quantity' });
      await user.tripleClick(input);
      await user.keyboard('150');
      expect(input).toHaveValue(150);
      expect(onChange).toHaveBeenLastCalledWith(15);
      await user.tab();
      expect(input).toHaveValue(100);
      expect(onChange).toHaveBeenLastCalledWith(100);
      expect(seen).toBe('100');
    });

    it('submits the clamped value when Enter is pressed over a number out of range', async () => {
      const user = userEvent.setup();
      let submitted: FormDataEntryValue | null = null;
      render(
        <form
          onSubmit={event => {
            event.preventDefault();
            submitted = new FormData(event.currentTarget).get('qty');
          }}
        >
          <Numberinput label="Quantity" name="qty" min={10} defaultValue={50} />
          <button type="submit">Save</button>
        </form>
      );
      const input = screen.getByRole('spinbutton', { name: 'Quantity' });
      await user.tripleClick(input);
      await user.keyboard('2{Enter}');
      expect(submitted).toBe('10');
      expect(input).toHaveValue(10);
    });

    it('judges the buttons from a number typed outside min and max', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(
        <Numberinput
          label="Quantity"
          min={10}
          max={100}
          defaultValue={100}
          onChange={onChange}
        />
      );
      const input = screen.getByRole('spinbutton', { name: 'Quantity' });
      const increase = screen.getByRole('button', { name: 'Increase value' });
      const decrease = screen.getByRole('button', { name: 'Decrease value' });
      expect(increase).toBeDisabled();
      await user.tripleClick(input);
      await user.keyboard('5');
      expect(increase).toBeEnabled();
      expect(decrease).toBeDisabled();
      await user.click(increase);
      expect(input).toHaveValue(10);
      expect(onChange).toHaveBeenLastCalledWith(10);
    });

    it('steps from a number typed outside min and max as a native input does', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(
        <Numberinput
          label="Quantity"
          min={10}
          max={100}
          defaultValue={50}
          onChange={onChange}
        />
      );
      const input = screen.getByRole('spinbutton', { name: 'Quantity' });
      await user.tripleClick(input);
      await user.keyboard('2{ArrowDown}');
      expect(input).toHaveValue(2);
      expect(onChange).not.toHaveBeenCalled();
      await user.keyboard('{ArrowUp}');
      expect(input).toHaveValue(10);
      expect(onChange).toHaveBeenLastCalledWith(10);
      await user.tripleClick(input);
      // The 12 on the way is in range, so it's reported as it's typed.
      await user.keyboard('120{ArrowUp}');
      expect(input).toHaveValue(120);
      expect(onChange).toHaveBeenLastCalledWith(12);
      await user.keyboard('{ArrowDown}');
      expect(input).toHaveValue(100);
      expect(onChange).toHaveBeenLastCalledWith(100);
    });

    it('lands an exponential step from far outside on the nearest bound', async () => {
      const user = userEvent.setup();
      render(
        <Numberinput
          label="Quantity"
          min={0}
          max={100}
          defaultValue={50}
          exponential
        />
      );
      const input = screen.getByRole('spinbutton', { name: 'Quantity' });
      await user.tripleClick(input);
      await user.keyboard('5000{ArrowDown}');
      expect(input).toHaveValue(100);
    });

    it('steps from a typed number that a new max brings into range', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      const { rerender } = render(
        <Numberinput
          label="Quantity"
          max={100}
          defaultValue={50}
          onChange={onChange}
        />
      );
      const input = screen.getByRole('spinbutton', { name: 'Quantity' });
      await user.tripleClick(input);
      await user.keyboard('120');
      rerender(
        <Numberinput
          label="Quantity"
          max={200}
          defaultValue={50}
          onChange={onChange}
        />
      );
      await user.keyboard('{ArrowUp}');
      expect(input).toHaveValue(121);
      expect(onChange).toHaveBeenLastCalledWith(121);
    });

    it('shows a value set from outside over a number out of range', () => {
      const { rerender } = render(
        <Numberinput label="Quantity" min={10} value={50} onChange={() => {}} />
      );
      const input = screen.getByRole('spinbutton', { name: 'Quantity' });
      fireEvent.change(input, { target: { value: '2' } });
      expect(input).toHaveValue(2);
      rerender(
        <Numberinput label="Quantity" min={10} value={30} onChange={() => {}} />
      );
      expect(input).toHaveValue(30);
    });
  });

  describe('Ref Forwarding', () => {
    it('forwards ref to input element', () => {
      const ref = React.createRef<HTMLInputElement>();
      render(<Numberinput defaultValue={5} ref={ref} />);
      expect(ref.current).toBeInstanceOf(HTMLInputElement);
    });

    it('can focus input via ref', () => {
      const ref = React.createRef<HTMLInputElement>();
      render(<Numberinput defaultValue={5} ref={ref} />);
      ref.current?.focus();
      expect(document.activeElement).toBe(ref.current);
    });
  });

  describe('Decimal Values', () => {
    it('handles decimal step values', async () => {
      const handleChange = vi.fn();
      render(<Numberinput value={1} step={0.5} onChange={handleChange} />);

      const incrementBtn = screen.getByRole('button', { name: /increase/i });
      await userEvent.click(incrementBtn);

      expect(handleChange).toHaveBeenCalledWith(1.5);
    });

    it('handles decimal input values', () => {
      const handleChange = vi.fn();
      render(<Numberinput value={1} onChange={handleChange} />);

      const input = screen.getByRole('spinbutton');
      fireEvent.change(input, { target: { value: '2.5' } });

      expect(handleChange).toHaveBeenCalledWith(2.5);
    });
  });

  describe('Loading State', () => {
    it('applies is-loading class to control div when isLoading is true', () => {
      const { container } = render(<Numberinput defaultValue={5} isLoading />);
      const expandedControl = container.querySelector('.control.is-expanded');
      expect(expandedControl).toHaveClass('is-loading');
    });

    it('does not apply is-loading class by default', () => {
      const { container } = render(<Numberinput defaultValue={5} />);
      const expandedControl = container.querySelector('.control.is-expanded');
      expect(expandedControl).not.toHaveClass('is-loading');
    });
  });

  describe('Input Color', () => {
    it('applies is-danger class to input when inputColor is danger', () => {
      render(<Numberinput defaultValue={5} inputColor="danger" />);
      const input = screen.getByRole('spinbutton');
      expect(input).toHaveClass('is-danger');
    });

    it('applies is-success class to input when inputColor is success', () => {
      render(<Numberinput defaultValue={5} inputColor="success" />);
      const input = screen.getByRole('spinbutton');
      expect(input).toHaveClass('is-success');
    });

    it('does not apply input color class by default', () => {
      render(<Numberinput defaultValue={5} />);
      const input = screen.getByRole('spinbutton');
      expect(input).not.toHaveClass('is-danger');
      expect(input).not.toHaveClass('is-success');
    });
  });

  describe('Exponential Step', () => {
    it('uses normal step when exponential is false', async () => {
      const handleChange = vi.fn();
      render(<Numberinput value={10} step={1} onChange={handleChange} />);

      const incrementBtn = screen.getByRole('button', { name: /increase/i });
      await userEvent.click(incrementBtn);

      expect(handleChange).toHaveBeenCalledWith(11);
    });

    it('scales step with value magnitude when exponential is true', async () => {
      const handleChange = vi.fn();
      render(
        <Numberinput value={10} step={1} exponential onChange={handleChange} />
      );

      const incrementBtn = screen.getByRole('button', { name: /increase/i });
      await userEvent.click(incrementBtn);

      // effectiveStep = 1 * max(1, floor(abs(10))) = 10
      expect(handleChange).toHaveBeenCalledWith(20);
    });

    it('uses minimum step of 1 at value 0 when exponential', async () => {
      const handleChange = vi.fn();
      render(
        <Numberinput value={0} step={1} exponential onChange={handleChange} />
      );

      const incrementBtn = screen.getByRole('button', { name: /increase/i });
      await userEvent.click(incrementBtn);

      // effectiveStep = 1 * max(1, floor(abs(0))) = 1 * max(1, 0) = 1
      expect(handleChange).toHaveBeenCalledWith(1);
    });

    it('scales step with negative value magnitude when exponential', async () => {
      const handleChange = vi.fn();
      render(
        <Numberinput value={-5} step={1} exponential onChange={handleChange} />
      );

      const incrementBtn = screen.getByRole('button', { name: /increase/i });
      await userEvent.click(incrementBtn);

      // effectiveStep = 1 * max(1, floor(abs(-5))) = 1 * 5 = 5
      expect(handleChange).toHaveBeenCalledWith(0);
    });
  });

  describe('Light and Dark Colors', () => {
    it('applies is-light class to buttons', () => {
      render(<Numberinput defaultValue={5} color="light" />);
      const buttons = screen.getAllByRole('button');
      buttons.forEach(button => {
        expect(button).toHaveClass('is-light');
      });
    });

    it('applies is-dark class to buttons', () => {
      render(<Numberinput defaultValue={5} color="dark" />);
      const buttons = screen.getAllByRole('button');
      buttons.forEach(button => {
        expect(button).toHaveClass('is-dark');
      });
    });
  });

  describe('Bare Mode', () => {
    it('renders without field wrapper in bare mode', () => {
      const { container } = render(<Numberinput defaultValue={5} bare />);
      expect(container.firstChild).not.toHaveClass('field');
      expect(container.firstChild).toHaveClass('numberinput');
      expect(container.firstChild).toHaveStyle({ display: 'contents' });
    });

    it('renders controls as layout children', () => {
      const { container } = render(<Numberinput defaultValue={5} bare />);
      const controls = container.querySelectorAll('.control');
      expect(controls).toHaveLength(3);
    });

    it('still functions in bare mode (increment/decrement)', async () => {
      const handleChange = vi.fn();
      render(<Numberinput value={5} bare onChange={handleChange} />);

      const incrementBtn = screen.getByRole('button', { name: /increase/i });
      await userEvent.click(incrementBtn);
      expect(handleChange).toHaveBeenCalledWith(6);

      handleChange.mockClear();
      const decrementBtn = screen.getByRole('button', { name: /decrease/i });
      await userEvent.click(decrementBtn);
      expect(handleChange).toHaveBeenCalledWith(4);
    });

    it('renders bare mode with controls on the left in dec/inc/input order', () => {
      const { container } = render(
        <Numberinput defaultValue={5} bare controlsPosition="left" />
      );
      const wrapper = container.firstChild as HTMLElement;
      expect(wrapper).toHaveClass('numberinput');
      expect(wrapper).toHaveClass('controls-left');
      expect(wrapper).toHaveStyle({ display: 'contents' });
      const controls = wrapper.querySelectorAll('.control');
      expect(controls).toHaveLength(3);
      expect(controls[0].querySelector('button')).toHaveAttribute(
        'aria-label',
        'Decrease value'
      );
      expect(controls[1].querySelector('button')).toHaveAttribute(
        'aria-label',
        'Increase value'
      );
      expect(controls[2].querySelector('input')).toBeInTheDocument();
    });

    it('renders bare mode with controls on the right in input/dec/inc order', () => {
      const { container } = render(
        <Numberinput defaultValue={5} bare controlsPosition="right" />
      );
      const wrapper = container.firstChild as HTMLElement;
      expect(wrapper).toHaveClass('numberinput');
      expect(wrapper).toHaveClass('controls-right');
      expect(wrapper).toHaveStyle({ display: 'contents' });
      const controls = wrapper.querySelectorAll('.control');
      expect(controls).toHaveLength(3);
      expect(controls[0].querySelector('input')).toBeInTheDocument();
      expect(controls[1].querySelector('button')).toHaveAttribute(
        'aria-label',
        'Decrease value'
      );
      expect(controls[2].querySelector('button')).toHaveAttribute(
        'aria-label',
        'Increase value'
      );
    });

    // A `.control` stacks its children, so bare controls inside one sit in a
    // column instead of joining the Field's row.
    it.each([
      ['plusminus', {}, 'is-grouped'],
      ['compact', { compact: true }, 'has-addons'],
    ])(
      'keeps its own %s row inside Field > Control',
      (_name, props, rowClass) => {
        const { container } = render(
          <Field>
            <Control>
              <Numberinput defaultValue={5} {...props} />
            </Control>
          </Field>
        );
        const root = container.querySelector('.numberinput') as HTMLElement;
        expect(root.parentElement).toHaveClass('control');
        expect(root).toHaveClass('field', rowClass);
        expect(root).not.toHaveStyle({ display: 'contents' });
        expect(root.querySelectorAll(':scope > .control')).toHaveLength(3);
        expect(container.querySelectorAll('.field')).toHaveLength(2);
      }
    );

    it('still goes bare inside Field > Control when bare is set', () => {
      const { container } = render(
        <Field>
          <Control>
            <Numberinput defaultValue={5} bare />
          </Control>
        </Field>
      );
      const root = container.querySelector('.numberinput') as HTMLElement;
      expect(root).not.toHaveClass('field');
      expect(root).toHaveStyle({ display: 'contents' });
    });

    // The docs and stories pass `bare={false}` where the Field lays out no row.
    it.each([
      [
        'a plain Field',
        (child: React.ReactElement) => <Field>{child}</Field>,
        'field',
      ],
      [
        'Field.Body',
        (child: React.ReactElement) => (
          <Field horizontal label="Quantity">
            <Field.Body>{child}</Field.Body>
          </Field>
        ),
        'field-body',
      ],
    ])(
      'keeps its own row in %s when bare is false',
      (_name, wrap, parentClass) => {
        const { container } = render(
          wrap(<Numberinput defaultValue={5} bare={false} />)
        );
        const root = container.querySelector('.numberinput') as HTMLElement;
        expect(root.parentElement).toHaveClass(parentClass);
        expect(root).toHaveClass('field', 'is-grouped');
        expect(root).not.toHaveStyle({ display: 'contents' });
        expect(root.querySelectorAll(':scope > .control')).toHaveLength(3);
      }
    );

    it('still joins the row of a Field it sits in directly', () => {
      const { container } = render(
        <Field hasAddons>
          <Numberinput defaultValue={5} />
        </Field>
      );
      const root = container.querySelector('.numberinput') as HTMLElement;
      expect(root.parentElement).toHaveClass('field', 'has-addons');
      expect(root).not.toHaveClass('field');
      expect(root).toHaveStyle({ display: 'contents' });
    });

    it('keeps its Field and row in a Control with no Field around it', () => {
      const { container } = render(
        <Control>
          <Numberinput defaultValue={5} />
        </Control>
      );
      const root = container.querySelector('.numberinput') as HTMLElement;
      expect(root).toHaveClass('field', 'is-grouped');
      expect(root.parentElement).toHaveClass('field');
      expect(root.parentElement?.parentElement).toHaveClass('control');
    });
  });

  describe('Message (help text)', () => {
    it('renders message as a help paragraph', () => {
      const { container } = render(
        <Numberinput defaultValue={5} message="Helpful hint" />
      );
      const help = container.querySelector('p.help');
      expect(help).toBeInTheDocument();
      expect(help).toHaveTextContent('Helpful hint');
    });

    it('applies messageColor class to help paragraph', () => {
      const { container } = render(
        <Numberinput
          defaultValue={5}
          message="Bad value"
          messageColor="danger"
        />
      );
      const help = container.querySelector('p.help');
      expect(help).toHaveClass('is-danger');
    });

    it('renders message inline (no extra Field) when inside an existing Field', () => {
      const { container } = render(
        <Field>
          <Numberinput defaultValue={5} bare={false} message="Inline help" />
        </Field>
      );
      // Only one .field wrapper — the outer Field — and the help is inside it.
      const fields = container.querySelectorAll('.field');
      // The Numberinput itself adds .field class to its wrapper too,
      // but since insideField=true and bare=false, no extra <Field> is rendered.
      // We just assert the help text is present once.
      expect(fields.length).toBeGreaterThanOrEqual(1);
      const helps = container.querySelectorAll('p.help');
      expect(helps).toHaveLength(1);
      expect(helps[0]).toHaveTextContent('Inline help');
    });

    it('renders stepper message inline when inside an existing Field', () => {
      const { container } = render(
        <Field>
          <Numberinput
            defaultValue={5}
            variant="stepper"
            message="Stepper hint"
          />
        </Field>
      );
      const helps = container.querySelectorAll('p.help');
      expect(helps).toHaveLength(1);
      expect(helps[0]).toHaveTextContent('Stepper hint');
    });
  });

  describe('Combined Ref Callback', () => {
    it('invokes function refs with the input node', () => {
      const refFn = vi.fn();
      render(<Numberinput defaultValue={5} ref={refFn} />);
      expect(refFn).toHaveBeenCalled();
      const lastCallArg = refFn.mock.calls[refFn.mock.calls.length - 1][0];
      expect(lastCallArg).toBeInstanceOf(HTMLInputElement);
    });
  });

  describe('Branch Coverage Edge Cases', () => {
    it('renders with no value or defaultValue (currentValue undefined)', () => {
      render(<Numberinput />);
      const input = screen.getByRole('spinbutton');
      expect(input).toBeInTheDocument();
      // value falls back to '' when currentValue is undefined
      expect(input).toHaveValue(null);
      expect(input).not.toHaveAttribute('aria-valuenow');
    });

    it('uses exponential step when currentValue is undefined', async () => {
      const handleChange = vi.fn();
      render(<Numberinput step={1} exponential onChange={handleChange} />);
      const incrementBtn = screen.getByRole('button', { name: /increase/i });
      await userEvent.click(incrementBtn);
      // (currentValue ?? 0) + step * max(1, floor(abs(0))) = 0 + 1 = 1
      expect(handleChange).toHaveBeenCalledWith(1);
    });

    it('does not clamp value when no min/max is set', async () => {
      const handleChange = vi.fn();
      render(<Numberinput value={5} onChange={handleChange} />);
      const decrementBtn = screen.getByRole('button', { name: /decrease/i });
      await userEvent.click(decrementBtn);
      // No min, no max — value passes through untouched
      expect(handleChange).toHaveBeenCalledWith(4);
    });

    it('does not clamp when min is set but value is above min', async () => {
      const handleChange = vi.fn();
      render(<Numberinput value={10} min={0} onChange={handleChange} />);
      const decrementBtn = screen.getByRole('button', { name: /decrease/i });
      await userEvent.click(decrementBtn);
      expect(handleChange).toHaveBeenCalledWith(9);
    });

    it('does not clamp when max is set but value is below max', async () => {
      const handleChange = vi.fn();
      render(<Numberinput value={1} max={10} onChange={handleChange} />);
      const incrementBtn = screen.getByRole('button', { name: /increase/i });
      await userEvent.click(incrementBtn);
      expect(handleChange).toHaveBeenCalledWith(2);
    });

    it('ignores keys other than ArrowUp/ArrowDown', () => {
      const handleChange = vi.fn();
      render(<Numberinput value={5} onChange={handleChange} />);
      const input = screen.getByRole('spinbutton');
      fireEvent.keyDown(input, { key: 'Enter' });
      fireEvent.keyDown(input, { key: 'a' });
      expect(handleChange).not.toHaveBeenCalled();
    });
  });

  describe('Integration', () => {
    it('handles negative values', () => {
      const handleChange = vi.fn();
      render(<Numberinput value={-5} onChange={handleChange} />);

      const incrementBtn = screen.getByRole('button', { name: /increase/i });
      fireEvent.click(incrementBtn);

      expect(handleChange).toHaveBeenCalledWith(-4);
    });

    it('handles zero value', () => {
      render(<Numberinput defaultValue={0} />);
      const input = screen.getByRole('spinbutton');
      expect(input).toHaveValue(0);
    });

    it('ignores NaN input', () => {
      const handleChange = vi.fn();
      render(<Numberinput value={5} onChange={handleChange} />);

      const input = screen.getByRole('spinbutton');
      fireEvent.change(input, { target: { value: 'not a number' } });

      expect(handleChange).not.toHaveBeenCalled();
    });
  });
});

describe('Numberinput label association (#368)', () => {
  it('associates the label with the number input (plusminus)', () => {
    const { container } = render(<Numberinput label="Quantity" />);
    const input = screen.getByLabelText('Quantity');
    expect(input).toHaveAttribute('type', 'number');
    expect(input.id).toBeTruthy();
    expect(container.querySelector('label.label')).toHaveAttribute(
      'for',
      input.id
    );
  });

  it('associates the label in the stepper variant', () => {
    const { container } = render(
      <Numberinput label="Quantity" variant="stepper" />
    );
    const input = screen.getByLabelText('Quantity');
    expect(input).toHaveAttribute('type', 'number');
    expect(container.querySelector('label.label')).toHaveAttribute(
      'for',
      input.id
    );
  });

  it('renders no label and injects no id in bare mode', () => {
    const { container } = render(<Numberinput bare label="Quantity" />);
    expect(container.querySelector('label')).not.toBeInTheDocument();
    expect(container.querySelector('input[type="number"]')).not.toHaveAttribute(
      'id'
    );
  });

  it('injects no id without a label', () => {
    const { container } = render(<Numberinput />);
    expect(container.querySelector('input[type="number"]')).not.toHaveAttribute(
      'id'
    );
  });

  it("takes the outer Field's label in place of its own, which it drops (#939)", () => {
    const { container } = render(
      <Field label="Outer">
        <Numberinput label="Dropped" />
      </Field>
    );
    expect(container.querySelectorAll('label').length).toBe(1);
    expect(screen.getByRole('spinbutton', { name: 'Outer' })).toBe(
      container.querySelector('input[type="number"]')
    );
  });
});

describe('NumberInput deprecated alias', () => {
  it('is the same component as Numberinput', () => {
    expect(NumberInput).toBe(Numberinput);
  });

  it('renders via the alias', () => {
    const { container } = render(<NumberInput value={5} />);
    expect(container.querySelector('input[type="number"]')).toHaveValue(5);
  });
});

describe('an unnamed Numberinput in development (#2201)', () => {
  beforeEach(() => {
    resetDevWarnings();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  /** The warnings about a Numberinput with no name. */
  const unnamedWarnings = () =>
    vi
      .mocked(console.warn)
      .mock.calls.filter(([message]) =>
        String(message).includes('<Numberinput> has no accessible name')
      );

  it.each([
    ['plusminus', {}],
    ['stepper', { variant: 'stepper' as const }],
  ])('warns once about a %s Numberinput nothing names', (_variant, props) => {
    render(
      <>
        <Numberinput defaultValue={1} {...props} />
        <Numberinput defaultValue={2} {...props} />
      </>
    );
    expect(screen.getAllByRole('spinbutton')[0]).toHaveAccessibleName('');
    expect(unnamedWarnings()).toEqual([
      [expect.stringMatching(/label, aria-label or aria-labelledby/)],
    ]);
  });

  it.each([
    ['its own label', () => <Numberinput label="Quantity" />],
    ['an aria-label', () => <Numberinput aria-label="Quantity" />],
    [
      'an outer Field label',
      () => (
        <Field label="Quantity">
          <Numberinput />
        </Field>
      ),
    ],
    [
      'a Field label wired by hand in a row of addons',
      () => (
        <Field hasAddons label="Quantity" labelProps={{ htmlFor: 'qty' }}>
          <Numberinput id="qty" />
        </Field>
      ),
    ],
    [
      'a <label htmlFor> of its own',
      () => (
        <>
          <label htmlFor="qty">Quantity</label>
          <Numberinput id="qty" />
        </>
      ),
    ],
  ])('stays quiet about a Numberinput named by %s', (_how, element) => {
    render(element());
    expect(screen.getByRole('spinbutton')).toHaveAccessibleName('Quantity');
    expect(unnamedWarnings()).toEqual([]);
  });

  it('says so when a bare Numberinput outside a Field drops its label', () => {
    render(<Numberinput bare label="Quantity" />);
    expect(screen.getByRole('spinbutton')).toHaveAccessibleName('');
    expect(unnamedWarnings()).toEqual([
      [expect.stringMatching(/bare plusminus Numberinput outside a Field/)],
    ]);
  });

  it('stays quiet about a bare Numberinput with a placeholder', () => {
    render(
      <Field hasAddons>
        <Numberinput bare placeholder="Enter a number" />
      </Field>
    );
    expect(unnamedWarnings()).toEqual([]);
  });
});
