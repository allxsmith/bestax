import { useLayoutEffect, useState } from 'react';

/**
 * The original is four HTML pages that link to each other. Here each page is
 * a component, and the address's hash names the one to show (`#/fruits`), so
 * the app needs no router package and every page opens from a static host or
 * a sandbox's preview as it is.
 */
export const routes = {
  home: '#/',
  fruits: '#/fruits',
  services: '#/services',
  contact: '#/contact',
} as const;

export type Route = keyof typeof routes;

/** The page a hash names, or the home page for any other. */
export function routeOf(hash: string): Route {
  const found = (Object.keys(routes) as Route[]).find(
    route => routes[route] === hash
  );
  return found ?? 'home';
}

/** One stop in the browser's history: a page, as the visitor reached it. */
interface Entry {
  key: string;
  href: string;
  route: Route;
}

const STORE = 'tropico-places';

/** How far down each entry was left, by its key. */
let places: Record<string, number> = {};
try {
  places = JSON.parse(sessionStorage.getItem(STORE) ?? '{}');
} catch {
  // No storage, so the places last until the site is loaded again.
}

function keepForReload() {
  try {
    sessionStorage.setItem(STORE, JSON.stringify(places));
  } catch {
    // As above.
  }
}

/**
 * The entry the browser is on. One without a key is new, made by a link, so it
 * gets one here, and Back finds the key still on it.
 */
function entryNow(last?: Entry): Entry {
  const { href, hash } = window.location;
  let key: string | undefined = window.history.state?.entry;
  if (!key) {
    // A link to the page already on show replaces its entry.
    key = last?.href === href ? last.key : `${Date.now()}-${Math.random()}`;
    window.history.replaceState({ ...window.history.state, entry: key }, '');
  }
  // The browser would look for the place on the page it is leaving.
  window.history.scrollRestoration = 'manual';
  return last?.key === key ? last : { key, href, route: routeOf(hash) };
}

/**
 * The page the address names, following it as links and the browser's back
 * and forward buttons change the hash. A link opens a page at its top, as in
 * the original, and Back, Forward and a reload return to where it was left.
 */
export function useRoute(): Route {
  const [entry, setEntry] = useState(() => entryNow());
  useLayoutEffect(() => {
    window.scrollTo({ top: places[entry.key] ?? 0, behavior: 'instant' });
    const onScroll = () => {
      // The browser may already be on the next entry, with this page still up.
      if (window.history.state?.entry === entry.key)
        places[entry.key] = window.scrollY;
    };
    const onMove = () => setEntry(entryNow(entry));
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('popstate', onMove);
    // The page viewer changes the address itself, and says so with this alone.
    window.addEventListener('hashchange', onMove);
    window.addEventListener('pagehide', keepForReload);
    // A tab in the background can be dropped without a pagehide.
    document.addEventListener('visibilitychange', keepForReload);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('popstate', onMove);
      window.removeEventListener('hashchange', onMove);
      window.removeEventListener('pagehide', keepForReload);
      document.removeEventListener('visibilitychange', keepForReload);
    };
  }, [entry]);
  return entry.route;
}
