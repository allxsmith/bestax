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

  it('keeps the setter from render to render while the value stays uncontrolled', () => {
    const { result, rerender } = renderHook(
      ({ initial }: { initial: string }) =>
        useControlled<string>(undefined, initial),
      { initialProps: { initial: 'a' } }
    );
    const first = result.current[1];
    act(() => first('b'));
    rerender({ initial: 'c' });
    expect(result.current[0]).toBe('b');
    expect(result.current[1]).toBe(first);
  });

  it('keeps the setter from render to render while the value stays controlled', () => {
    const { result, rerender } = renderHook(
      ({ value }: { value: string | undefined }) => useControlled(value, 'a'),
      { initialProps: { value: 'x' as string | undefined } }
    );
    const first = result.current[1];
    rerender({ value: 'y' });
    expect(result.current[1]).toBe(first);
  });

  it('gives a new setter when the caller takes the value over or lets it go, and each one acts for its own side', () => {
    const { result, rerender } = renderHook(
      ({ value }: { value: string | undefined }) => useControlled(value, 'a'),
      { initialProps: { value: undefined as string | undefined } }
    );
    const own = result.current[1];
    rerender({ value: 'x' });
    const held = result.current[1];
    expect(held).not.toBe(own);
    act(() => held('b'));
    expect(result.current[0]).toBe('x');
    rerender({ value: undefined });
    expect(result.current[1]).not.toBe(held);
    expect(result.current[0]).toBe('a');
    act(() => result.current[1]('c'));
    expect(result.current[0]).toBe('c');
  });

  it('treats a function as useState does, as an initializer and an updater', () => {
    const { result } = renderHook(() =>
      useControlled<number>(undefined, (() => 1) as unknown as number)
    );
    expect(result.current[0]).toBe(1);
    act(() => result.current[1](((n: number) => n + 1) as unknown as number));
    expect(result.current[0]).toBe(2);
  });
});
