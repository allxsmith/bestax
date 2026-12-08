import { act, renderHook } from '@testing-library/react';
import { useControlled } from '../useControlled';

describe('useControlled', () => {
  it('holds the value itself when the caller passes undefined', () => {
    const { result } = renderHook(() => useControlled<string>(undefined, 'a'));
    expect(result.current[0]).toBe('a');
    act(() => result.current[1]('b'));
    expect(result.current[0]).toBe('b');
  });

  it("returns the caller's value, and its setter does nothing", () => {
    const { result, rerender } = renderHook(
      ({ value }: { value: string | undefined }) => useControlled(value, 'a'),
      { initialProps: { value: 'x' } }
    );
    expect(result.current[0]).toBe('x');
    act(() => result.current[1]('b'));
    expect(result.current[0]).toBe('x');
    rerender({ value: 'y' });
    expect(result.current[0]).toBe('y');
  });

  it('counts null as a controlled value', () => {
    const { result } = renderHook(() =>
      useControlled<string | null>(null, 'a')
    );
    expect(result.current[0]).toBeNull();
    act(() => result.current[1]('b'));
    expect(result.current[0]).toBeNull();
  });

  it('ignores a later initial value, as useState does', () => {
    const { result, rerender } = renderHook(
      ({ initial }: { initial: string }) =>
        useControlled<string>(undefined, initial),
      { initialProps: { initial: 'a' } }
    );
    rerender({ initial: 'b' });
    expect(result.current[0]).toBe('a');
  });

  it('keeps the setter from render to render', () => {
    const { result, rerender } = renderHook(
      ({ value }: { value: string | undefined }) => useControlled(value, 'a'),
      { initialProps: { value: undefined as string | undefined } }
    );
    const first = result.current[1];
    act(() => first('b'));
    rerender({ value: undefined });
    expect(result.current[1]).toBe(first);
  });

  it('holds a function as a value, never calling it', () => {
    const initial = vi.fn(() => 'called');
    const next = vi.fn(() => 'called');
    const { result } = renderHook(() =>
      useControlled<() => string>(undefined, initial)
    );
    expect(result.current[0]).toBe(initial);
    act(() => result.current[1](next));
    expect(result.current[0]).toBe(next);
    expect(initial).not.toHaveBeenCalled();
    expect(next).not.toHaveBeenCalled();
  });
});
