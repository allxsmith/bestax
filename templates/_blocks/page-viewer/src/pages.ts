// The pages the viewer lists, read from where a template already says what
// its pages are, so the list never goes stale: the router's routes, for a
// template on React Router, or the pages of its manifest, for one without a
// router (a port, routed on the address's hash).
//
// The viewer takes the router as it is and imports nothing from
// react-router, so a template without it still builds. RouteLike and
// RouterLike are the little of React Router's own types it reads, and a
// router from createBrowserRouter is one.
import {
  isPageAccess,
  isPageGroup,
  PAGE_GROUPS,
  type PageAccess,
  type PageGroup,
  type RouteHandle,
} from './handle.ts';

export interface ViewerPage {
  title: string;
  // Where the viewer goes to open it: a path for the router, or the
  // manifest's path for a port (`/#/fruits`).
  path: string;
  group?: PageGroup;
  access?: PageAccess;
  // The route's id, which tells the viewer which page is open.
  routeId?: string;
  // The component the route renders, which tells it the page's file.
  component?: unknown;
}

export interface RouteLike {
  id?: string;
  path?: string;
  index?: boolean;
  handle?: unknown;
  // A route's component, as written. The router keeps it as `element`, a
  // React element whose `type` it is, once it has made its routes.
  Component?: unknown;
  element?: unknown;
  children?: RouteLike[];
}

// The component a route renders, as written or as the router keeps it.
const componentOf = (route: RouteLike) =>
  route.Component ??
  (typeof route.element === 'object' && route.element !== null
    ? (route.element as { type?: unknown }).type
    : undefined);

export interface RouterLike {
  routes: readonly RouteLike[];
  state: {
    location: { pathname: string; search: string; hash: string; key?: string };
    matches: readonly { route: RouteLike }[];
    navigation?: { state: string };
  };
  navigate(to: string): unknown;
  revalidate(): unknown;
  subscribe(listener: () => void): () => void;
}

const handleOf = (route: RouteLike): RouteHandle =>
  typeof route.handle === 'object' && route.handle !== null
    ? (route.handle as RouteHandle)
    : {};

// The catch-all route's page: an address no other route takes, so opening
// it shows the 404.
export const MISSING_PAGE_PATH = '/no-such-page';

// The address a route answers at, under its parent's, or null when it
// can't be opened without a value of the visitor's own (`:id`, a splat
// inside a path).
function joinPath(parent: string, route: RouteLike): string | null {
  if (route.index || route.path === undefined) return parent;
  if (route.path === '*') return MISSING_PAGE_PATH;
  const segments = route.path.split('/').filter(Boolean);
  if (segments.some(segment => /^:|\*|\?$/.test(segment))) return null;
  const base = route.path.startsWith('/') ? '' : parent.replace(/\/$/, '');
  const path = `${base}/${segments.join('/')}`;
  return path === '' ? '/' : path;
}

// Every route with a title in its handle, in the router's order. A route
// whose address a deeper one shares (a layout and its index) gives way to
// the deeper one, whose title is the one the tab shows.
export function pagesFromRoutes(routes: readonly RouteLike[]): ViewerPage[] {
  const byPath = new Map<string, ViewerPage>();
  const walk = (
    list: readonly RouteLike[],
    parent: string,
    inherited: PageAccess | undefined
  ) => {
    for (const route of list) {
      const path = joinPath(parent, route);
      if (path === null) continue;
      const handle = handleOf(route);
      const access = isPageAccess(handle.access) ? handle.access : inherited;
      if (typeof handle.title === 'string' && handle.title) {
        byPath.set(path, {
          title: handle.title,
          path,
          group: isPageGroup(handle.group) ? handle.group : undefined,
          access,
          routeId: route.id,
          component: componentOf(route),
        });
      }
      if (route.children) walk(route.children, path, access);
    }
  };
  walk(routes, '/', undefined);
  return [...byPath.values()];
}

// The pages of a template's manifest, for a template without a router.
export function pagesFromManifest(
  pages: readonly { path: string; title: string }[]
): ViewerPage[] {
  return pages.map(({ path, title }) => ({ path, title }));
}

// The file each page's component comes from: the module, among `modules`
// (a Vite glob of the project's source, by path), that exports that very
// function. Comparing the functions themselves holds in a production build,
// where their names are shortened. A page whose component no module
// exports, or a template without a router, gets `fallback`.
export function pageSources(
  pages: readonly ViewerPage[],
  modules: Record<string, Record<string, unknown>>,
  fallback: string
): Map<ViewerPage, string> {
  const files = new Map<unknown, string>();
  for (const [path, exports] of Object.entries(modules)) {
    for (const value of Object.values(exports)) {
      if (typeof value === 'function' && !files.has(value)) {
        files.set(value, path.replace(/^\//, ''));
      }
    }
  }
  return new Map(
    pages.map(page => [page, files.get(page.component) ?? fallback])
  );
}

// The page open now: the deepest route the router matched that is a page.
export function currentRouterPage(
  router: RouterLike,
  pages: readonly ViewerPage[]
): ViewerPage | undefined {
  const ids = router.state.matches.map(match => match.route.id);
  for (let i = ids.length - 1; i >= 0; i--) {
    const page = pages.find(entry => entry.routeId === ids[i]);
    if (page) return page;
  }
  return undefined;
}

// The page open now in a hash-routed template: the one whose hash is the
// address's, or the home page for a hash no page has, which such a router
// shows in its place.
export function currentHashPage(
  pages: readonly ViewerPage[],
  hash: string
): ViewerPage | undefined {
  const own = (page: ViewerPage) => {
    const at = page.path.indexOf('#');
    return at < 0 ? '' : page.path.slice(at);
  };
  return (
    pages.find(page => own(page) === hash && hash !== '') ??
    pages.find(page => own(page) === '')
  );
}

// The pages under each group, in the groups' order, for the menu. A
// template whose pages name no group gets one list, under null.
export function groupPages(
  pages: readonly ViewerPage[]
): [PageGroup | null, ViewerPage[]][] {
  if (!pages.some(page => page.group)) return [[null, [...pages]]];
  return PAGE_GROUPS.map(
    group =>
      [group, pages.filter(page => (page.group ?? 'Public') === group)] as [
        PageGroup,
        ViewerPage[],
      ]
  ).filter(([, list]) => list.length > 0);
}
