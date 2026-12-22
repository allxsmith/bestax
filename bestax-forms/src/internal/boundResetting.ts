import { useEffect, useRef } from 'react';
import { useMergedRef } from '@allxsmith/bestax-bulma';
import type { FormFieldCallerProps } from '../forms/useFormField';
import {
  useBoundControl,
  type BoundField,
  type FormBindingProps,
} from './bound';

/**
 * `useBoundControl` for TreeSelect, Cascader and Dropzone, which report an
 * empty value a task after their `<form>` resets, for whoever holds the
 * value to set. The form puts its own defaults back, just before that call
 * or just after it, whether a reset button started the reset or React Hook
 * Form's `reset()`, which resets the `<form>` itself when a native field is
 * registered in it. The empty value would replace them, or read to `Form` as
 * the form's own reset and stop it. So the call is dropped, and a reset
 * leaves the field to the form, as it does for the other controls.
 */
export function useBoundResettingControl<
  TProps extends FormBindingProps & FormFieldCallerProps,
  TEmpty,
>(
  props: TProps,
  ref: FormFieldCallerProps['ref'],
  empty: TEmpty
): BoundField<TProps> {
  const inputRef = useRef<HTMLInputElement>(null);
  const field = useBoundControl(
    props,
    useMergedRef<HTMLInputElement>(inputRef, ref),
    empty
  );
  const isResettingRef = useRef(false);
  // The control sets a timer of its own on the same event, before this one's
  // or after it. Clearing the flag from a timer set in a timer comes after
  // the control's either way.
  useEffect(() => {
    const root = inputRef.current!.getRootNode();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onReset = (event: Event) => {
      if (event.target !== inputRef.current?.form) return;
      isResettingRef.current = true;
      // A second reset in the same task has to outlast the control's second
      // call, so the first one's timer doesn't clear the flag.
      clearTimeout(timer);
      timer = setTimeout(() => {
        timer = setTimeout(() => {
          isResettingRef.current = false;
        });
      });
    };
    root.addEventListener('reset', onReset, true);
    return () => {
      root.removeEventListener('reset', onReset, true);
      clearTimeout(timer);
      isResettingRef.current = false;
    };
  }, []);

  return {
    ...field,
    onChange: (...event: unknown[]) => {
      if (!isResettingRef.current) field.onChange(...event);
    },
  };
}
