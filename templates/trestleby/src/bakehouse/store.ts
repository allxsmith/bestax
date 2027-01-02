// A value kept in this browser, the same in every tab that's open.
import type { z } from 'zod';

export interface Store<Value> {
  read: () => Value;
  write: (next: Value) => void;
  subscribe: (listener: () => void) => () => void;
}

const isKept = (kept: unknown): kept is { from: unknown; value: unknown } =>
  typeof kept === 'object' &&
  kept !== null &&
  'from' in kept &&
  'value' in kept;

/** A short name for what a store starts from, which a change to it changes. */
const nameOf = (value: unknown) => {
  let name = 0;
  for (const letter of JSON.stringify(value))
    name = (name * 31 + letter.charCodeAt(0)) | 0;
  return name.toString(36);
};

/** What's kept is dropped once `first` is something else, as it's from before. */
export function keptStore<Value>(
  key: string,
  schema: z.ZodType,
  first: Value
): Store<Value> {
  const listeners = new Set<() => void>();
  const tell = () => listeners.forEach(listener => listener());
  const from = nameOf(first);
  let held: Value | undefined;
  const load = (): Value => {
    try {
      const text = window.localStorage.getItem(key);
      if (!text) return first;
      const kept: unknown = JSON.parse(text);
      if (!isKept(kept) || kept.from !== from) return first;
      // Anything could have been written there, so it has to fit.
      return schema.parse(kept.value) as Value;
    } catch {
      // Storage is blocked, or what it holds can't be read.
      return first;
    }
  };
  // Another tab's change shows in this one.
  window.addEventListener('storage', event => {
    if (event.key !== null && event.key !== key) return;
    held = undefined;
    tell();
  });
  return {
    read: () => (held ??= load()),
    write: next => {
      held = next;
      try {
        if (next === first) window.localStorage.removeItem(key);
        else
          window.localStorage.setItem(
            key,
            JSON.stringify({ from, value: next })
          );
      } catch {
        // Storage is blocked, so a change lasts until the page closes.
      }
      tell();
    },
    subscribe: listener => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
