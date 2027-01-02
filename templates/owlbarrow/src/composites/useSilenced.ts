import { useState } from 'react';

const KEY = 'owlbarrow-silenced';

function read(known: string[]): string[] | null {
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return Array.isArray(kept) ? known.filter(id => kept.includes(id)) : null;
  } catch {
    return null;
  }
}

/**
 * The sources silenced to see what it would do, kept in this browser. Until
 * one is pressed, and after `set(null)`, they're the ones that really are.
 */
export function useSilenced(known: string[], really: string[]) {
  const [picked, setPicked] = useState(() => read(known));
  const set = (next: string[] | null) => {
    setPicked(next);
    try {
      if (next) localStorage.setItem(KEY, JSON.stringify(next));
      else localStorage.removeItem(KEY);
    } catch {
      // Storage is blocked, so it lasts as long as the page.
    }
  };
  const off = picked ?? really;
  const isPicked =
    off.length !== really.length || off.some(id => !really.includes(id));
  return { off, isPicked, set };
}
