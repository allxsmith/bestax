import { useState } from 'react';

/**
 * A value the caller holds, or one this hook holds when the caller doesn't:
 * the `x` / `defaultX` pair of a component's props. The caller holds it
 * whenever `controlled` isn't `undefined`. The setter changes only the value
 * held here and reports nothing: the component calls its own `onXChange`.
 *
 * The same hook as bestax-bulma's internal `useControlled`. That package
 * keeps it internal, and exporting a hook this small would make it its
 * public API for good, so the charts keep a copy; keep the two in step.
 */
export function useControlled<T>(controlled: T | undefined, initial: T) {
  const [own, setOwn] = useState(initial);
  const isControlled = controlled !== undefined;
  const set = (next: T) => {
    if (!isControlled) setOwn(next);
  };
  return [isControlled ? controlled : own, set] as const;
}
