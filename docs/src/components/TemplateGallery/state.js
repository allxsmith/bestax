/**
 * The gallery's state lives in the query string, so a filtered view is a
 * link to share. The server renders each page with nothing picked, and the
 * browser applies the query once the page has hydrated, so what it renders
 * first matches the HTML it was sent.
 */
import { useCallback, useMemo } from 'react';
import { useHistory, useLocation } from '@docusaurus/router';
import useIsBrowser from '@docusaurus/useIsBrowser';
import { EMPTY_STATE, parseQuery, toQuery } from './gallery.mjs';

/**
 * `[state, setState, hrefFor]`: the state the query string holds for these
 * filters, a setter that replaces the query string (so typing in the search
 * box leaves no trail of history), and the link to this page in another
 * state, for links such as the pager's.
 */
export function useGalleryState(facets) {
  const isBrowser = useIsBrowser();
  const location = useLocation();
  const history = useHistory();
  const state = useMemo(
    () => (isBrowser ? parseQuery(location.search, facets) : EMPTY_STATE),
    [isBrowser, location.search, facets]
  );
  const setState = useCallback(
    next =>
      history.replace({
        pathname: history.location.pathname,
        search: toQuery(next, facets),
        // Docusaurus scrolls to the top when the hash changes to none, so a
        // filter ticked after a jump to the results keeps the reader there.
        hash: history.location.hash,
      }),
    [history, facets]
  );
  const hrefFor = useCallback(
    (next, hash = '') => `${location.pathname}${toQuery(next, facets)}${hash}`,
    [location.pathname, facets]
  );
  return [state, setState, hrefFor];
}
