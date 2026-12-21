// "My schedule": the talks a visitor bookmarked, kept in this browser. A
// small store with no React, so every bookmark on every page stays in step.
import { useSyncExternalStore } from 'react';

const KEY = 'glasspier-schedule';
/** What a first visit starts with, so the schedule shows a saved session. */
const STARTING = [
  'the-web-we-keep',
  'tokens-all-the-way-down',
  'dark-mode-is-a-design-system',
];

const listeners = new Set<() => void>();
let saved: string[] = read();

function read(): string[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (Array.isArray(stored))
      return stored.filter((id): id is string => typeof id === 'string');
  } catch {
    // Storage is blocked or holds something else: start over.
  }
  return STARTING;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function toggleSaved(id: string) {
  saved = saved.includes(id) ? saved.filter(s => s !== id) : [...saved, id];
  try {
    localStorage.setItem(KEY, JSON.stringify(saved));
  } catch {
    // Storage is blocked: the bookmarks last until the tab closes.
  }
  listeners.forEach(listener => listener());
}

/** The saved talks' ids. */
export function useSaved(): string[] {
  return useSyncExternalStore(subscribe, () => saved);
}
