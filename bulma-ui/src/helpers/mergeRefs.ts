import type React from 'react';
import { useMemo } from 'react';

/**
 * One callback ref that hands an element to every ref given, in the order given, such as a component's own ref and the one forwarded to it.
 *
 * An object ref has its `current` set, and a callback ref is called. A
 * callback that returns a cleanup, as React 19 allows, has it held and run
 * when the element goes, in place of a call with `null`, on React 18 as well;
 * a callback that returns none gets `null`, as React gives it. The merged ref
 * itself returns nothing, so React always detaches it with `null` and every
 * object ref is cleared.
 *
 * Each call makes a new ref, and React detaches the old one and attaches the
 * new one whenever the ref on an element changes, which runs each callback
 * again. So in a component, call `useMergedRef`, which keeps one ref while the
 * refs given stay the same. `mergeRefs` is for a ref made once, outside a
 * render, or inside a `useMemo` of your own.
 *
 * @function
 * @param refs - The refs to hand each element to: objects, callbacks, or
 *   `undefined` and `null`, which are skipped.
 * @returns A callback ref to put on the element.
 *
 * @example
 * const ref = mergeRefs(measureRef, (node: HTMLDivElement) => {
 *   observer.observe(node);
 *   return () => observer.unobserve(node);
 * });
 */
export function mergeRefs<T>(
  ...refs: ReadonlyArray<React.Ref<T> | undefined>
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
 * One ref for an element that hands it to up to three refs, such as a component's own ref and the one forwarded to it, kept from one render to the next while those refs stay the same.
 *
 * It's `mergeRefs` for a component. A new ref each render would have React
 * detach the old one with `null` and attach the new one on every commit,
 * which runs a caller's callback, and any cleanup it returned, each time. An
 * inline callback is a new ref each render too, so wrap one in `useCallback`;
 * a ref object and a `useState` setter keep their identity already, and a
 * setter counts as a callback ref.
 *
 * It takes up to three refs, so the hook's dependencies stay a list React
 * can check. For more, merge some of them with a second `useMergedRef` first.
 *
 * @function
 * @param first - The first ref to hand the element to.
 * @param second - The second, such as the one forwarded to the component.
 * @param third - The third.
 * @returns A callback ref to put on the element.
 *
 * @example
 * const TextField = forwardRef<HTMLInputElement, TextFieldProps>((props, ref) => {
 *   const inputRef = useRef<HTMLInputElement>(null);
 *   const setRef = useMergedRef(inputRef, ref);
 *   return <input ref={setRef} {...props} />;
 * });
 */
export function useMergedRef<T>(
  first: React.Ref<T> | undefined,
  second?: React.Ref<T> | undefined,
  third?: React.Ref<T> | undefined
): React.RefCallback<T> {
  return useMemo(() => mergeRefs(first, second, third), [first, second, third]);
}
