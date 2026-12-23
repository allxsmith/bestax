// A small value kept in this browser, which every component reading it
// follows, in this tab and in another. A store with a backend reads and
// writes these through its API instead.
import { useSyncExternalStore } from 'react';

export interface Kept<T> {
  get: () => T;
  set: (next: T) => void;
  subscribe: (listener: () => void) => () => void;
}

/** A value kept under `key`. `read` checks what storage held and gives the value, or the one to start from. */
export function createKept<T>(
  key: string,
  read: (held: unknown) => T
): Kept<T> {
  let value: T | undefined;
  // What storage held when it was read, so the same words give the same value.
  let held: string | null = null;
  // Whether storage refused the last write, so the value lives in memory.
  let unsaved = false;
  const listeners = new Set<() => void>();
  const load = (): T => {
    try {
      const now = localStorage.getItem(key);
      if (value !== undefined && now === held) return value;
      held = now;
      return (value = read(JSON.parse(now ?? 'null') as unknown));
    } catch {
      return (value ??= read(null));
    }
  };
  const follow = (event: StorageEvent) => {
    if (event.key !== null && event.key !== key) return;
    value = undefined;
    listeners.forEach(listener => listener());
  };
  return {
    // With nothing listening, another tab's write goes unheard, so it's read
    // again. A write storage refused lives here alone.
    get: () =>
      value === undefined || (listeners.size === 0 && !unsaved)
        ? load()
        : value,
    set: next => {
      value = next;
      try {
        const written = JSON.stringify(next);
        localStorage.setItem(key, written);
        held = written;
        unsaved = false;
      } catch {
        unsaved = true;
      }
      listeners.forEach(listener => listener());
    },
    subscribe: listener => {
      if (listeners.size === 0) {
        window.addEventListener('storage', follow);
      }
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) window.removeEventListener('storage', follow);
      };
    },
  };
}

export const useKept = <T>(kept: Kept<T>) =>
  useSyncExternalStore(kept.subscribe, kept.get);
