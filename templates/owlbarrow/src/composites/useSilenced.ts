import { useState } from 'react';

const KEY = 'owlbarrow-silenced';

/** What the visitor picked against how it was: silenced, or switched back on. */
interface Picked {
  off: string[];
  on: string[];
}

const NONE: Picked = { off: [], on: [] };

const strings = (value: unknown) =>
  Array.isArray(value) ? value.filter(one => typeof one === 'string') : [];

function read(): Picked {
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (!kept || typeof kept !== 'object') return NONE;
    const { off, on } = kept as Record<string, unknown>;
    return { off: strings(off), on: strings(on) };
  } catch {
    return NONE;
  }
}

/**
 * The sources silenced to see what it would do. This browser keeps what was
 * picked, each way, so a source that falls silent later shows as silent here
 * too, also one that had been silenced on purpose. `set(null)` goes back to
 * how it is.
 */
export function useSilenced(known: string[], really: string[]) {
  const [picked, setPicked] = useState(read);
  const set = (next: string[] | null) => {
    const now = next
      ? {
          // What was picked before stays picked, also where it's so by now.
          off: next.filter(
            id => !really.includes(id) || picked.off.includes(id)
          ),
          on: known.filter(
            id =>
              !next.includes(id) &&
              (really.includes(id) || picked.on.includes(id))
          ),
        }
      : NONE;
    setPicked(now);
    try {
      if (now.off.length || now.on.length)
        localStorage.setItem(KEY, JSON.stringify(now));
      else localStorage.removeItem(KEY);
    } catch {
      // Storage is blocked, so it lasts as long as the page.
    }
  };
  const off = known.filter(id =>
    really.includes(id) ? !picked.on.includes(id) : picked.off.includes(id)
  );
  return {
    off,
    isPicked: known.some(id => off.includes(id) !== really.includes(id)),
    set,
  };
}
