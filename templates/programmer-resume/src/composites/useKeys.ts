import { useEffect, useRef } from 'react';
import { useHasKeys } from './hooks';

/**
 * Runs what a key is for, unless someone is typing or a dialog is open. A key
 * with nothing to do is left to the rest of the page.
 */
export function useKeys(does: Record<string, (() => void) | undefined>) {
  const hasKeys = useHasKeys();
  const doesRef = useRef(does);
  useEffect(() => {
    doesRef.current = does;
  });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const { target, key } = event;
      if (
        (!hasKeys && key !== 'Escape') ||
        event.defaultPrevented ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        event.isComposing ||
        (target instanceof HTMLElement &&
          (target.isContentEditable ||
            target.closest('input, textarea, select, [role="dialog"]'))) ||
        document.querySelector('[role="dialog"][aria-modal="true"]')
      )
        return;
      const run = Object.hasOwn(doesRef.current, key)
        ? doesRef.current[key]
        : undefined;
      if (!run) return;
      event.preventDefault();
      run();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hasKeys]);
}
