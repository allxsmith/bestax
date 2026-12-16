// What a route says about the page it shows, in its React Router `handle`:
// its title, the group the page viewer lists it under, and who may open it.
// The viewer builds its list of pages from these, so the list never goes
// stale. Write a page's route with page(), and a route that only guards the
// pages under it with its own `handle: { access }`.

export type PageGroup = 'Public' | 'App' | 'Account' | 'Errors';

// The viewer's groups, in the order it lists them.
export const PAGE_GROUPS: readonly PageGroup[] = [
  'Public',
  'App',
  'Account',
  'Errors',
];

// Who may open a page: anyone signed in, or only some roles. A route
// without one takes its nearest parent's; with none anywhere, anyone may.
export type PageAccess = 'signed-in' | { role: readonly string[] };

export interface RouteHandle {
  title?: string;
  group?: PageGroup;
  access?: PageAccess;
}

// A page's route: one with a title and a group.
export interface PageHandle extends RouteHandle {
  title: string;
  group: PageGroup;
}

// The handle of a page's route, spread into the route:
// `{ path: 'team', Component: Team, ...page('Team', 'App') }`.
export function page(title: string, group: PageGroup, access?: PageAccess) {
  const handle: PageHandle = access
    ? { title, group, access }
    : { title, group };
  return { handle };
}

export function isPageHandle(handle: unknown): handle is PageHandle {
  return (
    typeof handle === 'object' &&
    handle !== null &&
    typeof (handle as PageHandle).title === 'string'
  );
}

export const isPageGroup = (value: unknown): value is PageGroup =>
  PAGE_GROUPS.includes(value as PageGroup);

export function isPageAccess(value: unknown): value is PageAccess {
  if (value === 'signed-in') return true;
  const role = (value as { role?: unknown } | null)?.role;
  return Array.isArray(role) && role.every(name => typeof name === 'string');
}
