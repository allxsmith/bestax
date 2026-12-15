/**
 * What the template gallery's pages do with their rows, apart from drawing
 * them: the filters and the query string that holds them, the search, the
 * counts beside each filter value, the sort, the pages of results and the
 * rails. Each listing page gets its rows from the plugin (plugins/templates.js)
 * as a compact index, a row per template, and the labels of every kind,
 * industry and facet value from templates/taxonomy.json.
 *
 * A row is `{ slug, title, description, kind, industries, facets, featured,
 * added, updated, image, words }`: `kind` and each industry as a manifest
 * names it (`store/storefront`), `facets` the values of each facet by facet
 * id, `words` the tags and component names the search reads too. Fields
 * with nothing in them are left out.
 *
 * Plain functions with no imports, so the tests read this file as it is.
 */

/** The sort orders, the first being the default. */
export const SORTS = [
  { id: 'featured', label: 'Featured' },
  { id: 'newest', label: 'Newest' },
  { id: 'updated', label: 'Recently updated' },
  { id: 'title', label: 'A to Z' },
];

export const DEFAULT_SORT = SORTS[0].id;

/**
 * The Accessibility facet's value that only a scan of a template's pages
 * gives, never a manifest: plugins/template-gallery.mjs refuses it typed,
 * and a template's page shows it from the scan's result alone.
 */
export const SCANNED = 'a11y-scan';

/** Templates on one page of results. */
export const PAGE_SIZE = 36;

/**
 * The query string's own keys. Every other key is a filter's, named by its
 * facet id, so the plugin refuses a facet that takes one of these.
 */
export const QUERY_KEYS = ['q', 'sort', 'page'];

/** The two axes, which the panel shows ahead of the facets. */
export const AXES = [
  {
    id: 'kind',
    label: 'Kind',
    description: 'What sort of site it is.',
    from: 'kinds',
  },
  {
    id: 'industry',
    label: 'Industry',
    description: 'Who the site is for.',
    from: 'industries',
  },
];

/**
 * The filters, in the order the panel shows them: Kind, Industry, then each
 * facet in the taxonomy's order. A value is `{ id, label, description,
 * children }`, a subkind or subindustry's id being `parent/child` as a
 * manifest names it. `omit` leaves out filters by id, such as the axis a
 * landing page is already narrowed to.
 */
export function filterFacets(labels, { omit = [] } = {}) {
  const value = ({ id, label, description }) => ({ id, label, description });
  const axes = AXES.map(axis => ({
    id: axis.id,
    label: axis.label,
    description: axis.description,
    values: labels[axis.from].map(group => ({
      ...value(group),
      children: group.children.map(child => ({
        ...value(child),
        id: `${group.id}/${child.id}`,
        children: [],
      })),
    })),
  }));
  const facets = labels.facets.map(facet => ({
    ...value(facet),
    values: facet.values.map(item => ({ ...value(item), children: [] })),
  }));
  return [...axes, ...facets].filter(facet => !omit.includes(facet.id));
}

/** Every value of a filter, each parent ahead of its children. */
export const valuesOf = facet =>
  facet.values.flatMap(item => [item, ...item.children]);

/** A value of a filter by id, or undefined. */
export const valueOf = (facet, id) =>
  valuesOf(facet).find(item => item.id === id);

/** A row's values for a filter. */
export function rowValues(row, facetId) {
  if (facetId === 'kind') return [row.kind];
  if (facetId === 'industry') return row.industries ?? [];
  return row.facets?.[facetId] ?? [];
}

/** Whether a picked value covers a row's value: itself, or a child of it. */
const covers = (picked, value) =>
  value === picked || value.startsWith(`${picked}/`);

/** Whether a row has any of the picked values of a filter (OR). */
export function matchesFacet(row, facetId, picked) {
  if (!picked?.length) return true;
  const values = rowValues(row, facetId);
  return picked.some(p => values.some(value => covers(p, value)));
}

/** The gallery's state with nothing picked. */
export const EMPTY_STATE = Object.freeze({
  q: '',
  sort: DEFAULT_SORT,
  page: 1,
  filters: Object.freeze({}),
});

/**
 * The state a query string holds: `q`, `sort`, `page`, and each filter's
 * picked values under its facet id, repeated for more than one. A value the
 * filters lack, a sort that is not one, and a page that is not a whole
 * number from 1 are dropped, so an old or mistyped link still opens.
 */
export function parseQuery(search, facets) {
  const params = new URLSearchParams(search);
  const filters = {};
  for (const facet of facets) {
    const picked = params.getAll(facet.id);
    const known = valuesOf(facet)
      .map(item => item.id)
      .filter(id => picked.includes(id));
    if (known.length) filters[facet.id] = known;
  }
  const sort = params.get('sort');
  const page = params.get('page') ?? '';
  return {
    q: params.get('q') ?? '',
    sort: SORTS.some(item => item.id === sort) ? sort : DEFAULT_SORT,
    page: /^[1-9]\d{0,5}$/.test(page) ? Number(page) : 1,
    filters,
  };
}

/** A query string value, keeping `/` readable as a URL may. */
const encode = value => encodeURIComponent(value).replace(/%2F/g, '/');

/**
 * The query string for a state, `?…` or empty, with the defaults left out
 * and the filters in the panel's order, so one view has one link.
 */
export function toQuery(state, facets) {
  const parts = [];
  if (state.q) parts.push(`q=${encode(state.q)}`);
  for (const facet of facets) {
    for (const value of state.filters[facet.id] ?? []) {
      parts.push(`${facet.id}=${encode(value)}`);
    }
  }
  if (state.sort !== DEFAULT_SORT) parts.push(`sort=${state.sort}`);
  if (state.page > 1) parts.push(`page=${state.page}`);
  return parts.length ? `?${parts.join('&')}` : '';
}

/** Whether a search or a filter narrows the rows. */
export const isFiltered = state =>
  state.q.trim() !== '' ||
  Object.values(state.filters).some(values => values.length > 0);

/**
 * The state with one filter value picked or unpicked, back on page 1. A
 * picked parent already covers its children, so picking a child drops its
 * parent, which narrows the results, and picking a parent drops its
 * children.
 */
export function toggleValue(state, facetId, value) {
  const picked = state.filters[facetId] ?? [];
  const [parent, child] = value.split('/');
  const next = picked.includes(value)
    ? picked.filter(item => item !== value)
    : [
        ...picked.filter(item =>
          child ? item !== parent : !item.startsWith(`${value}/`)
        ),
        value,
      ];
  const filters = { ...state.filters, [facetId]: next };
  if (next.length === 0) delete filters[facetId];
  return { ...state, filters, page: 1 };
}

/* ---- search ------------------------------------------------------------ */

/** The words of a text, lowercase, without accents. */
export function words(text) {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

/**
 * The edit distance between two words, counting a swap of two neighboring
 * letters as one edit (optimal string alignment), or `max + 1` when it is
 * plainly more than `max`.
 */
export function editDistance(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let before = [];
  let previous = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let value = Math.min(
        previous[j] + 1,
        current[j - 1] + 1,
        previous[j - 1] + cost
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        value = Math.min(value, before[j - 2] + 1);
      }
      current[j] = value;
    }
    before = previous;
    previous = current;
  }
  return previous[b.length];
}

/** How many typos a search word may hold: none in a short word. */
export const typosAllowed = token =>
  token.length >= 8 ? 2 : token.length >= 4 ? 1 : 0;

/**
 * Whether a search word finds a word of a template: the start of it, or
 * the whole or the start of it with the typos the search word may hold.
 */
export function wordMatches(token, word) {
  if (word.startsWith(token)) return true;
  const max = typosAllowed(token);
  if (max === 0) return false;
  return (
    editDistance(token, word, max) <= max ||
    (word.length > token.length &&
      editDistance(token, word.slice(0, token.length), max) <= max)
  );
}

/**
 * What the search reads of each row, by slug: the words of its title,
 * description, kind and industries (by their labels) and its tags and
 * components.
 */
export function searchWords(rows, labels) {
  const label = (groups, value) => {
    const [parent, child] = value.split('/');
    const group = groups.find(item => item.id === parent);
    const sub = group?.children.find(item => item.id === child);
    return [group?.label, sub?.label].filter(Boolean).join(' ');
  };
  return new Map(
    rows.map(row => [
      row.slug,
      [
        ...new Set(
          words(
            [
              row.title,
              row.description,
              label(labels.kinds, row.kind),
              ...(row.industries ?? []).map(value =>
                label(labels.industries, value)
              ),
              row.words ?? '',
            ].join(' ')
          )
        ),
      ],
    ])
  );
}

/**
 * A test for whether a row matches a search: each word of the query finds
 * one of the row's words. An empty query matches every row.
 */
export function searchTest(query, index) {
  const tokens = words(query);
  if (tokens.length === 0) return () => true;
  return row => {
    const own = index.get(row.slug) ?? [];
    return tokens.every(token => own.some(word => wordMatches(token, word)));
  };
}

/* ---- results ------------------------------------------------------------ */

/**
 * The rows a state shows: each matches the search, and for each filter,
 * any of its picked values. `except` leaves one filter out, which is how a
 * filter's own counts are taken.
 */
export function filterRows(rows, state, facets, search, except) {
  return rows.filter(
    row =>
      search(row) &&
      facets.every(
        facet =>
          facet.id === except ||
          matchesFacet(row, facet.id, state.filters[facet.id])
      )
  );
}

/**
 * The count beside each filter value, by facet id and value id: how many
 * templates that value shows, with the search and every other filter as
 * they are. Within a filter the values add (OR), so a filter's own picks
 * are left out of its counts. A parent counts a template once however many
 * of its children the template has.
 */
export function facetCounts(rows, state, facets, search) {
  const counts = {};
  for (const facet of facets) {
    const tally = {};
    for (const row of filterRows(rows, state, facets, search, facet.id)) {
      const values = new Set(
        rowValues(row, facet.id).flatMap(value => [value, value.split('/')[0]])
      );
      for (const value of values) tally[value] = (tally[value] ?? 0) + 1;
    }
    counts[facet.id] = tally;
  }
  return counts;
}

const byTitle = (a, b) => a.title.localeCompare(b.title, 'en');

const ORDERS = {
  featured: (a, b) =>
    Number(Boolean(b.featured)) - Number(Boolean(a.featured)) || byTitle(a, b),
  newest: (a, b) => b.added.localeCompare(a.added) || byTitle(a, b),
  updated: (a, b) => b.updated.localeCompare(a.updated) || byTitle(a, b),
  title: byTitle,
};

/** The rows in a sort order, as a new list. */
export const sortRows = (rows, sort) =>
  [...rows].sort(ORDERS[sort] ?? ORDERS[DEFAULT_SORT]);

/**
 * One page of results: `{ items, page, pages }`, with `page` held to the
 * pages there are, so a link past the end shows the last page.
 */
export function paginate(rows, page, size = PAGE_SIZE) {
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const at = Math.min(Math.max(1, page), pages);
  return { items: rows.slice((at - 1) * size, at * size), page: at, pages };
}

/**
 * The page numbers a pager shows: the first, the last, and the current one
 * with its neighbors, with null where a run of pages is skipped.
 */
export function pageNumbers(page, pages) {
  const shown = [
    ...new Set([1, page - 1, page, page + 1, pages].filter(n => n >= 1)),
  ]
    .filter(n => n <= pages)
    .sort((a, b) => a - b);
  const out = [];
  for (const n of shown) {
    const last = out[out.length - 1];
    if (last !== undefined && n - last === 2) out.push(last + 1);
    else if (last !== undefined && n - last > 2) out.push(null);
    out.push(n);
  }
  return out;
}

/**
 * When nothing matches, the one filter (or the search) to drop that brings
 * back the most templates: `{ facetId, value, label, count, state }`, with
 * `facetId` null for the search, or null when dropping any one alone still
 * finds nothing.
 */
export function narrowestFilter(rows, state, facets, index) {
  const candidates = [];
  if (state.q.trim()) {
    candidates.push({
      facetId: null,
      value: state.q,
      label: `Search: ${state.q.trim()}`,
      state: { ...state, q: '', page: 1 },
    });
  }
  for (const facet of facets) {
    for (const value of state.filters[facet.id] ?? []) {
      candidates.push({
        facetId: facet.id,
        value,
        label: `${facet.label}: ${valueOf(facet, value)?.label ?? value}`,
        state: toggleValue(state, facet.id, value),
      });
    }
  }
  let best = null;
  for (const candidate of candidates) {
    const count = filterRows(
      rows,
      candidate.state,
      facets,
      searchTest(candidate.state.q, index)
    ).length;
    if (count > 0 && (!best || count > best.count)) {
      best = { ...candidate, count };
    }
  }
  return best;
}

/* ---- the home page ------------------------------------------------------ */

/** The days a template counts as new for, before the day the site was built. */
export const NEW_DAYS = 30;

/** The day `days` before an ISO day, as YYYY-MM-DD. */
export function daysBefore(day, days) {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
}

const has = (row, facetId, value) => rowValues(row, facetId).includes(value);

/**
 * The rails the home page shows above the grid, each `{ id, title, more,
 * test }`: `more` is the state its link opens, or null where the grid's
 * first page already is that list. A `more` with filters opens exactly the
 * rail's templates ("See all"); one with only a sort opens every template in
 * that order, the rail's first.
 */
export const RAILS = [
  {
    id: 'featured',
    title: 'Featured',
    more: null,
    test: row => Boolean(row.featured),
  },
  {
    id: 'new',
    title: 'New this month',
    more: { sort: 'newest' },
    test: (row, { today }) => row.added > daysBefore(today, NEW_DAYS),
  },
  {
    id: 'starters',
    title: 'Starters',
    more: { filters: { level: ['starter'] } },
    test: row => has(row, 'level', 'starter'),
  },
  {
    id: 'charts',
    title: 'Uses bestax-charts',
    more: { filters: { uses: ['charts'] } },
    test: row => has(row, 'uses', 'charts'),
  },
  {
    id: 'ai',
    title: 'Uses bestax-ai',
    more: { filters: { uses: ['ai'] } },
    test: row => has(row, 'uses', 'ai'),
  },
];

/** Cards a rail shows before its "See all" link. */
export const RAIL_SIZE = 3;

/**
 * The rails with templates in them, each with its first RAIL_SIZE rows in
 * the order its list is sorted in, and the count of all of them. `today`
 * is the day the site was built, so the page reads the same on the server
 * and in the browser.
 */
export function rails(rows, { today }) {
  return RAILS.map(rail => {
    const all = rows.filter(row => rail.test(row, { today }));
    const sorted = sortRows(all, rail.more?.sort ?? DEFAULT_SORT);
    return { ...rail, rows: sorted.slice(0, RAIL_SIZE), count: all.length };
  }).filter(rail => rail.count > 0);
}

/**
 * The tiles for an axis's top-level values, `kinds` or `industries`, each
 * `{ id, label, description, count }`, leaving out a value no template has,
 * since it has no page.
 */
export function axisTiles(rows, labels, from) {
  const axis = AXES.find(item => item.from === from);
  return labels[from]
    .map(group => ({
      id: group.id,
      label: group.label,
      description: group.description,
      count: rows.filter(row => matchesFacet(row, axis.id, [group.id])).length,
    }))
    .filter(tile => tile.count > 0);
}
