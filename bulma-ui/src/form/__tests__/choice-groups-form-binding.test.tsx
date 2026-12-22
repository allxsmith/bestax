import { createRef } from 'react';
import type React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { Checkbox } from '../Checkbox';
import { CheckboxCard } from '../CheckboxCard';
import { Checkboxes } from '../Checkboxes';
import { Field } from '../Field';
import { Fieldset } from '../Fieldset';
import { Radio } from '../Radio';
import { RadioCard } from '../RadioCard';
import { Radios } from '../Radios';

// What a form library needs from a group of choices (#2923): a ref on the
// group element, `onFocus` and `onBlur` for the group as a whole, and a
// `disabled` for every choice at once. Both groups take the same props, so
// each case runs for both.
const groups = [
  {
    name: 'Checkboxes',
    Group: Checkboxes,
    Choice: Checkbox,
    Card: CheckboxCard,
    role: 'group',
    choiceRole: 'checkbox',
  },
  {
    name: 'Radios',
    Group: Radios,
    Choice: Radio,
    Card: RadioCard,
    role: 'radiogroup',
    choiceRole: 'radio',
  },
] as const;

type GroupRef = HTMLDivElement | HTMLFieldSetElement;

describe.each(groups)(
  '$name as a form control',
  ({ Group, Choice, Card, role, choiceRole }) => {
    const choice = (name: string) => screen.getByRole(choiceRole, { name });
    const focus = (el: HTMLElement) => act(() => el.focus());
    const choices = (
      <>
        <Choice value="a">Alpha</Choice>
        <Choice value="b">Beta</Choice>
      </>
    );

    describe('ref', () => {
      test('holds the group <div>', () => {
        const ref = createRef<GroupRef>();
        render(
          <Group ref={ref} aria-label="Pick">
            {choices}
          </Group>
        );
        expect(ref.current).toBe(screen.getByRole(role));
        expect(ref.current?.localName).toBe('div');
      });

      test('takes a ref typed for the <div> alone', () => {
        const ref = createRef<HTMLDivElement>();
        render(
          <Group ref={ref} aria-label="Pick">
            {choices}
          </Group>
        );
        expect(ref.current).toBe(screen.getByRole(role));
      });

      test('holds the <fieldset> a group with a Field of its own renders', () => {
        const ref = createRef<GroupRef>();
        render(
          <Group ref={ref} as="fieldset" label="Pick">
            {choices}
          </Group>
        );
        expect(ref.current?.localName).toBe('fieldset');
        expect(ref.current).toBe(screen.getByRole(role, { name: 'Pick' }));
      });

      test('holds the <fieldset> inside an outer Field', () => {
        const ref = createRef<GroupRef>();
        render(
          <Field label="Pick">
            <Group ref={ref} as="fieldset">
              {choices}
            </Group>
          </Field>
        );
        expect(ref.current?.localName).toBe('fieldset');
        expect(ref.current).toBe(screen.getByRole(role));
      });
    });

    describe('onFocus and onBlur', () => {
      test('fire once for the group, not for each choice', () => {
        const onFocus = vi.fn();
        const onBlur = vi.fn();
        render(
          <>
            <Group aria-label="Pick" onFocus={onFocus} onBlur={onBlur}>
              {choices}
            </Group>
            <button>Outside</button>
          </>
        );
        focus(choice('Alpha'));
        expect(onFocus).toHaveBeenCalledTimes(1);
        // What Tab does between boxes, and an arrow key between radios.
        focus(choice('Beta'));
        focus(choice('Alpha'));
        expect(onFocus).toHaveBeenCalledTimes(1);
        expect(onBlur).not.toHaveBeenCalled();
        focus(screen.getByRole('button', { name: 'Outside' }));
        expect(onBlur).toHaveBeenCalledTimes(1);
        expect(onBlur.mock.calls[0][0].target).toBe(choice('Alpha'));
        expect(onFocus.mock.calls[0][0].target).toBe(choice('Alpha'));
      });

      test('fire for the <fieldset> a group with a Field of its own renders', () => {
        const onFocus = vi.fn();
        // React clears `currentTarget` once the handler returns.
        const blurredOn: EventTarget[] = [];
        const onBlur = vi.fn((event: React.FocusEvent) => {
          blurredOn.push(event.currentTarget);
        });
        render(
          <>
            <Group as="fieldset" label="Pick" onFocus={onFocus} onBlur={onBlur}>
              {choices}
            </Group>
            <button>Outside</button>
          </>
        );
        focus(choice('Alpha'));
        focus(choice('Beta'));
        focus(screen.getByRole('button', { name: 'Outside' }));
        expect(onFocus).toHaveBeenCalledTimes(1);
        expect(onBlur).toHaveBeenCalledTimes(1);
        expect(blurredOn).toEqual([screen.getByRole(role)]);
      });
    });

    // A press on a label drops focus to the page before the click puts it
    // on the label's input, which the group would read as leaving and
    // coming back. `fireEvent` returns false for a cancelled event.
    describe('a mouse press on a label', () => {
      const label = (name: string) => screen.getByText(name);

      test('is cancelled while the group reports focus, so focus stays', () => {
        render(
          <Group aria-label="Pick" onBlur={() => {}}>
            {choices}
          </Group>
        );
        focus(choice('Alpha'));
        expect(fireEvent.mouseDown(label('Beta'))).toBe(false);
      });

      test('is cancelled with only onFocus set', () => {
        render(
          <Group aria-label="Pick" onFocus={() => {}}>
            {choices}
          </Group>
        );
        focus(choice('Alpha'));
        expect(fireEvent.mouseDown(label('Beta'))).toBe(false);
      });

      test('is cancelled on the <fieldset> a group with a Field of its own renders', () => {
        render(
          <Group as="fieldset" label="Pick" onBlur={() => {}}>
            {choices}
          </Group>
        );
        focus(choice('Alpha'));
        expect(fireEvent.mouseDown(label('Beta'))).toBe(false);
        // The legend is no choice's label.
        expect(fireEvent.mouseDown(label('Pick'))).toBe(true);
      });

      test('is left alone while focus is outside the group', () => {
        render(
          <>
            <button>Outside</button>
            <Group aria-label="Pick" onBlur={() => {}}>
              {choices}
            </Group>
          </>
        );
        expect(fireEvent.mouseDown(label('Beta'))).toBe(true);
        focus(screen.getByRole('button', { name: 'Outside' }));
        expect(fireEvent.mouseDown(label('Beta'))).toBe(true);
      });

      test('is left alone in a group that reports no focus', () => {
        render(<Group aria-label="Pick">{choices}</Group>);
        focus(choice('Alpha'));
        expect(fireEvent.mouseDown(label('Beta'))).toBe(true);
      });

      test('is left alone on the input and on a link in the label', () => {
        render(
          <Group aria-label="Pick" onBlur={() => {}}>
            <Choice value="a">
              Alpha, with <a href="#terms">terms</a>
            </Choice>
          </Group>
        );
        focus(screen.getByRole(choiceRole));
        expect(fireEvent.mouseDown(screen.getByRole(choiceRole))).toBe(true);
        expect(fireEvent.mouseDown(screen.getByRole('link'))).toBe(true);
      });

      test('is left alone outside a label', () => {
        render(
          <Group aria-label="Pick" onBlur={() => {}}>
            {choices}
            <span>Between</span>
          </Group>
        );
        focus(choice('Alpha'));
        expect(fireEvent.mouseDown(label('Between'))).toBe(true);
      });

      test('is left alone on a label that is around the group', () => {
        render(
          <label>
            <Group aria-label="Pick" onBlur={() => {}}>
              {choices}
              <span>Between</span>
            </Group>
          </label>
        );
        // The outer label names every choice, so they're found by role alone.
        focus(screen.getAllByRole(choiceRole)[0]);
        expect(fireEvent.mouseDown(label('Between'))).toBe(true);
      });

      test("runs the caller's onMouseDown first", () => {
        // Read in the handler: the group cancels the same event after it.
        const onMouseDown = vi.fn(
          (event: React.MouseEvent) => event.defaultPrevented
        );
        render(
          <Group aria-label="Pick" onBlur={() => {}} {...{ onMouseDown }}>
            {choices}
          </Group>
        );
        focus(choice('Alpha'));
        expect(fireEvent.mouseDown(label('Beta'))).toBe(false);
        expect(onMouseDown).toHaveBeenCalledTimes(1);
        expect(onMouseDown).toHaveReturnedWith(false);
      });
    });

    describe('disabled', () => {
      test('disables every choice, cards too', () => {
        render(
          <Group aria-label="Pick" disabled>
            {choices}
            <Card value="c" title="Gamma" />
          </Group>
        );
        for (const input of screen.getAllByRole(choiceRole)) {
          expect(input).toBeDisabled();
        }
        expect(screen.getAllByRole(choiceRole)).toHaveLength(3);
      });

      test('puts no disabled attribute on the <div>', () => {
        render(
          <Group aria-label="Pick" disabled>
            {choices}
          </Group>
        );
        expect(screen.getByRole(role)).not.toHaveAttribute('disabled');
      });

      test('leaves the choices enabled when unset or false', () => {
        const { rerender } = render(<Group aria-label="Pick">{choices}</Group>);
        expect(choice('Alpha')).toBeEnabled();
        rerender(
          <Group aria-label="Pick" disabled={false}>
            {choices}
          </Group>
        );
        expect(choice('Alpha')).toBeEnabled();
      });

      test("a choice's own disabled={false} keeps it enabled", () => {
        render(
          <Group aria-label="Pick" disabled>
            <Choice value="a" disabled={false}>
              Alpha
            </Choice>
            <Choice value="b">Beta</Choice>
          </Group>
        );
        expect(choice('Alpha')).toBeEnabled();
        expect(choice('Beta')).toBeDisabled();
      });

      test('follows a disabled Fieldset when unset', () => {
        render(
          <Fieldset disabled legend="Section">
            <Group aria-label="Pick">{choices}</Group>
          </Fieldset>
        );
        // The prop each choice renders, beyond what the browser inherits.
        expect(choice('Alpha')).toHaveAttribute('disabled');
      });

      test('disabled={false} wins over a disabled Fieldset for the choices', () => {
        render(
          <Fieldset disabled legend="Section">
            <Group aria-label="Pick" disabled={false}>
              {choices}
            </Group>
          </Fieldset>
        );
        expect(choice('Alpha')).not.toHaveAttribute('disabled');
      });

      test.each([
        ['with a Field of its own', { label: 'Pick' }],
        ['without one', { 'aria-label': 'Pick' }],
      ])('sets the native attribute on a <fieldset> %s', (_, naming) => {
        const { rerender } = render(
          <Group as="fieldset" {...naming} disabled>
            {choices}
          </Group>
        );
        expect(screen.getByRole(role)).toHaveAttribute('disabled');
        expect(choice('Alpha')).toBeDisabled();
        rerender(
          <Group as="fieldset" {...naming} disabled={false}>
            {choices}
          </Group>
        );
        expect(screen.getByRole(role)).not.toHaveAttribute('disabled');
        expect(choice('Alpha')).toBeEnabled();
      });
    });
  }
);
