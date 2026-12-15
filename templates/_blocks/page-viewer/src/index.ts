// The page viewer: a button in the corner that opens a panel listing every
// page of the template, its demo accounts and the messages it would have
// sent. AGENTS.project.md beside the project's guide says how a template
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
