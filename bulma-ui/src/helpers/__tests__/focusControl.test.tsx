import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import { focusControl } from '../focusControl';
import { focusControl as exported } from '../../index';
import { Calendar } from '../../form/Calendar';
import { Checkbox } from '../../form/Checkbox';
import { Checkboxes } from '../../form/Checkboxes';
import { ColorPicker } from '../../form/ColorPicker';
import { Combobox } from '../../form/Combobox';
import { Input } from '../../form/Input';
import { Radio } from '../../form/Radio';
import { Radios } from '../../form/Radios';
import { Rate } from '../../form/Rate';

describe('focusControl', () => {
  test('is exported from the package', () => {
    expect(exported).toBe(focusControl);
  });

  test('does nothing for null and undefined', () => {
    render(<button>Stay</button>);
    screen.getByRole('button').focus();
    expect(focusControl(null)).toBe(false);
    expect(focusControl(undefined)).toBe(false);
    expect(screen.getByRole('button')).toHaveFocus();
  });

  test('focuses an element that takes focus itself', () => {
    const ref = createRef<HTMLInputElement>();
    render(<Input ref={ref} aria-label="Name" />);
    expect(focusControl(ref.current)).toBe(true);
    expect(screen.getByRole('textbox')).toHaveFocus();
  });

  test('focuses an element with a tabindex rather than a part inside it', () => {
    render(
      <div tabIndex={-1} data-testid="box">
        <button>Inside</button>
      </div>
    );
    expect(focusControl(screen.getByTestId('box'))).toBe(true);
    expect(screen.getByTestId('box')).toHaveFocus();
  });

  test('says an element that already has focus took it', () => {
    render(<button>Here</button>);
    screen.getByRole('button').focus();
    expect(focusControl(screen.getByRole('button'))).toBe(true);
    expect(screen.getByRole('button')).toHaveFocus();
  });

  test('focuses the first tab stop inside an element that takes none', () => {
    render(
      <div data-testid="box">
        <span>Text</span>
        <button>First</button>
        <button>Second</button>
      </div>
    );
    expect(focusControl(screen.getByTestId('box'))).toBe(true);
    expect(screen.getByRole('button', { name: 'First' })).toHaveFocus();
  });

  test('passes over disabled, hidden, inert and tabindex -1 parts', () => {
    render(
      <div data-testid="box">
        <button disabled>Disabled</button>
        <button style={{ display: 'none' }}>Hidden</button>
        <input type="hidden" />
        <div ref={node => node?.setAttribute('inert', '')}>
          <button>Inert</button>
        </div>
        <button tabIndex={-1}>Skipped</button>
        <button>Usable</button>
      </div>
    );
    expect(focusControl(screen.getByTestId('box'))).toBe(true);
    expect(screen.getByRole('button', { name: 'Usable' })).toHaveFocus();
  });

  test('returns false and leaves focus alone when nothing takes it', () => {
    render(
      <>
        <button>Outside</button>
        <div data-testid="box">
          <button disabled>Disabled</button>
        </div>
        <input aria-label="Off" disabled />
      </>
    );
    screen.getByRole('button', { name: 'Outside' }).focus();
    expect(focusControl(screen.getByTestId('box'))).toBe(false);
    expect(focusControl(screen.getByRole('textbox'))).toBe(false);
    expect(screen.getByRole('button', { name: 'Outside' })).toHaveFocus();
  });

  test('leaves focus on a part inside the element that already has it', () => {
    render(
      <div data-testid="box">
        <button>First</button>
        <button>Second</button>
      </div>
    );
    screen.getByRole('button', { name: 'Second' }).focus();
    expect(focusControl(screen.getByTestId('box'))).toBe(true);
    expect(screen.getByRole('button', { name: 'Second' })).toHaveFocus();
  });

  test('leaves focus on a part inside an element that could take it', () => {
    render(
      <div tabIndex={-1} data-testid="box">
        <button>Inside</button>
      </div>
    );
    screen.getByRole('button').focus();
    expect(focusControl(screen.getByTestId('box'))).toBe(true);
    expect(screen.getByRole('button')).toHaveFocus();
  });

  test('counts focus the element hands on, without moving it again', () => {
    render(
      <>
        <div
          tabIndex={-1}
          data-testid="box"
          onFocus={event => {
            if (event.target === event.currentTarget) {
              screen.getByRole('button', { name: 'Elsewhere' }).focus();
            }
          }}
        >
          <button>Inside</button>
        </div>
        <button>Elsewhere</button>
      </>
    );
    expect(focusControl(screen.getByTestId('box'))).toBe(true);
    expect(screen.getByRole('button', { name: 'Elsewhere' })).toHaveFocus();
  });

  test('leaves an aria-disabled element alone, though it could take focus', () => {
    const ref = createRef<HTMLDivElement>();
    render(<Rate ref={ref} aria-label="Rating" disabled />);
    expect(ref.current).toHaveAttribute('tabindex', '-1');
    expect(focusControl(ref.current)).toBe(false);
    expect(document.body).toHaveFocus();
  });

  test('focuses a part before an element around it that a script can focus', () => {
    // A box that scrolls takes a script's focus in some browsers with no
    // tabindex. jsdom has none of those, so the box here says it does.
    render(
      <div data-testid="box">
        <button>Inside</button>
      </div>
    );
    const box = screen.getByTestId('box');
    const focusBox = vi.spyOn(box, 'focus');
    expect(focusControl(box)).toBe(true);
    expect(screen.getByRole('button')).toHaveFocus();
    expect(focusBox).not.toHaveBeenCalled();
  });

  test('never moves focus to the element around the parts', () => {
    render(<div data-testid="box">Nothing to focus</div>);
    expect(focusControl(screen.getByTestId('box'))).toBe(false);
    expect(document.body).toHaveFocus();
  });

  test('focuses the part inside a shadow root', () => {
    render(<div data-testid="host" />);
    const host = screen.getByTestId('host');
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = '<button>In shadow</button>';
    expect(focusControl(host)).toBe(true);
    expect(root.activeElement).toBe(root.querySelector('button'));
  });

  describe('with the controls whose parts sit inside another element', () => {
    test('Combobox with data: the input', () => {
      const ref = createRef<HTMLDivElement>();
      render(
        <Combobox
          ref={ref}
          aria-label="Fruit"
          data={[{ value: 'apple', label: 'Apple' }]}
        />
      );
      expect(ref.current).not.toBe(screen.getByRole('combobox'));
      expect(focusControl(ref.current)).toBe(true);
      expect(screen.getByRole('combobox')).toHaveFocus();
    });

    test('Calendar: a tab stop inside the calendar', () => {
      const ref = createRef<HTMLDivElement>();
      render(<Calendar ref={ref} aria-label="Date" />);
      expect(focusControl(ref.current)).toBe(true);
      expect(ref.current).toContainElement(
        document.activeElement as HTMLElement
      );
      expect(ref.current).not.toHaveFocus();
    });

    test('ColorPicker: a tab stop inside the picker', () => {
      const ref = createRef<HTMLDivElement>();
      render(<ColorPicker ref={ref} aria-label="Accent" />);
      expect(focusControl(ref.current)).toBe(true);
      expect(ref.current).toContainElement(
        document.activeElement as HTMLElement
      );
      expect(ref.current).not.toHaveFocus();
    });

    test('Checkboxes: the first enabled box', () => {
      render(
        <Checkboxes aria-label="Toppings">
          <Checkbox disabled>Olives</Checkbox>
          <Checkbox>Peppers</Checkbox>
          <Checkbox>Onions</Checkbox>
        </Checkboxes>
      );
      expect(focusControl(screen.getByRole('group'))).toBe(true);
      expect(screen.getByRole('checkbox', { name: 'Peppers' })).toHaveFocus();
    });

    test('Radios: the checked radio, where Tab lands in the group', () => {
      render(
        <Radios aria-label="Size" name="size" defaultValue="medium">
          <Radio value="small">Small</Radio>
          <Radio value="medium">Medium</Radio>
          <Radio value="large">Large</Radio>
        </Radios>
      );
      expect(focusControl(screen.getByRole('radiogroup'))).toBe(true);
      expect(screen.getByRole('radio', { name: 'Medium' })).toHaveFocus();
    });

    test('Radios: the first radio when none is checked', () => {
      render(
        <Radios aria-label="Size" name="size">
          <Radio value="small">Small</Radio>
          <Radio value="medium">Medium</Radio>
        </Radios>
      );
      expect(focusControl(screen.getByRole('radiogroup'))).toBe(true);
      expect(screen.getByRole('radio', { name: 'Small' })).toHaveFocus();
    });
  });
});
