import { useEffect, useId, useMemo, useRef, useState } from 'react';
import clsx from 'clsx';
import Link from '@docusaurus/Link';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import Heading from '@theme/Heading';
import {
  EMPTY_STATE,
  SORTS,
  facetCounts,
  filterFacets,
  filterRows,
  narrowestFilter,
  pageNumbers,
  paginate,
  PAGE_SIZE,
  searchTest,
  searchWords,
  sortRows,
  toggleValue,
  valueOf,
} from './gallery.mjs';
import FilterPanel from './FilterPanel';
import SearchBox from './SearchBox';
import TemplateCard from './TemplateCard';
import { useGalleryState } from './state';
import styles from './styles.module.css';

/** Where a reader asks for a template the gallery lacks. */
const SUGGEST = 'https://github.com/allxsmith/bestax/issues/new/choose';

/** The anchor the pager's links land on, the top of the results. */
const RESULTS = 'results';

const plural = n => (n === 1 ? 'template' : 'templates');

/** How many templates show, and which of them this page holds. */
function resultText(total, shown, { page, pages }) {
  if (pages > 1) {
    const first = (page - 1) * PAGE_SIZE + 1;
    return `Showing ${first} to ${first + shown - 1} of ${total} ${plural(total)}`;
  }
  return `${total} ${plural(total)}`;
}

/** The values picked, each a button that drops it. */
function PickedValues({ facets, state, setState }) {
  const picked = facets.flatMap(facet =>
    (state.filters[facet.id] ?? []).map(id => ({ facet, id }))
  );
  if (picked.length === 0) return null;
  return (
    <ul
      className={clsx('clean-list', styles.picked)}
      aria-label="Picked filters"
    >
      {picked.map(({ facet, id }) => {
        const label = valueOf(facet, id)?.label ?? id;
        return (
          <li key={`${facet.id}=${id}`}>
            <button
              type="button"
              className={styles.pickedChip}
              onClick={() => setState(toggleValue(state, facet.id, id))}
            >
              <span className={styles.srOnly}>Remove the filter </span>
              {facet.label}: {label}
              <span aria-hidden="true"> ×</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Numbered pages of results, each a link, so a page is a link to share.
 * Only the query string changes between pages, which Docusaurus scrolls
 * for no more than a change of hash, so `onTurn` tells the grid which page
 * a link is about to open, for it to bring its top into view.
 */
function Pager({ state, page, pages, hrefFor, onTurn }) {
  if (pages <= 1) return null;
  const to = n => hrefFor({ ...state, page: n });
  return (
    <nav aria-label="Pages of templates" className={styles.pager}>
      <ul className="pagination">
        {page > 1 && (
          <li className="pagination__item">
            <Link
              className="pagination__link"
              onClick={() => onTurn(page - 1)}
              to={to(page - 1)}
            >
              Previous
            </Link>
          </li>
        )}
        {pageNumbers(page, pages).map((n, i) =>
          n === null ? (
            <li
              key={`gap-${i}`}
              className="pagination__item"
              aria-hidden="true"
            >
              …
            </li>
          ) : (
            <li
              key={n}
              className={clsx(
                'pagination__item',
                n === page && 'pagination__item--active'
              )}
            >
              <Link
                className="pagination__link"
                onClick={() => onTurn(n)}
                to={to(n)}
                aria-current={n === page ? 'page' : undefined}
              >
                <span className={styles.srOnly}>Page </span>
                {n}
              </Link>
            </li>
          )
        )}
        {page < pages && (
          <li className="pagination__item">
            <Link
              className="pagination__link"
              onClick={() => onTurn(page + 1)}
              to={to(page + 1)}
            >
              Next
            </Link>
          </li>
        )}
      </ul>
    </nav>
  );
}

/**
 * What a search that finds nothing says: drop the one filter that brings
 * back the most, start over, or ask for the template.
 */
function NoResults({ rows, state, setState, facets, index }) {
  const narrowest = narrowestFilter(rows, state, facets, index);
  return (
    <div className={styles.empty}>
      <p className={styles.emptyTitle}>No template matches these filters.</p>
      <p className={styles.emptyActions}>
        {narrowest && (
          <button
            type="button"
            className="button button--primary button--sm"
            onClick={() => setState(narrowest.state)}
          >
            Remove {narrowest.label} to see {narrowest.count}{' '}
            {plural(narrowest.count)}
          </button>
        )}
        <button
          type="button"
          className="button button--secondary button--sm"
          onClick={() => setState(EMPTY_STATE)}
        >
          Clear the search and filters
        </button>
      </p>
      <p>
        Looking for something the gallery lacks?{' '}
        <Link href={SUGGEST}>Suggest a template</Link>.
      </p>
    </div>
  );
}

/**
 * The filters as a drawer, for a screen too narrow for the panel beside the
 * grid: a modal dialog, which the browser keeps the focus in and closes on
 * Escape.
 */
function FilterDrawer({ open, onClose, shown, children }) {
  const ref = useRef(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (open && dialog && !dialog.open) dialog.showModal();
    if (!open && dialog?.open) dialog.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      className={styles.drawer}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={event => {
        // A click on the backdrop lands on the dialog itself.
        if (event.target === ref.current) onClose();
      }}
    >
      <div className={styles.drawerHead}>
        {/* A plain heading: the theme's would put a `#` link first in the
            dialog, where the focus starts. */}
        <h2 id={titleId} className={styles.panelTitle}>
          Filters
        </h2>
        <button
          type="button"
          className={styles.drawerClose}
          onClick={onClose}
          aria-label="Close the filters"
        >
          ×
        </button>
      </div>
      <div className={styles.drawerBody}>{children}</div>
      <div className={styles.drawerFoot}>
        <button
          type="button"
          className="button button--primary button--block"
          onClick={onClose}
        >
          Show {shown} {plural(shown)}
        </button>
      </div>
    </dialog>
  );
}

/**
 * The grid of templates with its filters, search, sort and pages: the
 * gallery's home and every landing page show their rows through this.
 * `omit` leaves out filters the page is already narrowed by, and `search`
 * says whether the search box goes above the grid (the home page puts it in
 * its header).
 */
export default function TemplateBrowser({
  labels,
  rows,
  omit,
  title,
  search = true,
}) {
  const facets = useMemo(
    () => filterFacets(labels, { omit: omit ?? [] }),
    [labels, omit]
  );
  const [state, setState, hrefFor] = useGalleryState(facets);
  // The build checks each link's anchor against the ids pages register, and
  // only Heading and Link register theirs, so the results section registers
  // its own: the pager's links and the home page's rails land on it.
  useBrokenLinks().collectAnchor(RESULTS);
  const index = useMemo(() => searchWords(rows, labels), [rows, labels]);
  const test = useMemo(() => searchTest(state.q, index), [state.q, index]);
  const matches = useMemo(
    () => sortRows(filterRows(rows, state, facets, test), state.sort),
    [rows, state, facets, test]
  );
  const counts = useMemo(
    () => facetCounts(rows, state, facets, test),
    [rows, state, facets, test]
  );
  const { items, page, pages } = paginate(matches, state.page);
  const [drawer, setDrawer] = useState(false);
  const headingId = useId();
  // A page turned from the pager brings the top of the results into view,
  // with the focus on their heading, as a new page would. The pager names
  // the page it opens, and only landing on that page counts, so a link to
  // the page already shown leaves nothing behind for a later filter to set
  // off.
  const turned = useRef(null);
  useEffect(() => {
    const target = turned.current;
    turned.current = null;
    if (target !== page) return;
    const heading = document.getElementById(headingId);
    heading?.focus({ preventScroll: true });
    heading?.closest('section')?.scrollIntoView({ block: 'start' });
  }, [page, headingId]);
  const sortId = useId();
  const pickedCount = Object.values(state.filters).flat().length;
  const clearFilters = () => setState({ ...state, filters: {}, page: 1 });

  const panel = (
    <FilterPanel
      facets={facets}
      state={state}
      setState={setState}
      counts={counts}
    />
  );

  return (
    <section
      id={RESULTS}
      className={styles.browser}
      aria-labelledby={headingId}
    >
      <Heading
        as="h2"
        id={headingId}
        className={styles.browserTitle}
        tabIndex={-1}
      >
        {title}
      </Heading>
      <div className={styles.browserLayout}>
        <aside className={styles.sidebar} aria-label="Filters">
          <div className={styles.panelHead}>
            <p className={styles.panelTitle}>Filters</p>
            {pickedCount > 0 && (
              <button
                type="button"
                className={styles.linkButton}
                onClick={clearFilters}
              >
                Clear filters
              </button>
            )}
          </div>
          {panel}
        </aside>
        <div className={styles.results}>
          {search && <SearchBox state={state} setState={setState} />}
          <div className={styles.toolbar}>
            <button
              type="button"
              className={clsx(
                'button button--secondary button--sm',
                styles.filtersButton
              )}
              aria-haspopup="dialog"
              onClick={() => setDrawer(true)}
            >
              Filters
              {pickedCount > 0 && ` (${pickedCount})`}
            </button>
            <p className={styles.resultCount} role="status">
              {resultText(matches.length, items.length, { page, pages })}
            </p>
            <span className={styles.sort}>
              <label htmlFor={sortId}>Sort by</label>
              <select
                id={sortId}
                value={state.sort}
                onChange={event =>
                  setState({ ...state, sort: event.target.value, page: 1 })
                }
              >
                {SORTS.map(sort => (
                  <option key={sort.id} value={sort.id}>
                    {sort.label}
                  </option>
                ))}
              </select>
            </span>
          </div>
          <PickedValues facets={facets} state={state} setState={setState} />
          {matches.length === 0 ? (
            <NoResults
              rows={rows}
              state={state}
              setState={setState}
              facets={facets}
              index={index}
            />
          ) : (
            <ul className={clsx('clean-list', styles.grid)}>
              {items.map(row => (
                <TemplateCard key={row.slug} row={row} labels={labels} />
              ))}
            </ul>
          )}
          <Pager
            state={state}
            page={page}
            pages={pages}
            hrefFor={hrefFor}
            onTurn={target => {
              turned.current = target === page ? null : target;
            }}
          />
        </div>
      </div>
      <FilterDrawer
        open={drawer}
        onClose={() => setDrawer(false)}
        shown={matches.length}
      >
        {drawer && (
          <>
            {pickedCount > 0 && (
              <button
                type="button"
                className={styles.linkButton}
                onClick={clearFilters}
              >
                Clear filters
              </button>
            )}
            {panel}
          </>
        )}
      </FilterDrawer>
    </section>
  );
}
