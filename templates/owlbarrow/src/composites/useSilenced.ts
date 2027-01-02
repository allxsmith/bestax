import { useState } from 'react';

const KEY = 'owlbarrow-silenced';

function read(): string[] {
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return Array.isArray(kept) ? kept : [];
  } catch {
    return [];
  }
}

/**
 * The sources silenced to see what it would do. What's kept in this browser
 * is which ones differ from how it is, so a source that falls silent later
 * shows as silent here too. `set(null)` goes back to how it is.
 */
export function useSilenced(known: string[], really: string[]) {
  const [kept, setKept] = useState(read);
  const flipped = known.filter(id => kept.includes(id));
  const set = (next: string[] | null) => {
    const differ = known.filter(
      id => next && next.includes(id) !== really.includes(id)
    );
    setKept(differ);
    try {
      if (differ.length) localStorage.setItem(KEY, JSON.stringify(differ));
      else localStorage.removeItem(KEY);
    } catch {
      // Storage is blocked, so it lasts as long as the page.
    }
  };
  const off = known.filter(id => really.includes(id) !== flipped.includes(id));
  return { off, isPicked: flipped.length > 0, set };
}
