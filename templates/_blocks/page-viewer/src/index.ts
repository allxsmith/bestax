// The page viewer: a button on the right edge that opens a panel listing every
// page of the template, its demo accounts and the messages it would have
// sent. The project's CLAUDE.md, under "Page viewer", says how a template
// starts it and turns it off.
//
// Its route helpers are here too, since every project holds this block:
// page() gives a route the handle the viewer lists it by.

export {
  isPageAccess,
  isPageGroup,
  isPageHandle,
  page,
  PAGE_GROUPS,
  type PageAccess,
  type PageGroup,
  type PageHandle,
  type RouteHandle,
} from './handle.ts';
export {
  demoApi,
  type DemoAccount,
  type DemoMessage,
  type DemoUser,
} from './demo.ts';
export type { RouteLike, RouterLike } from './pages.ts';
export type { TemplateInfo } from './info.ts';

import type { RouterLike } from './pages.ts';

export interface ShowPageViewerOptions {
  // The app's router, from createBrowserRouter: the viewer lists its pages
  // and opens them with it. Without one it lists the template's pages and
  // opens them by address.
  router?: RouterLike;
  // Pages to list in place of the template's, for a project with no router
  // and no template behind it, such as this block's own preview.
  pages?: readonly { path: string; title: string }[];
  defaultOpen?: boolean;
}

// What a visitor's browser keeps to leave the viewer out, as the gallery's
// screenshots do: `localStorage[HIDE_KEY] = 'hidden'`.
export const HIDE_KEY = 'bestax-page-viewer';

function hidden() {
  try {
    return localStorage.getItem(HIDE_KEY) === 'hidden';
  } catch {
    return false;
  }
}

// Says in the console which routes with a title the viewer can't list,
// since their paths take a parameter that none of the template's pages
// fits, and how to fix that. A check that can't run leaves the viewer be.
async function warnUnlisted(
  router: RouterLike,
  given: ShowPageViewerOptions['pages']
) {
  const [{ unlistedRoutes, unlistedWarning }, { template }] = await Promise.all(
    [import('./pages.ts'), import('./template.ts')]
  );
  for (const route of unlistedRoutes(router.routes, given ?? template.pages)) {
    console.warn(unlistedWarning(route));
  }
}

// Starts the viewer. Its code loads as a chunk of its own, after the app,
// so it never weighs on the template's first paint. The routes are checked
// even where it's hidden, so the gallery's screenshots, which hide it, fail
// a template whose routes it can't list.
export async function showPageViewer(options: ShowPageViewerOptions = {}) {
  if (options.router) {
    void warnUnlisted(options.router, options.pages).catch(() => {});
  }
  if (hidden()) return;
  const { mountPageViewer } = await import('./mount.tsx');
  mountPageViewer(options);
}
