// INTERNAL: deliberately not exported from src/index.ts.
import { useEffect } from 'react';
import { useLatestRef } from './useLatestRef';

type ElementRef = { readonly current: Element | null };

/** What `useFormReset` takes beside the control's element and the callback. */
interface FormResetOptions {
  /**
   * The element to read where `ref` holds none, for a control that renders
   * as one or the other, as a picker is a lone input where the browser's own
   * picker stands in.
   */
  otherRef?: ElementRef;
  /**
   * The control's own `form` prop, for a control that doesn't put it on an
   * element `ref` holds at all times: the form with that id is then the
   * control's, as it is a field's, and with no such form it has none.
   */
  form?: string | undefined;
}

/**
 * The form a control belongs to, read from an element of the control.
 *
 * A field (an input, a select, a textarea, a button) knows its own form,
 * which follows its `form` attribute. For the element around a control, the
 * part that carries a `form` attribute answers first, then the first field
 * inside it, and with neither, the `<form>` around the element.
 */
function formOf(
  element: Element,
  formId: string | undefined
): HTMLFormElement | null {
  if (formId !== undefined) {
    const root = element.getRootNode() as Document | ShadowRoot;
    const named = formId === '' ? null : root.getElementById(formId);
    return named instanceof HTMLFormElement ? named : null;
  }
  // A fieldset has a form of its own too, the one around it, which says
  // nothing of the form its fields name.
  if ('form' in element && !(element instanceof HTMLFieldSetElement)) {
    return element.form as HTMLFormElement | null;
  }
  const field =
    element.querySelector('[form]') ??
    element.querySelector('input, select, textarea');
  return field && 'form' in field
    ? (field.form as HTMLFormElement | null)
    : element.closest('form');
}

/**
 * Calls `onReset` once a reset of the control's form has gone ahead, so a
 * control that keeps its own value can put it back, as a native field's goes
 * back.
 *
 * The reset event fires before the form resets, and a listener after this
 * one can still cancel it, so the call comes a task later, and only if the
 * reset went ahead. By then the browser has reset the native fields, the
 * control's own among them. It's heard on the control's document, or the
 * shadow root it's in, and matched to the control's form as it is then, so a
 * form its `form` attribute names that mounts later, or a `form` that
 * changes, is followed, and a reset already under way still lands.
 *
 * @function useFormReset
 * @param ref - An element of the control, mounted with it: a field of its
 *   own, or the element around its parts.
 * @param onReset - Called after the reset. The latest one given is called.
 * @param options - Another element to read, and the control's `form` prop.
 */
export function useFormReset(
  ref: ElementRef,
  onReset: () => void,
  { otherRef = ref, form }: FormResetOptions = {}
): void {
  const onResetRef = useLatestRef(onReset);
  const formRef = useLatestRef(form);
  useEffect(() => {
    const element = ref.current ?? otherRef.current;
    if (!element) return;
    const root = element.getRootNode();
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const onFormReset = (event: Event) => {
      const current = ref.current ?? otherRef.current;
      if (!current || event.target !== formOf(current, formRef.current)) {
        return;
      }
      const timer = setTimeout(() => {
        timers.delete(timer);
        if (!event.defaultPrevented) onResetRef.current();
      });
      timers.add(timer);
    };
    root.addEventListener('reset', onFormReset, true);
    return () => {
      root.removeEventListener('reset', onFormReset, true);
      timers.forEach(clearTimeout);
    };
  }, [ref, otherRef, onResetRef, formRef]);
}
