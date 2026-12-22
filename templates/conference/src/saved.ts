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
let saved: string[] = stored() ?? STARTING;

/** What this browser keeps, or null when it keeps nothing readable. */
function stored(): string[] | null {
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (Array.isArray(kept))
      return kept.filter((id): id is string => typeof id === 'string');
  } catch {
    // Storage is blocked or holds something else.
  }
  return null;
}

// Another tab saved or removed a talk.
window.addEventListener('storage', event => {
  if (event.key !== KEY && event.key !== null) return;
  saved = stored() ?? STARTING;
  listeners.forEach(listener => listener());
});

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function toggleSaved(id: string) {
  // Start from what is kept, which another tab may have changed.
  saved = stored() ?? saved;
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
