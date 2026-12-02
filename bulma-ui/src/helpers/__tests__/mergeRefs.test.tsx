import React, { useRef, useState } from 'react';
import { act, render, screen } from '@testing-library/react';
import { mergeRefs, useMergedRef } from '../mergeRefs';

describe('mergeRefs', () => {
  test('sets an object ref to the node, and to null when it goes', () => {
    const ref: React.MutableRefObject<string | null> = { current: null };
    const merged = mergeRefs(ref);
    merged('node');
    expect(ref.current).toBe('node');
    merged(null);
    expect(ref.current).toBeNull();
  });

  test('calls a callback ref with the node, and with null when it goes', () => {
    const ref = vi.fn();
    const merged = mergeRefs(ref);
    merged('node');
    merged(null);
    expect(ref.mock.calls).toEqual([['node'], [null]]);
  });

  test('hands the node to every ref, in the order given', () => {
    const calls: string[] = [];
    const object: React.MutableRefObject<string | null> = { current: null };
    const merged = mergeRefs<string>(
      node => {
        calls.push(`first ${node}`);
      },
      object,
      node => {
        calls.push(`last ${node} ${object.current}`);
      }
    );
    merged('node');
    expect(calls).toEqual(['first node', 'last node node']);
    calls.length = 0;
    merged(null);
    expect(calls).toEqual(['first null', 'last null null']);
  });

  test('skips refs that are null or undefined', () => {
    const ref: React.MutableRefObject<string | null> = { current: null };
    const merged = mergeRefs(null, undefined, ref);
    expect(() => merged('node')).not.toThrow();
    expect(ref.current).toBe('node');
  });

  test('runs a cleanup a callback returns in place of a call with null', () => {
    const cleanup = vi.fn();
    const ref = vi.fn(() => cleanup);
    const merged = mergeRefs<string>(ref);
    merged('node');
    expect(cleanup).not.toHaveBeenCalled();
    merged(null);
    expect(cleanup).toHaveBeenCalledTimes(1);
    expect(ref.mock.calls).toEqual([['node']]);
  });

  test('keeps each callback’s cleanup apart', () => {
    const cleanup = vi.fn();
    const withCleanup = vi.fn(() => cleanup);
    const plain = vi.fn();
    const merged = mergeRefs<string>(withCleanup, plain);
    merged('node');
    merged(null);
    expect(cleanup).toHaveBeenCalledTimes(1);
    expect(withCleanup.mock.calls).toEqual([['node']]);
    expect(plain.mock.calls).toEqual([['node'], [null]]);
  });

  test('runs a cleanup once, and goes back to null when the next attach returns none', () => {
    const cleanup = vi.fn();
    let returns: (() => void) | undefined = cleanup;
    const ref = vi.fn(() => returns);
    const merged = mergeRefs<string>(ref);
    merged('first');
    merged(null);
    returns = undefined;
    merged('second');
    merged(null);
    expect(cleanup).toHaveBeenCalledTimes(1);
    expect(ref.mock.calls).toEqual([['first'], ['second'], [null]]);
  });

  test('ignores a return that is not a function', () => {
    const ref = vi.fn(() => 'not a cleanup' as unknown as void);
    const merged = mergeRefs<string>(ref);
    merged('node');
    merged(null);
    expect(ref.mock.calls).toEqual([['node'], [null]]);
  });

  test('returns nothing, so React detaches it with null', () => {
    const merged = mergeRefs<string>(() => () => {});
    expect(merged('node')).toBeUndefined();
  });
});

describe('useMergedRef', () => {
  const Probe = ({
    forwarded,
    seen,
  }: {
    forwarded: React.Ref<HTMLDivElement>;
    seen: (merged: React.RefCallback<HTMLDivElement>) => void;
  }) => {
    const ownRef = useRef<HTMLDivElement | null>(null);
    const [, setCount] = useState(0);
    const merged = useMergedRef(ownRef, forwarded);
    seen(merged);
    return (
      <div ref={merged} data-testid="probe">
        <button type="button" onClick={() => setCount(c => c + 1)}>
          render
        </button>
      </div>
    );
  };

  test('keeps one ref from render to render while the refs stay the same', () => {
    const forwarded = vi.fn();
    const seen: React.RefCallback<HTMLDivElement>[] = [];
    render(<Probe forwarded={forwarded} seen={m => seen.push(m)} />);
    act(() => screen.getByRole('button').click());
    expect(seen.length).toBeGreaterThan(1);
    expect(new Set(seen).size).toBe(1);
    // Attached once: a new ref each render would detach and attach again.
    expect(forwarded.mock.calls).toEqual([[screen.getByTestId('probe')]]);
  });

  test('makes a new ref when one of the refs changes, detaching the old', () => {
    const first = vi.fn();
    const second = vi.fn();
    const seen: React.RefCallback<HTMLDivElement>[] = [];
    const { rerender } = render(
      <Probe forwarded={first} seen={m => seen.push(m)} />
    );
    rerender(<Probe forwarded={second} seen={m => seen.push(m)} />);
    const node = screen.getByTestId('probe');
    expect(seen[0]).not.toBe(seen[seen.length - 1]);
    expect(first.mock.calls).toEqual([[node], [null]]);
    expect(second.mock.calls).toEqual([[node]]);
  });

  test('hands the element to a forwarded ref, and null on unmount', () => {
    const forwarded = React.createRef<HTMLDivElement>();
    const { unmount } = render(<Probe forwarded={forwarded} seen={() => {}} />);
    expect(forwarded.current).toBe(screen.getByTestId('probe'));
    unmount();
    expect(forwarded.current).toBeNull();
  });

  test('takes a third ref, such as a state setter', () => {
    const forwarded = React.createRef<HTMLSpanElement>();
    let shown: HTMLSpanElement | null = null;
    const Three = () => {
      const ownRef = useRef<HTMLSpanElement | null>(null);
      const [node, setNode] = useState<HTMLSpanElement | null>(null);
      shown = node;
      const merged = useMergedRef<HTMLSpanElement>(ownRef, setNode, forwarded);
      return <span ref={merged} data-testid="three" />;
    };
    const { unmount } = render(<Three />);
    const span = screen.getByTestId('three');
    expect(shown).toBe(span);
    expect(forwarded.current).toBe(span);
    unmount();
    expect(forwarded.current).toBeNull();
  });

  test('runs a forwarded callback’s cleanup on unmount instead of calling it with null', () => {
    const cleanup = vi.fn();
    const forwarded = vi.fn(() => cleanup);
    const { unmount } = render(<Probe forwarded={forwarded} seen={() => {}} />);
    const node = screen.getByTestId('probe');
    unmount();
    expect(cleanup).toHaveBeenCalledTimes(1);
    expect(forwarded.mock.calls).toEqual([[node]]);
  });
});
