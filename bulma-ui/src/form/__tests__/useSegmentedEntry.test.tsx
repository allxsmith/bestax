import React, { useCallback, useEffect, useRef, useState } from 'react';
import { render, fireEvent, act } from '@testing-library/react';
import { useSegmentedEntry } from '../_pickerInternals/useSegmentedEntry';
import type { SegmentKind } from '../_pickerInternals/segmentMap';
import {
  formatTime,
  parseTime,
  DateFormatOption,
} from '../_pickerInternals/formatters';

const at = (h: number, m: number) => {
  const d = new Date(2026, 0, 1);
  d.setHours(h, m, 0, 0);
  return d;
};

interface HarnessProps {
  format?: DateFormatOption;
  editable?: boolean;
  popover?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  initial?: Date | null;
  onChange?: (d: Date | null) => void;
  // Left undefined by default so the hook's own defaults (openOnFocus=true,
  // closeOnSelect=false) engage — exercising the default-parameter branches.
  openOnFocus?: boolean;
  closeOnSelect?: boolean;
  onFocus?: React.FocusEventHandler<HTMLInputElement>;
  onClick?: React.MouseEventHandler<HTMLInputElement>;
  onKeyDown?: React.KeyboardEventHandler<HTMLInputElement>;
  onBlur?: React.FocusEventHandler<HTMLInputElement>;
  withSibling?: boolean;
  min?: Date;
  max?: Date;
  isBlocked?: (d: Date) => boolean;
  isUnfinishedBlocked?: (d: Date) => boolean;
  skipKinds?: readonly SegmentKind[];
}

// Minimal picker that exercises the hook against a real <input>. State is
// reflected onto data-* attributes so tests can assert the hook's contract.
const Harness: React.FC<HarnessProps> = ({
  format = 'HH:mm',
  editable,
  popover,
  disabled,
  readOnly,
  initial = null,
  onChange,
  openOnFocus,
  closeOnSelect,
  onFocus,
  onClick,
  onKeyDown,
  onBlur,
  withSibling,
  min,
  max,
  isBlocked,
  isUnfinishedBlocked,
  skipKinds,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState<Date | null>(initial);
  const [text, setText] = useState<string>(
    value ? formatTime(value, format) : ''
  );
  const [open, setOpen] = useState(false);

  const makeBaseDate = useCallback((): Date => {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    return d;
  }, []);
  const commitValue = useCallback(
    (d: Date | null) => {
      setValue(d);
      onChange?.(d);
    },
    [onChange]
  );
  const tryParse = useCallback(
    (s: string) => parseTime(s, typeof format === 'string' ? format : 'HH:mm'),
    [format]
  );

  const {
    inputHandlers,
    segmentEditable,
    activeSegmentIdx,
    inSegmentMode,
    segmentMap,
  } = useSegmentedEntry({
    format,
    skipKinds,
    value,
    commitValue,
    formatFn: formatTime,
    tryParse,
    text,
    setText,
    makeBaseDate,
    min,
    max,
    isBlocked,
    isUnfinishedBlocked,
    disabled,
    readOnly,
    editable,
    popover,
    openOnFocus,
    closeOnSelect,
    isOpen: open,
    setOpen,
    inputRef,
    containerRef,
    onFocus,
    onClick,
    onKeyDown,
    onBlur,
  });

  return (
    <div ref={containerRef}>
      <input
        ref={inputRef}
        data-testid="seg"
        data-active={
          activeSegmentIdx === null ? 'none' : String(activeSegmentIdx)
        }
        data-editable={String(segmentEditable)}
        data-inseg={String(inSegmentMode)}
        data-hasmap={String(segmentMap !== null)}
        data-open={String(open)}
        value={text}
        readOnly={!!readOnly || !(editable ?? true)}
        {...inputHandlers}
      />
      {withSibling && <button data-testid="sibling">sibling</button>}
    </div>
  );
};

const focusSeg = (input: HTMLInputElement) => {
  act(() => {
    input.focus();
  });
};

describe('useSegmentedEntry', () => {
  it('builds a null segment map for Intl-options formats (no segment mode)', () => {
    const { getByTestId } = render(
      <Harness
        format={{ hour: '2-digit', minute: '2-digit' }}
        initial={at(13, 45)}
      />
    );
    const input = getByTestId('seg') as HTMLInputElement;
    expect(input.dataset.hasmap).toBe('false');
    expect(input.dataset.editable).toBe('false');
    focusSeg(input);
    expect(input.dataset.active).toBe('none');
  });

  it('disables segment mode when editable=false / disabled / readOnly', () => {
    const cases: HarnessProps[] = [
      { editable: false },
      { disabled: true },
      { readOnly: true },
    ];
    cases.forEach(props => {
      const { getByTestId, unmount } = render(
        <Harness initial={at(13, 45)} {...props} />
      );
      const input = getByTestId('seg') as HTMLInputElement;
      expect(input.dataset.editable).toBe('false');
      focusSeg(input);
      expect(input.dataset.active).toBe('none');
      unmount();
    });
  });

  it('selects the first editable segment on focus and applies the selection range', () => {
    const { getByTestId } = render(<Harness initial={at(13, 45)} />);
    const input = getByTestId('seg') as HTMLInputElement;
    focusSeg(input);
    expect(input.dataset.active).toBe('0');
    expect(input.dataset.inseg).toBe('true');
    expect([input.selectionStart, input.selectionEnd]).toEqual([0, 2]);
  });

  it('clamps moveSegment at both ends (no wrap)', () => {
    const { getByTestId } = render(<Harness initial={at(13, 45)} />);
    const input = getByTestId('seg') as HTMLInputElement;
    focusSeg(input);
    // At the first segment, ArrowLeft stays put.
    fireEvent.keyDown(input, { key: 'ArrowLeft' });
    expect(input.dataset.active).toBe('0');
    // Move to the last editable segment, then ArrowRight stays put.
    fireEvent.keyDown(input, { key: 'ArrowRight' });
    expect(input.dataset.active).toBe('2'); // minutes index in HH:mm
    fireEvent.keyDown(input, { key: 'ArrowRight' });
    expect(input.dataset.active).toBe('2');
  });

  it('resets the typed-digit buffer on Backspace', () => {
    const { getByTestId } = render(<Harness initial={at(13, 45)} />);
    const input = getByTestId('seg') as HTMLInputElement;
    focusSeg(input);
    fireEvent.keyDown(input, { key: '1' }); // buffer "1" → 01:45 (no advance)
    fireEvent.keyDown(input, { key: 'Backspace' }); // clears buffer, stays on hours
    fireEvent.keyDown(input, { key: '2' }); // fresh buffer "2" → 02, not "12"
    expect(input.value.slice(0, 2)).toBe('02');
  });

  it('advances on a typed separator without inserting it', () => {
    const { getByTestId } = render(<Harness initial={at(13, 45)} />);
    const input = getByTestId('seg') as HTMLInputElement;
    focusSeg(input);
    fireEvent.keyDown(input, { key: ':' });
    expect(input.dataset.active).toBe('2'); // minutes
    expect(input.value).toBe('13:45');
  });

  it('clears the active segment on Tab', () => {
    const { getByTestId } = render(<Harness initial={at(13, 45)} />);
    const input = getByTestId('seg') as HTMLInputElement;
    focusSeg(input);
    expect(input.dataset.active).toBe('0');
    fireEvent.keyDown(input, { key: 'Tab' });
    expect(input.dataset.active).toBe('none');
    expect(input.dataset.inseg).toBe('false');
  });

  it('updates free-form text via onChange when no segment map exists', () => {
    const { getByTestId } = render(
      <Harness format={{ hour: '2-digit', minute: '2-digit' }} />
    );
    const input = getByTestId('seg') as HTMLInputElement;
    focusSeg(input);
    fireEvent.change(input, { target: { value: '08:30' } });
    expect(input.value).toBe('08:30');
  });

  it('reverts unparseable free-form text to the current value on blur', () => {
    // 'H:mm' has a variable-width token → no segment map → free-form path.
    const { getByTestId } = render(
      <Harness format="H:mm" initial={at(13, 45)} />
    );
    const input = getByTestId('seg') as HTMLInputElement;
    expect(input.value).toBe('13:45');
    fireEvent.change(input, { target: { value: 'garbage' } });
    fireEvent.blur(input);
    expect(input.value).toBe('13:45');
  });

  it('commits parseable free-form text on Enter', () => {
    const handler = vi.fn();
    const { getByTestId } = render(
      <Harness format="H:mm" onChange={handler} />
    );
    const input = getByTestId('seg') as HTMLInputElement;
    focusSeg(input);
    fireEvent.change(input, { target: { value: '8:30' } });
    expect(handler).not.toHaveBeenCalled();
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(handler).toHaveBeenCalled();
    expect((handler.mock.calls[0][0] as Date).getHours()).toBe(8);
  });

  it('Escape closes an open popover in segment mode', () => {
    const { getByTestId } = render(<Harness initial={at(13, 45)} />);
    const input = getByTestId('seg') as HTMLInputElement;
    focusSeg(input); // segment mode engaged (openOnFocus is false)
    fireEvent.click(input); // opens the popover
    expect(input.dataset.open).toBe('true');
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(input.dataset.open).toBe('false');
  });

  it('Escape closes an open popover in free-form (picker-only) mode', () => {
    const { getByTestId } = render(
      <Harness initial={at(13, 45)} editable={false} />
    );
    const input = getByTestId('seg') as HTMLInputElement;
    fireEvent.click(input); // picker-only: click opens, no segment mode
    expect(input.dataset.open).toBe('true');
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(input.dataset.open).toBe('false');
  });

  it('seeds an empty picker from makeBaseDate on focus (noon)', () => {
    const { getByTestId } = render(<Harness />); // no initial value
    const input = getByTestId('seg') as HTMLInputElement;
    expect(input.value).toBe('');
    focusSeg(input);
    expect(input.dataset.active).toBe('0');
    expect(input.value).toBe('12:00'); // makeBaseDate noon, not yet committed
  });

  it('forwards focus / click / keydown / blur to host callbacks', () => {
    const onFocus = vi.fn();
    const onClick = vi.fn();
    const onKeyDown = vi.fn();
    const onBlur = vi.fn();
    const { getByTestId } = render(
      <Harness
        initial={at(13, 45)}
        onFocus={onFocus}
        onClick={onClick}
        onKeyDown={onKeyDown}
        onBlur={onBlur}
      />
    );
    const input = getByTestId('seg') as HTMLInputElement;
    focusSeg(input);
    expect(onFocus).toHaveBeenCalled();
    fireEvent.click(input);
    expect(onClick).toHaveBeenCalled();
    // An unhandled key in segment mode falls through to the host onKeyDown.
    fireEvent.keyDown(input, { key: 'x' });
    expect(onKeyDown).toHaveBeenCalled();
    fireEvent.blur(input);
    expect(onBlur).toHaveBeenCalled();
  });

  it('closeOnSelect: Enter closes the popover in segment mode', () => {
    const { getByTestId } = render(
      <Harness initial={at(13, 45)} closeOnSelect />
    );
    const input = getByTestId('seg') as HTMLInputElement;
    focusSeg(input); // openOnFocus default → popover open + segment mode
    expect(input.dataset.open).toBe('true');
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(input.dataset.open).toBe('false');
  });

  it('closeOnSelect: free-form Enter commits then closes', () => {
    const handler = vi.fn();
    const { getByTestId } = render(
      <Harness format="H:mm" closeOnSelect onChange={handler} />
    );
    const input = getByTestId('seg') as HTMLInputElement;
    focusSeg(input);
    fireEvent.click(input); // open
    fireEvent.change(input, { target: { value: '8:30' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(handler).toHaveBeenCalled();
    expect(input.dataset.open).toBe('false');
  });

  it('does not tear down segment mode when focus stays inside the picker', () => {
    const { getByTestId } = render(
      <Harness initial={at(13, 45)} withSibling />
    );
    const input = getByTestId('seg') as HTMLInputElement;
    const sibling = getByTestId('sibling');
    focusSeg(input);
    expect(input.dataset.active).toBe('0');
    // Blur into a sibling within the same container — segment state persists.
    fireEvent.blur(input, { relatedTarget: sibling });
    expect(input.dataset.active).toBe('0');
  });

  it('forwards onBlur when focus stays inside the picker', () => {
    const onBlur = vi.fn();
    const { getByTestId } = render(
      <Harness initial={at(13, 45)} withSibling onBlur={onBlur} />
    );
    const input = getByTestId('seg') as HTMLInputElement;
    const sibling = getByTestId('sibling');
    focusSeg(input);
    fireEvent.blur(input, { relatedTarget: sibling });
    expect(onBlur).toHaveBeenCalledTimes(1);
    expect(input.dataset.active).toBe('0');
  });

  it('ArrowUp on an empty picker commits from the makeBaseDate seed', () => {
    const handler = vi.fn();
    const { getByTestId } = render(<Harness onChange={handler} />);
    const input = getByTestId('seg') as HTMLInputElement;
    focusSeg(input); // seeds 12:00 (noon) without committing
    fireEvent.keyDown(input, { key: 'ArrowUp' }); // hours 12 → 13
    expect(handler).toHaveBeenCalledTimes(1);
    expect((handler.mock.calls[0][0] as Date).getHours()).toBe(13);
    expect(input.value).toBe('13:00');
  });

  it('rejects segment edits that land outside min/max', () => {
    const handler = vi.fn();
    const { getByTestId } = render(
      <Harness initial={at(13, 45)} min={at(13, 0)} onChange={handler} />
    );
    const input = getByTestId('seg') as HTMLInputElement;
    focusSeg(input);
    // Hours 13 → 12 would fall below min (13:00); the edit is dropped.
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(handler).not.toHaveBeenCalled();
    expect(input.value).toBe('13:45');
  });

  it('rejects segment edits that land on a value blocked by isBlocked', () => {
    const handler = vi.fn();
    const { getByTestId } = render(
      <Harness
        initial={at(13, 45)}
        isBlocked={d => d.getHours() === 12}
        onChange={handler}
      />
    );
    const input = getByTestId('seg') as HTMLInputElement;
    focusSeg(input);
    // Hours 13 → 12 is blocked by the predicate; the edit is dropped.
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(handler).not.toHaveBeenCalled();
    expect(input.value).toBe('13:45');
  });

  it('reverts free-form text on blur when the parsed value is blocked', () => {
    // 'H:mm' has a variable-width token → no segment map → free-form path.
    const handler = vi.fn();
    const { getByTestId } = render(
      <Harness
        format="H:mm"
        initial={at(13, 45)}
        isBlocked={d => d.getHours() === 12}
        onChange={handler}
      />
    );
    const input = getByTestId('seg') as HTMLInputElement;
    focusSeg(input);
    fireEvent.change(input, { target: { value: '12:30' } });
    fireEvent.blur(input);
    expect(handler).not.toHaveBeenCalled();
    expect(input.value).toBe('13:45');
  });

  it('holds a digit isUnfinishedBlocked rejects until the segment is finished', () => {
    const handler = vi.fn();
    const { getByTestId } = render(
      <Harness
        initial={at(13, 45)}
        isUnfinishedBlocked={d => d.getHours() < 10}
        onChange={handler}
      />
    );
    const input = getByTestId('seg') as HTMLInputElement;
    focusSeg(input);
    // `0` leaves the hour unfinished at 00, which the predicate rejects, so
    // it waits; `9` finishes it at 09, which only isBlocked could refuse.
    fireEvent.keyDown(input, { key: '0' });
    expect(handler).not.toHaveBeenCalled();
    expect(input.value).toBe('13:45');
    fireEvent.keyDown(input, { key: '9' });
    expect(handler).toHaveBeenCalledWith(at(9, 45));
    expect(input.value).toBe('09:45');
  });

  it('still commits unblocked values when an isBlocked predicate is present', () => {
    const handler = vi.fn();
    const { getByTestId } = render(
      <Harness
        initial={at(13, 45)}
        isBlocked={d => d.getHours() === 12}
        onChange={handler}
      />
    );
    const input = getByTestId('seg') as HTMLInputElement;
    focusSeg(input);
    // Hours 13 → 14 is not blocked; the edit commits as usual.
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(handler).toHaveBeenCalledTimes(1);
    expect((handler.mock.calls[0][0] as Date).getHours()).toBe(14);
    expect(input.value).toBe('14:45');
  });

  it('survives a format change that removes the active segment', () => {
    const { getByTestId, rerender } = render(<Harness initial={at(13, 45)} />);
    const input = getByTestId('seg') as HTMLInputElement;
    focusSeg(input);
    fireEvent.keyDown(input, { key: 'ArrowRight' }); // minutes (index 2)
    expect(input.dataset.active).toBe('2');
    // 'HH' has a single segment — index 2 no longer exists. The selection
    // effect must bail out without crashing.
    rerender(<Harness initial={at(13, 45)} format="HH" />);
    expect(input.dataset.active).toBe('2');
  });

  it('ignores segment moves when the active index maps to a literal after a format change', () => {
    const { getByTestId, rerender } = render(<Harness initial={at(13, 45)} />);
    const input = getByTestId('seg') as HTMLInputElement;
    focusSeg(input);
    fireEvent.keyDown(input, { key: 'ArrowRight' }); // minutes (index 2)
    expect(input.dataset.active).toBe('2');
    // In 'hhmm A' index 2 is the space literal — not an editable segment.
    rerender(<Harness initial={at(13, 45)} format="hhmm A" />);
    fireEvent.keyDown(input, { key: 'ArrowRight' });
    expect(input.dataset.active).toBe('2'); // move is a no-op
  });

  it('clears the text on blur when input is unparseable and there is no value', () => {
    // 'H:mm' has no segment map → free-form path.
    const { getByTestId } = render(<Harness format="H:mm" />);
    const input = getByTestId('seg') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'garbage' } });
    fireEvent.blur(input);
    expect(input.value).toBe('');
  });

  it('treats a null selectionStart as caret position 0 on click', () => {
    const { getByTestId } = render(<Harness initial={at(13, 45)} />);
    const input = getByTestId('seg') as HTMLInputElement;
    focusSeg(input);
    fireEvent.keyDown(input, { key: 'ArrowRight' }); // minutes
    expect(input.dataset.active).toBe('2');
    Object.defineProperty(input, 'selectionStart', {
      configurable: true,
      get: () => null,
    });
    fireEvent.click(input);
    // Caret 0 falls in the hours segment.
    expect(input.dataset.active).toBe('0');
  });

  it('Escape is a no-op in segment mode when the popover is closed', () => {
    const { getByTestId } = render(
      <Harness initial={at(13, 45)} openOnFocus={false} />
    );
    const input = getByTestId('seg') as HTMLInputElement;
    focusSeg(input); // segment mode without opening the popover
    expect(input.dataset.active).toBe('0');
    expect(input.dataset.open).toBe('false');
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(input.dataset.open).toBe('false');
    expect(input.dataset.active).toBe('0');
  });

  it('Enter keeps the popover open in segment mode without closeOnSelect', () => {
    const { getByTestId } = render(<Harness initial={at(13, 45)} />);
    const input = getByTestId('seg') as HTMLInputElement;
    focusSeg(input); // openOnFocus default → popover opens
    expect(input.dataset.open).toBe('true');
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(input.dataset.open).toBe('true');
  });

  it('sets the meridiem with a/p keys on the AM/PM segment', () => {
    const { getByTestId } = render(
      <Harness format="hh:mm A" initial={at(9, 30)} />
    );
    const input = getByTestId('seg') as HTMLInputElement;
    focusSeg(input);
    fireEvent.keyDown(input, { key: 'ArrowRight' }); // minutes
    fireEvent.keyDown(input, { key: 'ArrowRight' }); // AM/PM
    expect(input.dataset.active).toBe('4');
    fireEvent.keyDown(input, { key: 'p' });
    expect(input.value).toBe('09:30 PM');
    // The hook advances past the last segment only if one exists; re-select.
    fireEvent.keyDown(input, { key: 'a' });
    expect(input.value).toBe('09:30 AM');
    fireEvent.keyDown(input, { key: 'P' });
    expect(input.value).toBe('09:30 PM');
    fireEvent.keyDown(input, { key: 'A' });
    expect(input.value).toBe('09:30 AM');
  });

  it('ignores digits typed on the AM/PM segment', () => {
    const { getByTestId } = render(
      <Harness format="hh:mm A" initial={at(9, 30)} />
    );
    const input = getByTestId('seg') as HTMLInputElement;
    focusSeg(input);
    fireEvent.keyDown(input, { key: 'ArrowRight' }); // minutes
    fireEvent.keyDown(input, { key: 'ArrowRight' }); // AM/PM
    fireEvent.keyDown(input, { key: '5' });
    expect(input.value).toBe('09:30 AM');
    expect(input.dataset.active).toBe('4');
  });

  it('free-form Enter with unparseable text does not commit', () => {
    const handler = vi.fn();
    const { getByTestId } = render(
      <Harness format="H:mm" onChange={handler} />
    );
    const input = getByTestId('seg') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'garbage' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(handler).not.toHaveBeenCalled();
  });

  it("drops browser input it can't read while in segment mode", () => {
    const { getByTestId } = render(<Harness initial={at(13, 45)} />);
    const input = getByTestId('seg') as HTMLInputElement;
    focusSeg(input);
    expect(input.dataset.active).toBe('0');
    // A browser-issued change must not clobber the programmatic text.
    fireEvent.change(input, { target: { value: 'clobbered' } });
    expect(input.value).toBe('13:45');
  });

  it('does not open the popover on click when openOnFocus is false', () => {
    const { getByTestId } = render(
      <Harness initial={at(13, 45)} openOnFocus={false} />
    );
    const input = getByTestId('seg') as HTMLInputElement;
    focusSeg(input);
    fireEvent.click(input);
    expect(input.dataset.open).toBe('false');
  });

  it('Backspace with an empty buffer moves to the previous segment', () => {
    const { getByTestId } = render(<Harness initial={at(13, 45)} />);
    const input = getByTestId('seg') as HTMLInputElement;
    focusSeg(input);
    fireEvent.keyDown(input, { key: 'ArrowRight' }); // minutes
    expect(input.dataset.active).toBe('2');
    fireEvent.keyDown(input, { key: 'Backspace' }); // nothing typed yet
    expect(input.dataset.active).toBe('0'); // back on hours
    expect(input.value).toBe('13:45'); // value untouched
  });

  it('auto-advances to the next segment when a digit forecloses completion', () => {
    const { getByTestId } = render(<Harness initial={at(13, 45)} />);
    const input = getByTestId('seg') as HTMLInputElement;
    focusSeg(input);
    // '5' cannot start a valid 2-digit 24h hour (50+), so it commits and
    // advances straight to minutes.
    fireEvent.keyDown(input, { key: '5' });
    expect(input.value).toBe('05:45');
    expect(input.dataset.active).toBe('2');
  });

  it('ArrowDown opens the popover in picker-only mode', () => {
    const { getByTestId } = render(
      <Harness initial={at(13, 45)} editable={false} openOnFocus={false} />
    );
    const input = getByTestId('seg') as HTMLInputElement;
    expect(input.dataset.open).toBe('false');
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(input.dataset.open).toBe('true');
  });

  it('opens nothing on ArrowDown when read-only or disabled', () => {
    for (const props of [{ readOnly: true }, { disabled: true }]) {
      const { getByTestId, unmount } = render(
        <Harness initial={at(13, 45)} openOnFocus={false} {...props} />
      );
      const input = getByTestId('seg') as HTMLInputElement;
      focusSeg(input);
      fireEvent.keyDown(input, { key: 'ArrowDown' });
      fireEvent.keyDown(input, { key: 'ArrowDown', altKey: true });
      expect(input.dataset.open).toBe('false');
      unmount();
    }
  });

  describe('Alt+ArrowDown and Alt+ArrowUp', () => {
    it('open and close the popover in segment mode without stepping the segment', () => {
      const onChange = vi.fn();
      const { getByTestId } = render(
        <Harness initial={at(13, 45)} openOnFocus={false} onChange={onChange} />
      );
      const input = getByTestId('seg') as HTMLInputElement;
      focusSeg(input);
      expect(input.dataset.inseg).toBe('true');
      fireEvent.keyDown(input, { key: 'ArrowDown', altKey: true });
      expect(input.dataset.open).toBe('true');
      // A second Alt+ArrowDown leaves the open popover alone.
      fireEvent.keyDown(input, { key: 'ArrowDown', altKey: true });
      expect(input.dataset.open).toBe('true');
      fireEvent.keyDown(input, { key: 'ArrowUp', altKey: true });
      expect(input.dataset.open).toBe('false');
      // And Alt+ArrowUp leaves the closed one alone.
      fireEvent.keyDown(input, { key: 'ArrowUp', altKey: true });
      expect(input.dataset.open).toBe('false');
      expect(input.value).toBe('13:45');
      expect(input.dataset.inseg).toBe('true');
      expect(onChange).not.toHaveBeenCalled();
    });

    it('step nothing when there is no popover', () => {
      const onChange = vi.fn();
      const { getByTestId } = render(
        <Harness initial={at(13, 45)} popover={false} onChange={onChange} />
      );
      const input = getByTestId('seg') as HTMLInputElement;
      focusSeg(input);
      fireEvent.keyDown(input, { key: 'ArrowDown', altKey: true });
      fireEvent.keyDown(input, { key: 'ArrowUp', altKey: true });
      expect(input.dataset.open).toBe('false');
      expect(input.value).toBe('13:45');
      expect(onChange).not.toHaveBeenCalled();
    });

    it('open and close the popover in free-form mode', () => {
      const { getByTestId } = render(
        <Harness initial={at(13, 45)} editable={false} openOnFocus={false} />
      );
      const input = getByTestId('seg') as HTMLInputElement;
      fireEvent.keyDown(input, { key: 'ArrowDown', altKey: true });
      expect(input.dataset.open).toBe('true');
      // Plain ArrowUp keeps it open; Alt+ArrowUp closes it.
      fireEvent.keyDown(input, { key: 'ArrowUp' });
      expect(input.dataset.open).toBe('true');
      fireEvent.keyDown(input, { key: 'ArrowUp', altKey: true });
      expect(input.dataset.open).toBe('false');
    });
  });

  describe('skipKinds', () => {
    // Module-level so the hook sees a stable reference, as it asks for.
    const SKIP_MINUTES: readonly SegmentKind[] = ['minutes'];
    const SKIP_ALL: readonly SegmentKind[] = ['hours', 'minutes'];

    it('keeps the caret off a skipped segment while it still renders', () => {
      const { getByTestId } = render(
        <Harness initial={at(13, 45)} skipKinds={SKIP_MINUTES} />
      );
      const input = getByTestId('seg') as HTMLInputElement;
      focusSeg(input);
      expect(input.dataset.active).toBe('0');
      fireEvent.keyDown(input, { key: 'ArrowRight' });
      expect(input.dataset.active).toBe('0');
      // A separator would jump to the next segment; there is none to edit.
      fireEvent.keyDown(input, { key: ':' });
      expect(input.dataset.active).toBe('0');
      expect(input.value).toBe('13:45');
    });

    it('falls back to free-form entry when every segment is skipped', () => {
      const { getByTestId } = render(
        <Harness initial={at(13, 45)} skipKinds={SKIP_ALL} />
      );
      const input = getByTestId('seg') as HTMLInputElement;
      expect(input.dataset.hasmap).toBe('false');
      focusSeg(input);
      expect(input.dataset.active).toBe('none');
    });
  });

  describe('focus handed back on close', () => {
    // Stands in for the popover's focus trap: takes focus as it mounts and
    // hands it back to the input from an effect cleanup as it goes.
    const Panel: React.FC<{
      inputRef: React.RefObject<HTMLInputElement | null>;
      onClose: () => void;
    }> = ({ inputRef, onClose }) => {
      const closeRef = useRef<HTMLButtonElement>(null);
      useEffect(() => {
        closeRef.current?.focus();
        const input = inputRef.current;
        return () => input?.focus();
      }, [inputRef]);
      return (
        <button ref={closeRef} onClick={onClose}>
          close
        </button>
      );
    };

    const Picker: React.FC<{
      onOpen?: () => void;
      initial?: Date | null;
      onChange?: (d: Date | null) => void;
    }> = ({ onOpen = () => {}, initial = at(9, 30), onChange }) => {
      const inputRef = useRef<HTMLInputElement>(null);
      const containerRef = useRef<HTMLDivElement>(null);
      const [value, setValue] = useState(initial);
      const [text, setText] = useState(
        initial ? formatTime(initial, 'HH:mm') : ''
      );
      const [open, setOpenState] = useState(false);
      const setOpen = useCallback(
        (next: boolean) => {
          if (next && !open) onOpen();
          setOpenState(next);
        },
        [open, onOpen]
      );
      const makeBaseDate = useCallback(() => at(12, 0), []);
      const { inputHandlers } = useSegmentedEntry({
        format: 'HH:mm',
        value,
        commitValue: d => {
          setValue(d);
          onChange?.(d);
        },
        formatFn: formatTime,
        tryParse: s => parseTime(s, 'HH:mm'),
        text,
        setText,
        makeBaseDate,
        isOpen: open,
        setOpen,
        inputRef,
        containerRef,
      });
      return (
        <div ref={containerRef}>
          <input
            ref={inputRef}
            data-testid="seg"
            value={text}
            {...inputHandlers}
          />
          {open && <Panel inputRef={inputRef} onClose={() => setOpen(false)} />}
        </div>
      );
    };

    it('does not reopen on the focus a closing popover hands back', () => {
      const onOpen = vi.fn();
      const { getByTestId, getByRole, queryByRole } = render(
        <Picker onOpen={onOpen} />
      );
      const input = getByTestId('seg') as HTMLInputElement;
      focusSeg(input);
      const close = getByRole('button', { name: 'close' });
      expect(close).toHaveFocus();
      act(() => {
        fireEvent.click(close);
      });
      expect(queryByRole('button', { name: 'close' })).toBeNull();
      expect(input).toHaveFocus();
      expect(onOpen).toHaveBeenCalledTimes(1);
    });

    it('opens on the next focus, click or ArrowDown', () => {
      const onOpen = vi.fn();
      const { getByTestId, getByRole } = render(<Picker onOpen={onOpen} />);
      const input = getByTestId('seg') as HTMLInputElement;
      const closePanel = () =>
        act(() => {
          fireEvent.click(getByRole('button', { name: 'close' }));
        });

      focusSeg(input);
      closePanel();
      fireEvent.click(input);
      expect(onOpen).toHaveBeenCalledTimes(2);

      closePanel();
      fireEvent.keyDown(input, { key: 'Tab' });
      fireEvent.keyDown(input, { key: 'ArrowDown' });
      expect(onOpen).toHaveBeenCalledTimes(3);

      closePanel();
      act(() => {
        input.blur();
      });
      focusSeg(input);
      expect(onOpen).toHaveBeenCalledTimes(4);
    });

    it('commits nothing on leaving after it, keeping what the text leaves out', () => {
      const onChange = vi.fn();
      const withSeconds = at(9, 30);
      withSeconds.setSeconds(45);
      const { getByTestId, getByRole } = render(
        <Picker initial={withSeconds} onChange={onChange} />
      );
      const input = getByTestId('seg') as HTMLInputElement;
      focusSeg(input);
      act(() => {
        fireEvent.click(getByRole('button', { name: 'close' }));
      });
      act(() => {
        input.blur();
      });
      expect(onChange).not.toHaveBeenCalled();
      expect(input.value).toBe('09:30');
    });

    it('drops the seed the closed popover never used, and seeds no other', () => {
      const onChange = vi.fn();
      const { getByTestId, getByRole } = render(
        <Picker initial={null} onChange={onChange} />
      );
      const input = getByTestId('seg') as HTMLInputElement;
      focusSeg(input);
      expect(input.value).toBe('12:00');
      act(() => {
        fireEvent.click(getByRole('button', { name: 'close' }));
      });
      expect(input).toHaveFocus();
      expect(input.value).toBe('');
      act(() => {
        input.blur();
      });
      expect(onChange).not.toHaveBeenCalled();
      expect(input.value).toBe('');
    });
  });

  describe('a whole value the browser writes', () => {
    // Paste and autofill write the field as a whole, which segment mode used
    // to drop and an unfocused field held until a blur that never came.
    it('takes a value it reads in segment mode, and stays in segment mode', () => {
      const handler = vi.fn();
      const { getByTestId } = render(
        <Harness initial={at(13, 45)} onChange={handler} />
      );
      const input = getByTestId('seg') as HTMLInputElement;
      focusSeg(input);
      fireEvent.change(input, { target: { value: '08:30' } });
      expect(handler).toHaveBeenCalledTimes(1);
      expect((handler.mock.calls[0][0] as Date).getHours()).toBe(8);
      expect((handler.mock.calls[0][0] as Date).getMinutes()).toBe(30);
      expect(input.value).toBe('08:30');
      expect(input.dataset.active).toBe('0');
    });

    it('drops a value it reads but may not take, in segment mode', () => {
      const handler = vi.fn();
      const { getByTestId } = render(
        <Harness
          initial={at(13, 45)}
          isBlocked={d => d.getHours() === 8}
          onChange={handler}
        />
      );
      const input = getByTestId('seg') as HTMLInputElement;
      focusSeg(input);
      fireEvent.change(input, { target: { value: '08:30' } });
      expect(handler).not.toHaveBeenCalled();
      expect(input.value).toBe('13:45');
    });

    it('starts the next digit in a fresh segment after taking one', () => {
      const { getByTestId } = render(<Harness initial={at(13, 45)} />);
      const input = getByTestId('seg') as HTMLInputElement;
      focusSeg(input);
      fireEvent.keyDown(input, { key: '1' });
      expect(input.value).toBe('01:45');
      fireEvent.change(input, { target: { value: '08:30' } });
      fireEvent.keyDown(input, { key: '2' });
      expect(input.value).toBe('02:30');
    });

    it('replaces the whole field with a pasted value it reads', () => {
      const handler = vi.fn();
      const { getByTestId } = render(
        <Harness initial={at(13, 45)} onChange={handler} />
      );
      const input = getByTestId('seg') as HTMLInputElement;
      focusSeg(input);
      const pasted = fireEvent.paste(input, {
        clipboardData: { getData: () => '08:30' },
      });
      expect(pasted).toBe(false);
      expect((handler.mock.calls[0][0] as Date).getHours()).toBe(8);
      expect(input.value).toBe('08:30');
    });

    it('drops a paste it cannot read as a value, as before', () => {
      const handler = vi.fn();
      const { getByTestId } = render(
        <Harness initial={at(13, 45)} onChange={handler} />
      );
      const input = getByTestId('seg') as HTMLInputElement;
      focusSeg(input);
      const pasted = fireEvent.paste(input, {
        clipboardData: { getData: () => '08' },
      });
      expect(pasted).toBe(true);
      // What the browser's paste into the segment leaves reads as a time, but
      // a paste or drop into one segment would rebuild the rest of the value
      // from the text, so it's dropped.
      fireEvent.input(input, {
        target: { value: '08:45' },
        inputType: 'insertFromPaste',
      });
      expect(handler).not.toHaveBeenCalled();
      expect(input.value).toBe('13:45');
    });

    it('drops a paste with no clipboard data', () => {
      const handler = vi.fn();
      const { getByTestId } = render(
        <Harness initial={at(13, 45)} onChange={handler} />
      );
      const input = getByTestId('seg') as HTMLInputElement;
      focusSeg(input);
      // React 19 reports a handler's error to the window rather than throwing.
      const errors: unknown[] = [];
      const onError = (e: ErrorEvent) => {
        errors.push(e.error);
        e.preventDefault();
      };
      window.addEventListener('error', onError);
      try {
        expect(() => fireEvent.paste(input)).not.toThrow();
      } finally {
        window.removeEventListener('error', onError);
      }
      expect(errors).toEqual([]);
      expect(handler).not.toHaveBeenCalled();
    });

    it('drops typing that reaches the change in segment mode', () => {
      // A virtual keyboard's digits come as keydown 'Unidentified', which
      // segment mode doesn't handle, and then as input.
      const handler = vi.fn();
      const { getByTestId } = render(
        <Harness initial={at(13, 45)} onChange={handler} />
      );
      const input = getByTestId('seg') as HTMLInputElement;
      focusSeg(input);
      fireEvent.input(input, {
        target: { value: '1:45' },
        inputType: 'insertText',
      });
      expect(handler).not.toHaveBeenCalled();
      expect(input.value).toBe('13:45');
    });

    it('takes a replacement the browser writes in segment mode', () => {
      const handler = vi.fn();
      const { getByTestId } = render(
        <Harness initial={at(13, 45)} onChange={handler} />
      );
      const input = getByTestId('seg') as HTMLInputElement;
      focusSeg(input);
      fireEvent.input(input, {
        target: { value: '08:30' },
        inputType: 'insertReplacementText',
      });
      expect((handler.mock.calls[0][0] as Date).getHours()).toBe(8);
    });

    it('keeps the parts of the value the format does not show', () => {
      // The parse puts a time on today with no seconds; typing into each
      // segment would keep the value's day and seconds, and so does this.
      const handler = vi.fn();
      const initial = new Date(2020, 4, 6, 13, 45, 30, 250);
      const { getByTestId } = render(
        <Harness initial={initial} onChange={handler} />
      );
      const input = getByTestId('seg') as HTMLInputElement;
      focusSeg(input);
      fireEvent.paste(input, { clipboardData: { getData: () => '08:30' } });
      expect(handler).toHaveBeenCalledWith(
        new Date(2020, 4, 6, 8, 30, 30, 250)
      );
    });

    it('checks min and max against the value it keeps', () => {
      const handler = vi.fn();
      const { getByTestId } = render(
        <Harness
          initial={new Date(2020, 4, 6, 13, 45)}
          min={new Date(2020, 4, 6, 9, 0)}
          max={new Date(2020, 4, 6, 17, 0)}
          onChange={handler}
        />
      );
      const input = getByTestId('seg') as HTMLInputElement;
      focusSeg(input);
      fireEvent.paste(input, { clipboardData: { getData: () => '10:00' } });
      expect(handler).toHaveBeenCalledWith(new Date(2020, 4, 6, 10, 0));
    });

    it('takes a whole pasted value with focus and no segment selected', () => {
      const handler = vi.fn();
      const { getByTestId } = render(
        <Harness initial={at(13, 45)} onChange={handler} />
      );
      const input = getByTestId('seg') as HTMLInputElement;
      focusSeg(input);
      fireEvent.keyDown(input, { key: 'Tab' });
      expect(input.dataset.active).toBe('none');
      const pasted = fireEvent.paste(input, {
        clipboardData: { getData: () => '08:30' },
      });
      expect(pasted).toBe(false);
      expect((handler.mock.calls[0][0] as Date).getHours()).toBe(8);
    });

    it('leaves a paste outside segment mode to the browser', () => {
      const { getByTestId } = render(
        <Harness format="H:mm" initial={at(13, 45)} />
      );
      const input = getByTestId('seg') as HTMLInputElement;
      focusSeg(input);
      const pasted = fireEvent.paste(input, {
        clipboardData: { getData: () => '8:30' },
      });
      expect(pasted).toBe(true);
    });

    it('commits a value it reads written into a field without focus', () => {
      const handler = vi.fn();
      const { getByTestId } = render(<Harness onChange={handler} />);
      const input = getByTestId('seg') as HTMLInputElement;
      fireEvent.change(input, { target: { value: '08:30' } });
      expect((handler.mock.calls[0][0] as Date).getHours()).toBe(8);
      expect(input.value).toBe('08:30');
      // Nothing is left to commit when focus later comes and goes.
      focusSeg(input);
      fireEvent.blur(input);
      expect(handler).toHaveBeenCalledTimes(1);
    });

    it("keeps text it can't read in a field without focus, as before", () => {
      const handler = vi.fn();
      const { getByTestId } = render(<Harness onChange={handler} />);
      const input = getByTestId('seg') as HTMLInputElement;
      fireEvent.change(input, { target: { value: '8.30pm' } });
      expect(handler).not.toHaveBeenCalled();
      expect(input.value).toBe('8.30pm');
    });

    it.each([
      ['disabled', { disabled: true }],
      ['read-only', { readOnly: true }],
      ['not editable', { editable: false }],
    ])('commits nothing written into a %s field', (_state, props) => {
      const handler = vi.fn();
      const { getByTestId } = render(<Harness {...props} onChange={handler} />);
      const input = getByTestId('seg') as HTMLInputElement;
      fireEvent.change(input, { target: { value: '08:30' } });
      expect(handler).not.toHaveBeenCalled();
    });

    it('reads focus inside a shadow root, so typing there waits for a blur', () => {
      const handler = vi.fn();
      const host = document.createElement('div');
      document.body.appendChild(host);
      const root = host.attachShadow({ mode: 'open' });
      const mount = document.createElement('div');
      root.appendChild(mount);
      const { unmount } = render(<Harness format="H:mm" onChange={handler} />, {
        container: mount,
      });
      const input = mount.querySelector('input') as HTMLInputElement;
      focusSeg(input);
      expect(root.activeElement).toBe(input);
      fireEvent.change(input, { target: { value: '8:30' } });
      expect(handler).not.toHaveBeenCalled();
      unmount();
      host.remove();
    });

    it('ignores a separator typed right after a segment auto-advances (#3157)', () => {
      const handler = vi.fn();
      const { getByTestId } = render(
        <Harness
          format="YYYY-MM-DD"
          initial={new Date(2024, 5, 7)}
          onChange={handler}
        />
      );
      const input = getByTestId('seg') as HTMLInputElement;
      focusSeg(input);
      for (const key of '2027-01-15') {
        fireEvent.keyDown(input, { key });
      }
      expect(input.value).toBe('2027-01-15');
    });

    it('clears the auto-advance flag when arrow keys adjust the segment', () => {
      const handler = vi.fn();
      const { getByTestId } = render(
        <Harness
          format="YYYY-MM-DD"
          initial={new Date(2024, 5, 7)}
          onChange={handler}
        />
      );
      const input = getByTestId('seg') as HTMLInputElement;
      focusSeg(input);
      for (const key of '2027') {
        fireEvent.keyDown(input, { key });
      }
      fireEvent.keyDown(input, { key: 'ArrowUp' });
      fireEvent.keyDown(input, { key: '-' });
      fireEvent.keyDown(input, { key: '1' });
      fireEvent.keyDown(input, { key: '5' });
      expect(input.value).toBe('2027-07-15');
    });

    it('clears the auto-advance flag after a paste', () => {
      const { getByTestId } = render(
        <Harness format="HH:mm:ss" initial={new Date(2024, 5, 7, 10, 30, 0)} />
      );
      const input = getByTestId('seg') as HTMLInputElement;
      focusSeg(input);
      for (const key of '14') {
        fireEvent.keyDown(input, { key });
      }
      fireEvent.paste(input, {
        clipboardData: { getData: () => '09:20:15' },
      });
      for (const key of ':45') {
        fireEvent.keyDown(input, { key });
      }
      expect(input.value).toBe('09:20:45');
    });

    it('clears the auto-advance flag when clicking the active segment', () => {
      const { getByTestId } = render(
        <Harness format="HH:mm:ss" initial={new Date(2024, 5, 7, 10, 30, 0)} />
      );
      const input = getByTestId('seg') as HTMLInputElement;
      focusSeg(input);
      for (const key of '14') {
        fireEvent.keyDown(input, { key });
      }
      input.setSelectionRange(3, 3);
      fireEvent.click(input);
      for (const key of ':45') {
        fireEvent.keyDown(input, { key });
      }
      expect(input.value).toBe('14:30:45');
    });

    it('clears the auto-advance flag on Enter', () => {
      const { getByTestId } = render(
        <Harness format="HH:mm:ss" initial={new Date(2024, 5, 7, 10, 30, 0)} />
      );
      const input = getByTestId('seg') as HTMLInputElement;
      focusSeg(input);
      for (const key of '14') {
        fireEvent.keyDown(input, { key });
      }
      fireEvent.keyDown(input, { key: 'Enter' });
      for (const key of ':45') {
        fireEvent.keyDown(input, { key });
      }
      expect(input.value).toBe('14:30:45');
    });
  });

  describe('separators after auto-advance', () => {
    it.each(['Backspace', 'Tab', 'blur'])(
      'moves to minutes on ":" after %s',
      action => {
        const { getByTestId } = render(
          <Harness format="HH:mm:ss" initial={at(10, 30)} />
        );
        const input = getByTestId('seg') as HTMLInputElement;
        focusSeg(input);
        for (const key of '14') fireEvent.keyDown(input, { key });
        expect(input.selectionStart).toBe(3);

        if (action === 'blur') act(() => input.blur());
        else fireEvent.keyDown(input, { key: action });

        if (action !== 'Backspace') {
          expect(input.dataset.active).toBe('none');
          fireEvent.focus(input);
        }
        expect(input.selectionStart).toBe(0);
        for (const key of ':45') fireEvent.keyDown(input, { key });
        expect(input.value).toBe('14:45:00');
      }
    );

    it.each([
      ['14:45', '14:45:00', 'HH:mm:ss', at(10, 30)],
      ['0945a/12', '09:45 AM 01/12/2026', 'hh:mm A MM/DD/YYYY', at(22, 30)],
      ['0945p/12', '09:45 PM 01/12/2026', 'hh:mm A MM/DD/YYYY', at(10, 30)],
    ] as const)('typing %s gives %s', (keys, expected, format, initial) => {
      const { getByTestId } = render(
        <Harness format={format} initial={initial} />
      );
      const input = getByTestId('seg') as HTMLInputElement;
      focusSeg(input);
      for (const key of keys) fireEvent.keyDown(input, { key });
      expect(input.value).toBe(expected);
    });
  });
});
