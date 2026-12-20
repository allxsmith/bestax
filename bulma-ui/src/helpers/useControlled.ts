import { useCallback, useState } from 'react';

/**
 * Holds a component's state when the caller doesn't: the `value` / `defaultValue` pair of its props, or `open` / `defaultOpen`, controlled when the caller passes the value and uncontrolled when it passes only the default.
 *
 * The caller controls the value whenever `controlled` isn't `undefined`, so
 * `null` is a controlled value, and the hook returns it as given. Otherwise it
 * returns the value it holds itself, which starts as `initial`; a later
 * `initial` is ignored, as `useState` ignores one. The setter changes only the
 * value held here, so while the caller controls it, the setter does nothing,
 * and the value changes when the caller passes a new one. It reports nothing
 * either: the component calls its own `onChange` (or `onOpenChange`) beside
 * it, with the same value, so a controlling caller hears about the change and
 * an uncontrolled one shows it.
 *
 * The setter takes the next value. It's the same function from render to
 * render while the value stays controlled, or stays uncontrolled, so it can go
 * in a dependency array. A value that is itself a function is called the way
 * `useState` calls one, as an initializer and as an updater, so hold a
 * function in an object.
 *
 * @function
 * @param controlled - The caller's value, or `undefined` to hold one here.
 * @param initial - The value held here to begin with.
 * @returns The current value, and the setter for the one held here.
 *
 * @example
 * const [open, setOwnOpen] = useControlled(props.open, props.defaultOpen ?? false);
 * const setOpen = (next: boolean) => {
 *   setOwnOpen(next);
 *   props.onOpenChange?.(next);
 * };
 */
export function useControlled<T>(
  controlled: T | undefined,
  initial: T
): readonly [value: T, setValue: (next: T) => void] {
  const [own, setOwn] = useState(initial);
  const isControlled = controlled !== undefined;
  const set = useCallback(
    (next: T) => {
      if (!isControlled) setOwn(next);
    },
    [isControlled]
  );
  return [isControlled ? controlled : own, set] as const;
}
