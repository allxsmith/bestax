import {
  useEffect,
  useRef,
  useSyncExternalStore,
  type KeyboardEvent as Press,
} from 'react';
import { keep, readKept } from './keep';

// Whether one key on its own does something. It can be turned off, since
// speech input and a slip of the hand press letters too (WCAG 2.1.4).
const KEY = 'single-keys';
let on = readKept(KEY, true);
const listeners = new Set<() => void>();

export function setSingleKeys(next: boolean) {
  on = next;
  keep(KEY, next);
  for (const listener of listeners) listener();
}

export const useSingleKeys = () =>
  useSyncExternalStore(
    listener => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => on,
    () => true
  );

/** Typing goes to the field, and an open dialog or menu has its own keys. */
const busy = (target: EventTarget | null) =>
  (target instanceof Element &&
    target.closest(
      'input:not([type="checkbox"]), textarea, select, [contenteditable], [role="menu"]'
    ) !== null) ||
  document.querySelector('[aria-modal="true"]') !== null;

/** "g i", after a g pressed less than a second ago. */
let last = { key: '', at: 0 };

/**
 * Runs what a key names while the component is on the page: `j`, `Shift+J`,
 * `?`, or two in a row, `g i`. A key held down counts once.
 */
export function useShortcuts(keys: Record<string, (() => void) | undefined>) {
  const latestRef = useRef(keys);
  useEffect(() => {
    latestRef.current = keys;
  });
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || event.isComposing) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (busy(event.target)) return;
      if (!on && event.key.length === 1) return;
      // Enter on a link or a button is that one's own.
      if (
        event.key === 'Enter' &&
        (event.target as Element).closest?.('a, button, [role="tab"]')
      )
        return;
      const letter = /^[a-z]$/i.test(event.key);
      const key =
        event.shiftKey && letter
          ? `Shift+${event.key.toUpperCase()}`
          : event.key;
      const pair =
        last.at > event.timeStamp - 1000 ? `${last.key} ${key}` : key;
      const run = latestRef.current[pair] ?? latestRef.current[key];
      if (!run) return;
      event.preventDefault();
      run();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
}

// The one before this one, kept once for every component that listens, and
// noted after they've all had the key.
if (typeof window !== 'undefined')
  window.addEventListener('keydown', event => {
    const { key, timeStamp: at } = event;
    setTimeout(() => {
      if (!busy(event.target)) last = { key, at };
    });
  });

/** Ctrl or Cmd with Enter, but not the Enter that picks an input method's word. */
export const isSendKey = ({ key, metaKey, ctrlKey, nativeEvent }: Press) =>
  key === 'Enter' &&
  (metaKey || ctrlKey) &&
  !nativeEvent.isComposing &&
  // Safari's name for the same Enter, once its composing has ended.
  nativeEvent.keyCode !== 229;
