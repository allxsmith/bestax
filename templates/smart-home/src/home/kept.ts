/**
 * What this browser remembers between visits: the routines, the passes and the
 * settings. To keep them on a server, load and save them here.
 */
import { useSyncExternalStore } from 'react';
import type { z } from 'zod';

export interface Kept<T> {
  get: () => T;
  set: (next: T | ((was: T) => T)) => void;
  subscribe: (listener: () => void) => () => void;
}

/** `schema` says what was saved can be used. Anything else gives `start`. */
export function keep<T>(key: string, schema: z.ZodType<T>, start: T): Kept<T> {
  const name = `candlewren-${key}`;
  const read = (): T => {
    try {
      const saved = localStorage.getItem(name);
      const parsed = saved ? schema.safeParse(JSON.parse(saved)) : null;
      return parsed?.success ? parsed.data : start;
    } catch {
      // Storage is blocked or holds something else, so this visit starts anew.
      return start;
    }
  };
  let value = read();
  const listeners = new Set<() => void>();
  // Another tab of the app, such as the one on the wall.
  window.addEventListener('storage', event => {
    if (event.key !== name && event.key !== null) return;
    value = read();
    listeners.forEach(listener => listener());
  });
  return {
    get: () => value,
    set: next => {
      value =
        typeof next === 'function' ? (next as (was: T) => T)(value) : next;
      try {
        localStorage.setItem(name, JSON.stringify(value));
      } catch {
        // It lasts until the tab closes.
      }
      listeners.forEach(listener => listener());
    },
    subscribe: listener => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export function useKept<T>(kept: Kept<T>) {
  const value = useSyncExternalStore(kept.subscribe, kept.get);
  return [value, kept.set] as const;
}
