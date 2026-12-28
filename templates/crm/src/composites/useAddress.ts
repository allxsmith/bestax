// A list's choices, such as its search and its sort, kept in its address, so
// Back, a reload and a shared link all open it as it was.
import { useEffect, useRef, useState } from 'react';
import {
  useLocation,
  useNavigation,
  useNavigationType,
  useSearchParams,
  useHref,
} from 'react-router';
import type { DataTableColumn, DataTableSort } from '@allxsmith/bestax-bulma';

/**
 * Takes the names the address uses, and returns what each holds, '' for none,
 * a way to change some of them, and the address's query with some of them
 * changed, for a link. A change replaces the address, so Back leaves the list
 * in one step.
 */
export function useAddress<Name extends string>(...names: Name[]) {
  type Held = Record<Name, string>;
  const { key, state, pathname } = useLocation();
  // Where a navigation goes is the whole address, its folder included.
  const here = useHref(pathname);
  const { location: next } = useNavigation();
  const type = useNavigationType();
  const [params, setParams] = useSearchParams();
  const read = (from = params) =>
    Object.fromEntries(names.map(name => [name, from.get(name) ?? ''])) as Held;
  const filled = (all: Held) =>
    Object.fromEntries(names.flatMap(n => (all[n] ? [[n, all[n]]] : [])));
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
  // A link to this page, such as a view's, counts from the click, so a letter
  // typed before it has opened adds to it.
  const [going, setGoing] = useState<string>();
  if (
    next?.pathname === here &&
    next.key !== going &&
    (next.state as { own?: boolean } | null)?.own !== true
  ) {
    setGoing(next.key);
    setHeld(read(new URLSearchParams(next.search)));
  }
  // The table changes its search and its page one after the other, so the
  // second starts from what the first left.
  const latestRef = useRef(held);
  useEffect(() => {
    latestRef.current = held;
  }, [held]);
  const change = (next: Partial<Held>) => {
    const all = { ...latestRef.current, ...next };
    latestRef.current = all;
    setHeld(all);
    setParams(filled(all), {
      replace: true,
      preventScrollReset: true,
      state: { own: true },
    });
  };
  const addressWith = (next: Partial<Held>) =>
    new URLSearchParams(filled({ ...held, ...next })).toString();
  return [held, change, addressWith] as const;
}

/** A page number out of the address, or 1 where it names none. */
const pageOf = (text: string) =>
  /^[1-9]\d{0,3}$/.test(text) ? Number(text) : 1;

/**
 * A table's search, sort and page as `useDataTable` takes them, out of the
 * address's `q`, `sort` and `page`. A sort is its column, with a minus in
 * front of one that runs down: `value`, `-value`.
 */
export function tableInAddress<TRow>(
  held: { q: string; sort: string; page: string },
  change: (next: { q?: string; sort?: string; page?: string }) => void,
  columns: DataTableColumn<TRow>[]
) {
  const id = held.sort.replace(/^-/, '');
  const sort: DataTableSort[] = columns.some(c => c.id === id && c.sortable)
    ? [{ id, direction: held.sort === id ? 'ascending' : 'descending' }]
    : [];
  return {
    search: held.q,
    onSearchChange: (q: string) => change({ q }),
    sort,
    onSortChange: ([first]: DataTableSort[]) =>
      change({
        sort: first
          ? `${first.direction === 'descending' ? '-' : ''}${first.id}`
          : '',
      }),
    page: pageOf(held.page),
    onPageChange: (page: number) =>
      change({ page: page > 1 ? String(page) : '' }),
  };
}
