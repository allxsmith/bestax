import { useState } from 'react';
import { useLocation, useNavigationType, useSearchParams } from 'react-router';

/**
 * A page's choices, such as a filter and a page number, kept in its address,
 * so Back and a shared link both open it as it was. Takes the names the
 * address uses, and returns what each holds, '' for none, and a way to change
 * some of them. A change replaces the address unless it is a new `page`,
 * which Back then steps through.
 */
export function useAddress<Name extends string>(...names: Name[]) {
  const { key, state } = useLocation();
  const type = useNavigationType();
  const [params, setParams] = useSearchParams();
  const read = () =>
    Object.fromEntries(
      names.map(name => [name, params.get(name) ?? ''])
    ) as Record<Name, string>;
  // Held here as well, since a box that waited for the address would lose
  // letters typed fast.
  const [held, setHeld] = useState(read);
  const [seen, setSeen] = useState(key);
  if (seen !== key) {
    setSeen(key);
    // Back, Forward or a link: the address says what to show.
    if (type === 'POP' || (state as { own?: boolean } | null)?.own !== true)
      setHeld(read());
  }
  const change = (next: Partial<Record<Name, string>>, isPage = false) => {
    const all = { ...held, ...next };
    setHeld(all);
    setParams(
      Object.fromEntries(names.flatMap(n => (all[n] ? [[n, all[n]]] : []))),
      { replace: !isPage, preventScrollReset: true, state: { own: true } }
    );
  };
  return [held, change] as const;
}

/** A page number out of the address, or 1 where it names none. */
export const pageOf = (text: string) =>
  /^[1-9]\d{0,3}$/.test(text) ? Number(text) : 1;
