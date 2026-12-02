// INTERNAL: deliberately not exported from src/index.ts.
import type React from 'react';
import { useMemo } from 'react';

/** A ref a merge hands the node to: an object, a callback, or none. */
export type MergeableRef<T> = React.Ref<T> | undefined;

/**
 * One callback ref that hands each node to every ref given, in the order
 * given: an object ref has its `current` set, and a callback ref is called.
 * A callback that returns a cleanup, as React 19 allows, has it held and run
 * when the node goes, in place of a call with `null`, on React 18 as well;
 * a callback that returns none gets `null`, as React gives it. The merged ref
 * itself returns nothing, so React always detaches it with `null` and every
 * object ref is cleared.
 *
 * Each call makes a new ref, so a component calls `useMergedRef` instead,
 * which keeps one while the refs stay the same.
 *
 * @function mergeRefs
 * @param refs - The refs to hand each node to, such as a component's own and
 *   the one forwarded to it.
 * @returns A callback ref to put on the element.
 */
export function mergeRefs<T>(
  ...refs: ReadonlyArray<MergeableRef<T>>
): React.RefCallback<T> {
  const cleanups: Array<(() => void) | null> = [];
  return (node: T | null) => {
    refs.forEach((ref, i) => {
      if (typeof ref === 'function') {
        if (node === null) {
          const cleanup = cleanups[i];
          cleanups[i] = null;
          if (cleanup) cleanup();
          else ref(null);
          return;
        }
        const returned: unknown = ref(node);
        cleanups[i] =
          typeof returned === 'function' ? (returned as () => void) : null;
      } else if (ref) {
        (ref as React.MutableRefObject<T | null>).current = node;
      }
    });
  };
}

/**
 * `mergeRefs` for a component, kept from one render to the next while the
 * refs stay the same. A new ref each render would have React detach the old
 * one with `null` and attach the new one on every commit, which runs a
 * caller's callback, and any cleanup it returned, each time.
 *
 * It takes up to three refs, so the hook's dependencies stay a list React
 * can check; a state setter counts as a callback ref.
 *
 * @function useMergedRef
 * @param first - The first ref to hand each node to.
 * @param second - The second, such as the one forwarded to the component.
 * @param third - The third.
 * @returns A callback ref to put on the element.
 */
export function useMergedRef<T>(
  first: MergeableRef<T>,
  second?: MergeableRef<T>,
  third?: MergeableRef<T>
): React.RefCallback<T> {
  return useMemo(() => mergeRefs(first, second, third), [first, second, third]);
}
