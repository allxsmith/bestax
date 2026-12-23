import type React from 'react';
import { useRef } from 'react';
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

// A field with a button beside it and a popover that renders in the body.
const Picker = ({
  onFocus,
  onBlur,
  open = true,
  onOuterBlur,
}: {
  onFocus?: React.FocusEventHandler<HTMLElement>;
  onBlur?: React.FocusEventHandler<HTMLElement>;
  open?: boolean;
  onOuterBlur?: React.FocusEventHandler<HTMLElement>;
}) => {
  const field = useRef<HTMLInputElement>(null);
  const handlers = useFocusWithin<HTMLElement>(onFocus, onBlur, {
    portaledId: 'panel',
    target: field,
    currentTarget: field,
  });
  return (
    <>
      <button>Before</button>
      <div data-testid="picker" onBlur={onOuterBlur}>
        <div {...handlers}>
          <input ref={field} aria-label="Field" defaultValue="typed" />
          <button>Toggle</button>
          {open &&
            createPortal(
              <div id="panel">
                <button>Day</button>
              </div>,
              document.body
            )}
        </div>
      </div>
      <button>After</button>
    </>
  );
};

describe('useFocusWithin with a portaled part and a field', () => {
  const fieldInput = () => screen.getByRole('textbox', { name: 'Field' });

  test('counts the part named by portaledId as inside, wherever it renders', () => {
    const onFocus = vi.fn();
    const onBlur = vi.fn();
    render(<Picker onFocus={onFocus} onBlur={onBlur} />);
    act(() => fieldInput().focus());
    focus('Day');
    focus('Toggle');
    focus('Day');
    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(onBlur).not.toHaveBeenCalled();
    focus('After');
    expect(onBlur).toHaveBeenCalledTimes(1);
    focus('Day');
    expect(onFocus).toHaveBeenCalledTimes(2);
  });

  test('hands on the event as the field would have sent it', () => {
    const seen: Array<[string, EventTarget, EventTarget, unknown]> = [];
    const record = (event: React.FocusEvent<HTMLElement>) =>
      seen.push([
        event.type,
        event.target,
        event.currentTarget,
        event.relatedTarget,
      ]);
    render(<Picker onFocus={record} onBlur={record} />);
    focus('Toggle');
    focus('Day');
    focus('After');
    const before = null;
    const after = screen.getByRole('button', { name: 'After' });
    expect(seen).toEqual([
      ['focus', fieldInput(), fieldInput(), before],
      ['blur', fieldInput(), fieldInput(), after],
    ]);
  });

  test('lets a handler cancel and stop the event it was handed', () => {
    const seen: boolean[] = [];
    const onOuterBlur = vi.fn();
    const { rerender } = render(
      <Picker
        onOuterBlur={onOuterBlur}
        onBlur={event => {
          seen.push(event.isDefaultPrevented(), event.isPropagationStopped());
          seen.push(event.defaultPrevented);
          event.preventDefault();
          event.stopPropagation();
          seen.push(event.isDefaultPrevented(), event.isPropagationStopped());
          seen.push(event.defaultPrevented);
        }}
      />
    );
    focus('Toggle');
    focus('After');
    expect(seen).toEqual([false, false, false, true, true, true]);
    // Stopped, so the element around the control never hears it.
    expect(onOuterBlur).not.toHaveBeenCalled();

    rerender(<Picker onOuterBlur={onOuterBlur} onBlur={() => {}} />);
    focus('Toggle');
    focus('After');
    expect(onOuterBlur).toHaveBeenCalledTimes(1);
  });

  test('hands on an event that spreads as the one React sent does', () => {
    const copies: Array<Record<string, unknown>> = [];
    render(<Picker onBlur={event => copies.push({ ...event })} />);
    focus('Toggle');
    focus('After');
    expect(copies[0]).toMatchObject({
      type: 'blur',
      target: fieldInput(),
      currentTarget: fieldInput(),
      relatedTarget: screen.getByRole('button', { name: 'After' }),
    });
    expect(copies[0]!.nativeEvent).toBeInstanceOf(FocusEvent);
  });

  test("calls onFocus when focus comes back from a dialog it opened that isn't the portaled part", () => {
    const onFocus = vi.fn();
    const onBlur = vi.fn();
    const Opener = ({ modal }: { modal: boolean }) => {
      const handlers = useFocusWithin<HTMLElement>(onFocus, onBlur);
      return (
        <div {...handlers}>
          <button>Open</button>
          {modal &&
            createPortal(
              <div>
                <button>In the modal</button>
              </div>,
              document.body
            )}
        </div>
      );
    };
    const { rerender } = render(<Opener modal />);
    focus('Open');
    focus('In the modal');
    expect(onBlur).toHaveBeenCalledTimes(1);
    // The modal closes under focus, and the button takes it back.
    rerender(<Opener modal={false} />);
    focus('Open');
    expect(onFocus).toHaveBeenCalledTimes(2);
  });

  test('calls onFocus when focus comes back after a part lost it with no blur and is still there', () => {
    const onFocus = vi.fn();
    render(<Picker onFocus={onFocus} open={false} />);
    act(() => fieldInput().focus());
    expect(onFocus).toHaveBeenCalledTimes(1);
    // A field disabled while it has focus loses it and sends no blur. jsdom
    // sends one, so it's kept from React here.
    const swallow = (event: Event) => event.stopImmediatePropagation();
    document.addEventListener('focusout', swallow, true);
    act(() => fieldInput().blur());
    document.removeEventListener('focusout', swallow, true);
    expect(document.body).toHaveFocus();
    act(() => fieldInput().focus());
    expect(onFocus).toHaveBeenCalledTimes(2);
  });

  test("doesn't call onFocus again when a part is removed under focus and the field takes it back", () => {
    const onFocus = vi.fn();
    const onBlur = vi.fn();
    const { rerender } = render(<Picker onFocus={onFocus} onBlur={onBlur} />);
    act(() => fieldInput().focus());
    focus('Day');
    // The popover closes: its content goes, and no blur is sent for it.
    rerender(<Picker onFocus={onFocus} onBlur={onBlur} open={false} />);
    expect(document.body).toHaveFocus();
    act(() => fieldInput().focus());
    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(onBlur).not.toHaveBeenCalled();
    focus('After');
    expect(onBlur).toHaveBeenCalledTimes(1);
    // Focus that names where it came from is an arrival.
    act(() => fieldInput().focus());
    expect(onFocus).toHaveBeenCalledTimes(2);
  });
});
