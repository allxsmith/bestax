import type React from 'react';
import { act, render, screen } from '@testing-library/react';
import { createPortal } from 'react-dom';
import { useFocusWithin } from '../useFocusWithin';

const Group = ({
  onFocus,
  onBlur,
}: {
  onFocus?: React.FocusEventHandler<HTMLDivElement>;
  onBlur?: React.FocusEventHandler<HTMLDivElement>;
}) => {
  const handlers = useFocusWithin(onFocus, onBlur);
  return (
    <>
      <button>Before</button>
      <div data-testid="group" {...handlers}>
        <button>One</button>
        <button>Two</button>
      </div>
      <button>After</button>
    </>
  );
};

const focus = (name: string) =>
  act(() => screen.getByRole('button', { name }).focus());

describe('useFocusWithin', () => {
  test('calls onFocus once as focus comes in, and not between the parts', () => {
    const onFocus = vi.fn();
    render(<Group onFocus={onFocus} />);
    focus('Before');
    expect(onFocus).not.toHaveBeenCalled();
    focus('One');
    expect(onFocus).toHaveBeenCalledTimes(1);
    focus('Two');
    focus('One');
    expect(onFocus).toHaveBeenCalledTimes(1);
  });

  test('calls onBlur once as focus leaves, and not between the parts', () => {
    const onBlur = vi.fn();
    render(<Group onBlur={onBlur} />);
    focus('One');
    focus('Two');
    expect(onBlur).not.toHaveBeenCalled();
    focus('After');
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  test('hands on the event of the part, with the group as currentTarget', () => {
    const seen: Array<[string, EventTarget, EventTarget]> = [];
    const record = (event: React.FocusEvent<HTMLDivElement>) =>
      seen.push([event.type, event.target, event.currentTarget]);
    render(<Group onFocus={record} onBlur={record} />);
    focus('Two');
    focus('After');
    const two = screen.getByRole('button', { name: 'Two' });
    const group = screen.getByTestId('group');
    expect(seen).toEqual([
      ['focus', two, group],
      ['blur', two, group],
    ]);
  });

  test('calls both when focus leaves the page and comes back', () => {
    const onFocus = vi.fn();
    const onBlur = vi.fn();
    render(<Group onFocus={onFocus} onBlur={onBlur} />);
    focus('One');
    act(() => screen.getByRole('button', { name: 'One' }).blur());
    expect(onBlur).toHaveBeenCalledTimes(1);
    focus('One');
    expect(onFocus).toHaveBeenCalledTimes(2);
  });

  test('calls neither for moves inside content a part portals elsewhere', () => {
    const onFocus = vi.fn();
    const onBlur = vi.fn();
    const Portaled = () => {
      const handlers = useFocusWithin<HTMLDivElement>(onFocus, onBlur);
      return (
        <div {...handlers}>
          <button>Part</button>
          {createPortal(
            <>
              <button>Far one</button>
              <button>Far two</button>
            </>,
            document.body
          )}
        </div>
      );
    };
    render(<Portaled />);
    focus('Part');
    focus('Far one');
    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(onBlur).toHaveBeenCalledTimes(1);
    focus('Far two');
    focus('Far one');
    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(onBlur).toHaveBeenCalledTimes(1);
    focus('Part');
    expect(onFocus).toHaveBeenCalledTimes(2);
  });

  test('does nothing without handlers', () => {
    render(<Group />);
    focus('One');
    focus('After');
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
  });

  test('keeps each handler while the callback it calls stays the same', () => {
    const onFocus = vi.fn();
    const seen: unknown[] = [];
    const Probe = ({ onBlur }: { onBlur: () => void }) => {
      seen.push(useFocusWithin<HTMLDivElement>(onFocus, onBlur));
      return null;
    };
    const { rerender } = render(<Probe onBlur={() => {}} />);
    rerender(<Probe onBlur={() => {}} />);
    const [first, second] = seen as Array<ReturnType<typeof useFocusWithin>>;
    expect(second.onFocus).toBe(first.onFocus);
    expect(second.onBlur).not.toBe(first.onBlur);
  });
});
