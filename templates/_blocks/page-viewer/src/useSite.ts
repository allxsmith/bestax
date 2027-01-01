import { useCallback, useMemo, useSyncExternalStore } from 'react';
import {
  currentHashPage,
  currentRouterPage,
  pagesFromManifest,
  pagesFromRoutes,
  type RouterLike,
  type ViewerPage,
} from './pages.ts';
import { browserPath } from './folder.ts';
import { template } from './template.ts';

const onHashChange = (listener: () => void) => {
  window.addEventListener('hashchange', listener);
  window.addEventListener('popstate', listener);
  return () => {
    window.removeEventListener('hashchange', listener);
    window.removeEventListener('popstate', listener);
  };
};

// The pages to list, the one open now, and ways to open another: from the
// router when the template has one, with its manifest's pages as the
// addresses of the routes whose paths take a parameter, or else from its
// manifest's pages and the address's hash. `settled` changes each time a
// navigation finishes, so what follows the page (who is signed in, the
// inbox) can read it again.
export function useSite(
  router: RouterLike | undefined,
  given: readonly { path: string; title: string }[] | undefined
) {
  const pages = useMemo(
    () =>
      router
        ? pagesFromRoutes(router.routes, given ?? template.pages)
        : pagesFromManifest(given ?? template.pages),
    [router, given]
  );
  const subscribe = useCallback(
    (listener: () => void) =>
      router ? router.subscribe(listener) : onHashChange(listener),
    [router]
  );
  const snapshot = useSyncExternalStore(subscribe, () =>
    router ? router.state : window.location.hash
  );

  const current = router
    ? currentRouterPage(router, pages)
    : currentHashPage(pages, window.location.hash);
  const settled =
    typeof snapshot === 'string'
      ? snapshot
      : (snapshot.navigation?.state ?? 'idle') === 'idle'
        ? (snapshot.location.key ?? snapshot.location.pathname)
        : undefined;

  const go = useCallback(
    (page: ViewerPage) => {
      if (router) {
        void router.navigate(page.path);
        return;
      }
      const at = page.path.indexOf('#');
      if (at >= 0) {
        window.location.hash = page.path.slice(at + 1);
      } else if (window.location.hash) {
        // A hash-routed template's home page is its address with no hash,
        // which setting the hash to nothing can't give.
        history.pushState(
          null,
          '',
          window.location.pathname + window.location.search
        );
        window.dispatchEvent(new HashChangeEvent('hashchange'));
      }
    },
    [router]
  );

  // Has the router load the page that is open again, guards and all, with
  // the session as it is now: after signing in or out, or a reset. A guard
  // that no longer lets the visitor stay sends them on, as a sign-in does.
  const reopen = useCallback(() => {
    if (router) void router.revalidate();
  }, [router]);

  // Opens a path the API sent, such as an emailed link's.
  const open = useCallback(
    (path: string) => {
      if (router) void router.navigate(path);
      else window.location.assign(browserPath(path));
    },
    [router]
  );

  return { pages, current, settled, go, reopen, open };
}
