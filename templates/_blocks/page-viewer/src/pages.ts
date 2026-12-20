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
  // For a route whose path takes a parameter, its address with the
  // parameter in it (`/app/customers/:id`), which `path` fills in.
  pattern?: string;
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
    // Each with the address it matched, under the router's basename.
    matches: readonly { route: RouteLike; pathname?: string }[];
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

// A route's path, or the address it answers at, as its segments.
const segmentsOf = (path: string) => path.split('/').filter(Boolean);

// An address's segments, without its query or hash.
const addressOf = (path: string) => segmentsOf(path.replace(/[?#].*$/, ''));

const isParameter = (segment: string) => segment.startsWith(':');

const parametersIn = (pattern: string) =>
  segmentsOf(pattern).filter(isParameter).length;

// The address a route answers at, under its parent's, with any parameter
// as written (`/app/customers/:id`), or null for one the viewer can't
// list: a splat inside a path, or an optional segment.
function joinPath(parent: string, route: RouteLike): string | null {
  if (route.index || route.path === undefined) return parent;
  if (route.path === '*') return MISSING_PAGE_PATH;
  const segments = segmentsOf(route.path);
  if (segments.some(segment => /\*|\?$/.test(segment))) return null;
  const base = route.path.startsWith('/') ? '' : parent.replace(/\/$/, '');
  const path = `${base}/${segments.join('/')}`;
  return path === '' ? '/' : path;
}

// Whether a route at `pattern` answers at `path`: as many segments, each
// the same or a parameter's.
function fits(pattern: string, path: string): boolean {
  const want = segmentsOf(pattern);
  const have = addressOf(path);
  return (
    want.length === have.length &&
    want.every((segment, i) => isParameter(segment) || segment === have[i])
  );
}

interface PlacedRoute {
  route: RouteLike;
  pattern: string;
  access?: PageAccess;
  title?: string;
}

// Every route the viewer can place, in the router's order, with its address
// and who may open it, its own say or its nearest parent's.
function placeRoutes(routes: readonly RouteLike[]): PlacedRoute[] {
  const placed: PlacedRoute[] = [];
  const walk = (
    list: readonly RouteLike[],
    parent: string,
    inherited: PageAccess | undefined
  ) => {
    for (const route of list) {
      const pattern = joinPath(parent, route);
      if (pattern === null) continue;
      const handle = handleOf(route);
      const access = isPageAccess(handle.access) ? handle.access : inherited;
      const title =
        typeof handle.title === 'string' && handle.title
          ? handle.title
          : undefined;
      placed.push({ route, pattern, access, title });
      if (route.children) walk(route.children, pattern, access);
    }
  };
  walk(routes, '/', undefined);
  return placed;
}

// Every route with a title in its handle, in the router's order. A route
// whose path takes a parameter (`customers/:id`) names no one page, so it
// is listed once for each of `examples`, the template's pages, that it
// opens (`/app/customers/cedar-analytics`), and not at all when none fits.
// Of the routes that fit an address, the router opens it with the one with
// the fewest parameters, so a fixed `customers/new` keeps its own page. A
// route whose address a deeper one shares (a layout and its index) gives
// way to the deeper one, whose title is the one the tab shows.
export function pagesFromRoutes(
  routes: readonly RouteLike[],
  examples: readonly { path: string }[] = []
): ViewerPage[] {
  const placed = placeRoutes(routes);
  // The pattern each example opens with, the first on a tie.
  const openedBy = new Map<string, string | undefined>();
  for (const { path } of examples) {
    let best: string | undefined;
    for (const { pattern } of placed) {
      if (
        fits(pattern, path) &&
        (best === undefined || parametersIn(pattern) < parametersIn(best))
      ) {
        best = pattern;
      }
    }
    openedBy.set(path, best);
  }
  const byPath = new Map<string, ViewerPage>();
  for (const { route, pattern, access, title } of placed) {
    if (!title) continue;
    const handle = handleOf(route);
    const page: ViewerPage = {
      title,
      path: pattern,
      group: isPageGroup(handle.group) ? handle.group : undefined,
      access,
      routeId: route.id,
      component: componentOf(route),
    };
    if (parametersIn(pattern) === 0) {
      byPath.set(pattern, page);
      continue;
    }
    for (const { path } of examples) {
      if (openedBy.get(path) === pattern) {
        byPath.set(path, { ...page, path, pattern });
      }
    }
  }
  return [...byPath.values()];
}

// The routes with a title whose path takes a parameter that none of
// `examples` opens, so the viewer lists none of their pages, each by its
// title and its address with the parameter in it.
export function unlistedRoutes(
  routes: readonly RouteLike[],
  examples: readonly { path: string }[]
): { title: string; pattern: string }[] {
  const listed = new Set(
    pagesFromRoutes(routes, examples).map(page => page.pattern)
  );
  const unlisted = new Map<string, string>();
  for (const { pattern, title } of placeRoutes(routes)) {
    if (title && parametersIn(pattern) > 0 && !listed.has(pattern)) {
      unlisted.set(pattern, title);
    }
  }
  return [...unlisted].map(([pattern, title]) => ({ title, pattern }));
}

// What the viewer says in the console about a route it can't list: the
// route, and the fix. The gallery's screenshots fail a template whose page
// says it (PAGE_VIEWER_UNLISTED in scripts/lib/template-shots.mjs).
export const UNLISTED_WARNING = 'Page viewer: no page of the template fits';

export function unlistedWarning(route: { title: string; pattern: string }) {
  return (
    `${UNLISTED_WARNING} the route ${route.pattern} ("${route.title}"), so ` +
    "the viewer can't list it. Add a page whose path fits it, such as " +
    `${route.pattern.replace(/:([^/]+)/g, '<$1>')}, to the template's ` +
    'pages: `pages` in template.json, or in ' +
    'src/blocks/page-viewer/template.ts in a project made from it.'
  );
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

// The pages made for addresses a list doesn't hold, by list and address, so
// the same address gives the same page each time it's found: the viewer
// tells pages apart by identity.
const madePages = new WeakMap<readonly ViewerPage[], Map<string, ViewerPage>>();

// The page open now: the deepest route the router matched that is a page.
// For a route whose path takes a parameter, that's the page listed at the
// open address, or, at one the template's pages don't name (a customer
// other than the example), the route's page at that address, which the
// list doesn't hold.
export function currentRouterPage(
  router: RouterLike,
  pages: readonly ViewerPage[]
): ViewerPage | undefined {
  const { matches, location } = router.state;
  for (let i = matches.length - 1; i >= 0; i--) {
    const listed = pages.filter(entry => entry.routeId === matches[i].route.id);
    if (listed.length === 0) continue;
    const at = matches[i].pathname ?? location.pathname;
    const here = addressOf(at).join('/');
    const page = listed.find(
      entry => !entry.pattern || addressOf(entry.path).join('/') === here
    );
    if (page) return page;
    const made = madePages.get(pages) ?? new Map<string, ViewerPage>();
    madePages.set(pages, made);
    const key = `${listed[0].routeId} ${here}`;
    if (!made.has(key)) made.set(key, { ...listed[0], path: `/${here}` });
    return made.get(key);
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
