// A value kept in this browser, the same in every tab that's open: the till
// in one and the kitchen screen in another stay in step.
import type { z } from 'zod';

export interface Store<Value> {
  read: () => Value;
  write: (next: Value) => void;
  subscribe: (listener: () => void) => () => void;
}

export function keptStore<Value>(
  key: string,
  schema: z.ZodType,
  first: Value
): Store<Value> {
  const listeners = new Set<() => void>();
  const tell = () => listeners.forEach(listener => listener());
  let held: Value | undefined;
  const load = (): Value => {
    try {
      const text = window.localStorage.getItem(key);
      // Anything could have been written there, so it has to fit.
      return text ? (schema.parse(JSON.parse(text)) as Value) : first;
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
        else window.localStorage.setItem(key, JSON.stringify(next));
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
