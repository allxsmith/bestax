// What a set of filters is, apart from how it is drawn: the facets a page
// declares, the values a visitor has set, which of them are in force, and
// the items they leave. `useFilters` keeps the values, a search and a sort
// for a page, and `filterItems` is the same narrowing with no state, for a
// page that keeps its values elsewhere, such as its address.
import { useMemo, useState } from 'react';

/** One choice of a facet. */
export interface FacetOption {
  value: string;
  label: string;
  /** A Font Awesome name, drawn on a card, a segment or a select. */
  icon?: string;
  /**
   * How many items the choice would leave. `useFilters` counts it from the
   * items where the facet has an `accessor`; a page with counts of its own,
   * such as a server's, writes it here.
   */
  count?: number;
}

interface FacetBase<T> {
  /** Names the facet: its key in the values, and its controls' `name`. */
  id: string;
  /** What it filters, as its group is headed. */
  title: string;
  /**
   * Reads from an item what this facet filters on: the value or values a
   * choice is matched against, the number a range holds, or whether a
   * switch's condition is true of it. Left out, the facet narrows nothing by
   * itself and the page reads its value.
   */
  accessor?: (item: T) => string | string[] | number | boolean | undefined;
}

/** Any number of choices at once: checkboxes with counts, or cards. */
export interface ChecksFacet<T = unknown> extends FacetBase<T> {
  kind: 'checks' | 'cards';
  options: FacetOption[];
  /** Show this many choices and fold the rest under "Show n more". */
  showFirst?: number;
}

/** One choice of several: radios, a select or a segmented control. */
export interface ChoiceFacet<T = unknown> extends FacetBase<T> {
  kind: 'radios' | 'select' | 'segmented';
  options: FacetOption[];
  /** The choice that filters nothing, such as "Any time". The first, left out. */
  defaultValue?: string;
  /** A Font Awesome name for the icon inside a select. */
  icon?: string;
}

/** One condition, on or off. */
export interface SwitchFacet<T = unknown> extends FacetBase<T> {
  kind: 'switch';
  /** What the switch turns on, such as "Only homes open this weekend". */
  label: string;
  /** A small line under it. */
  help?: string;
}

/** A number: at least a value, or between two. */
export interface RangeFacet<T = unknown> extends FacetBase<T> {
  kind: 'range';
  min: number;
  max: number;
  step?: number;
  /** Two thumbs, a low and a high value. One thumb, "at least", left out. */
  range?: boolean;
  /**
   * With two thumbs, whether the high thumb at `max` means no upper limit,
   * as "$1.5M+" does.
   */
  openEnded?: boolean;
  /** The value in words, such as "$90k a year or more", beside the title and on its tag. */
  format: (value: number | [number, number]) => string;
  /** One thumb's value in words, such as "$400k", which a screen reader says for it. */
  formatValue?: (value: number) => string;
  /** What the ends of the track are labelled, such as "$30k" and "$200k+". */
  marks?: [string, string];
}

export type Facet<T = unknown> =
  ChecksFacet<T> | ChoiceFacet<T> | SwitchFacet<T> | RangeFacet<T>;

export type FilterValue =
  string | string[] | boolean | number | [number, number];

/** Each facet's value by its id. A facet with no entry is at its default. */
export type FilterValues = Record<string, FilterValue>;

/** A filter in force, as a tag shows it. */
export interface ActiveFilter {
  /** The facet's id, with the choice's value for one of several. */
  key: string;
  facet: string;
  label: string;
  /** The values with this one filter taken off. */
  without: FilterValues;
}

/** The value a facet has when it filters nothing. */
export function defaultValue(facet: Facet<never>): FilterValue {
  switch (facet.kind) {
    case 'checks':
    case 'cards':
      return [];
    case 'switch':
      return false;
    case 'range':
      return facet.range ? [facet.min, facet.max] : facet.min;
    default:
      return facet.defaultValue ?? facet.options[0]?.value ?? '';
  }
}

const finite = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

/**
 * A facet's value: what the visitor set, or its default. A value that isn't
 * one the facet takes, as an address typed by hand can give, is none: a
 * choice the facet doesn't offer, a range that isn't its numbers in order.
 */
export function valueOf(
  facet: Facet<never>,
  values: FilterValues
): FilterValue {
  const fallback = defaultValue(facet);
  const value = values[facet.id];
  switch (facet.kind) {
    case 'checks':
    case 'cards':
      return Array.isArray(value)
        ? facet.options
            .map(option => option.value)
            .filter(known => (value as unknown[]).includes(known))
        : fallback;
    case 'switch':
      return typeof value === 'boolean' ? value : fallback;
    case 'range': {
      const inside = (n: unknown): n is number =>
        finite(n) && n >= facet.min && n <= facet.max;
      if (facet.range) {
        return Array.isArray(value) &&
          value.length === 2 &&
          inside(value[0]) &&
          inside(value[1]) &&
          value[0] <= value[1]
          ? value
          : fallback;
      }
      return inside(value) ? value : fallback;
    }
    default:
      return facet.options.some(option => option.value === value)
        ? (value as string)
        : fallback;
  }
}

/** Whether a facet is set away from its default. */
export function isActive(facet: Facet<never>, values: FilterValues): boolean {
  const value = valueOf(facet, values);
  const fallback = defaultValue(facet);
  if (facet.kind === 'checks' || facet.kind === 'cards') {
    return (value as string[]).length > 0;
  }
  if (Array.isArray(value) && Array.isArray(fallback)) {
    return value[0] !== fallback[0] || value[1] !== fallback[1];
  }
  return value !== fallback;
}

function without(values: FilterValues, id: string): FilterValues {
  const next = { ...values };
  delete next[id];
  return next;
}

/** The filters in force, one per tag: each ticked choice, each facet set. */
export function activeFilters(
  facets: readonly Facet<never>[],
  values: FilterValues
): ActiveFilter[] {
  const active: ActiveFilter[] = [];
  for (const facet of facets) {
    if (!isActive(facet, values)) continue;
    const value = valueOf(facet, values);
    if (facet.kind === 'checks' || facet.kind === 'cards') {
      const ticked = value as string[];
      for (const option of facet.options) {
        if (!ticked.includes(option.value)) continue;
        const rest = ticked.filter(v => v !== option.value);
        active.push({
          key: `${facet.id}:${option.value}`,
          facet: facet.id,
          label: option.label,
          without:
            rest.length > 0
              ? { ...values, [facet.id]: rest }
              : without(values, facet.id),
        });
      }
      continue;
    }
    let label: string;
    if (facet.kind === 'switch') label = facet.label;
    else if (facet.kind === 'range') {
      label = facet.format(value as number | [number, number]);
    } else {
      label =
        facet.options.find(option => option.value === value)?.label ??
        String(value);
    }
    active.push({
      key: facet.id,
      facet: facet.id,
      label,
      without: without(values, facet.id),
    });
  }
  return active;
}

/** Whether an item passes one facet at the values given. */
export function matchesFacet<T>(
  item: T,
  facet: Facet<T>,
  values: FilterValues
): boolean {
  const plain = facet as Facet<never>;
  if (!facet.accessor || !isActive(plain, values)) return true;
  const value = valueOf(plain, values);
  const held = facet.accessor(item);
  if (facet.kind === 'switch') return Boolean(held);
  if (facet.kind === 'range') {
    if (typeof held !== 'number') return false;
    if (Array.isArray(value)) {
      const [low, high] = value as [number, number];
      const capped = !(facet.openEnded && high >= facet.max);
      return held >= low && (!capped || held <= high);
    }
    return held >= (value as number);
  }
  const mine = Array.isArray(held) ? held : [String(held)];
  if (facet.kind === 'checks' || facet.kind === 'cards') {
    return (value as string[]).some(v => mine.includes(v));
  }
  return mine.includes(value as string);
}

function matchesQuery<T>(
  item: T,
  query: string,
  search?: (item: T) => string
): boolean {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!search || words.length === 0) return true;
  const text = search(item).toLowerCase();
  return words.every(word => text.includes(word));
}

export interface FilterItemsOptions<T> {
  /** What a visitor typed in a search box. Every word has to be found. */
  query?: string;
  /** The text of an item the search reads. */
  search?: (item: T) => string;
  /** Leave one facet out, as counting its own choices does. */
  except?: string;
}

/** The items every facet and the search leave, in the order given. */
export function filterItems<T>(
  items: readonly T[],
  facets: readonly Facet<T>[],
  values: FilterValues,
  { query = '', search, except }: FilterItemsOptions<T> = {}
): T[] {
  return items.filter(
    item =>
      matchesQuery(item, query, search) &&
      facets.every(
        facet => facet.id === except || matchesFacet(item, facet, values)
      )
  );
}

/**
 * The facets with each choice's count filled in: how many items the choice
 * leaves, with every other facet and the search as they stand. A count the
 * page wrote is kept, and a facet without an `accessor` gets none.
 */
export function countFacets<T>(
  items: readonly T[],
  facets: readonly Facet<T>[],
  values: FilterValues,
  options: Omit<FilterItemsOptions<T>, 'except'> = {}
): Facet<T>[] {
  return facets.map(facet => {
    if (!('options' in facet) || !facet.accessor) return facet;
    const rest = filterItems(items, facets, values, {
      ...options,
      except: facet.id,
    });
    const fallback =
      facet.kind === 'checks' || facet.kind === 'cards'
        ? undefined
        : defaultValue(facet as Facet<never>);
    return {
      ...facet,
      options: facet.options.map(option => {
        if (option.count !== undefined) return option;
        const count =
          option.value === fallback
            ? rest.length
            : rest.filter(item => {
                const held = facet.accessor!(item);
                return (Array.isArray(held) ? held : [String(held)]).includes(
                  option.value
                );
              }).length;
        return { ...option, count };
      }),
    };
  });
}

/** One way to order the results. */
export interface SortOption<T> {
  value: string;
  label: string;
  /** Left out, the items keep the order they were given in. */
  compare?: (a: T, b: T) => number;
}

export interface UseFiltersOptions<T> {
  items: readonly T[];
  facets: readonly Facet<T>[];
  /** The values the page opens with. */
  initialValues?: FilterValues;
  /** The text of an item a search box reads. */
  search?: (item: T) => string;
  initialQuery?: string;
  /** The orders a visitor can pick. The first is the one a page opens in. */
  sorts?: readonly SortOption<T>[];
}

export interface UseFilters<T> {
  values: FilterValues;
  /** Every facet at once, which the panel's `onChange` takes. */
  setValues: (values: FilterValues) => void;
  setValue: (id: string, value: FilterValue) => void;
  /** Every facet back to its default. The search stays. */
  clearFilters: () => void;
  /** The facets and the search, both cleared. */
  clearAll: () => void;
  query: string;
  setQuery: (query: string) => void;
  sort: string;
  setSort: (sort: string) => void;
  /** The facets, with each choice's count. Hand these to the panel. */
  facets: Facet<T>[];
  active: ActiveFilter[];
  /** The items left, in the order picked. */
  results: T[];
  /** How many items there are before any filter. */
  total: number;
}

/** A page's filters, search and sort, and the items they leave. */
export function useFilters<T>({
  items,
  facets,
  initialValues = {},
  search,
  initialQuery = '',
  sorts = [],
}: UseFiltersOptions<T>): UseFilters<T> {
  const [values, setValues] = useState<FilterValues>(initialValues);
  const [query, setQuery] = useState(initialQuery);
  const [sort, setSort] = useState(sorts[0]?.value ?? '');

  const results = useMemo(() => {
    const left = filterItems(items, facets, values, { query, search });
    const compare = sorts.find(option => option.value === sort)?.compare;
    return compare ? [...left].sort(compare) : left;
  }, [items, facets, values, query, search, sorts, sort]);
  const counted = useMemo(
    () => countFacets(items, facets, values, { query, search }),
    [items, facets, values, query, search]
  );
  const active = useMemo(
    () => activeFilters(facets as readonly Facet<never>[], values),
    [facets, values]
  );

  return {
    values,
    setValues,
    setValue: (id, value) => setValues(now => ({ ...now, [id]: value })),
    clearFilters: () => setValues({}),
    clearAll: () => {
      setValues({});
      setQuery('');
    },
    query,
    setQuery,
    sort,
    setSort,
    facets: counted,
    active,
    results,
    total: items.length,
  };
}
