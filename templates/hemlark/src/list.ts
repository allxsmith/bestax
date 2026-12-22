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
  // Whether storage refused the last write, so the value lives in memory.
  let unsaved = false;
  const listeners = new Set<() => void>();
  const load = (): T => {
    try {
      return read(JSON.parse(localStorage.getItem(key) ?? 'null') as unknown);
    } catch {
      return read(null);
    }
  };
  const follow = (event: StorageEvent) => {
    if (event.key !== null && event.key !== key) return;
    value = undefined;
    listeners.forEach(listener => listener());
  };
  return {
    get: () => (value ??= load()),
    set: next => {
      value = next;
      try {
        localStorage.setItem(key, JSON.stringify(next));
        unsaved = false;
      } catch {
        unsaved = true;
      }
      listeners.forEach(listener => listener());
    },
    subscribe: listener => {
      if (listeners.size === 0) {
        window.addEventListener('storage', follow);
        // Another tab may have written while nothing here was listening.
        if (!unsaved) value = undefined;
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
