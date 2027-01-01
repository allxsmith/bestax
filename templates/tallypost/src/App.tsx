import {
  createBrowserRouter,
  Outlet,
  redirect,
  type RouteObject,
} from 'react-router';
import { Theme } from '@allxsmith/bestax-bulma';
import { useColorMode } from './blocks/color-scheme';
import {
  PageTitle,
  accountRoutes,
  authRoot,
  authRoutes,
  errorRoutes,
  requireSignedIn,
} from './blocks/auth-kit';
import { page } from './blocks/page-viewer';
import { ScrollMemory } from './blocks/scroll-memory';
import { mailApi } from './api.ts';
import { AppLayout } from './AppLayout.tsx';
import { MAIL_ROUTE, mailReloads } from './composites/useMail.ts';
import { Drafts } from './pages/Drafts.tsx';
import { LabelSettings } from './pages/Labels.tsx';
import { Inbox, Mailbox, Mine, Unassigned } from './pages/Mailbox.tsx';
import { ReplySettings } from './pages/Replies.tsx';
import { RuleSettings } from './pages/Rules.tsx';
import { Search } from './pages/Search.tsx';
import { TeamSettings } from './pages/Settings.tsx';

// Every page sits in the color mode the account's menu sets, held by the
// color-scheme block.
function Root() {
  const { mode } = useColorMode();
  return (
    <Theme isRoot colorMode={mode}>
      <PageTitle />
      <ScrollMemory />
      <Outlet />
    </Theme>
  );
}

/**
 * What a list's route holds: the list alone, and the same page with one of
 * its own picked. The list draws both, so it stays, with its place, as
 * conversations come and go beside it.
 */
const aloneOrOne = (
  title: string,
  /** The viewer's name for one, given where it lists one. The tab says more. */
  one?: string
): RouteObject[] => [
  { index: true, element: null, ...page(title, 'App') },
  { path: ':id', element: null, ...(one ? page(one, 'App') : {}) },
];

// The app is its routes: the auth kit's sign-in pages, and the signed-in app
// under /app, whose layout loads the mail once for every page in it. main.tsx
// hands this to the kit's startApp.
export function createAppRouter() {
  const routes: RouteObject[] = [
    authRoot(
      [
        { index: true, loader: () => redirect('/app/inbox') },
        ...authRoutes,
        {
          id: MAIL_ROUTE,
          path: 'app',
          middleware: [requireSignedIn],
          Component: AppLayout,
          loader: mailApi.all,
          shouldRevalidate: mailReloads,
          // Who may open the pages under it, for the page viewer's locks.
          handle: { access: 'signed-in' },
          children: [
            { index: true, loader: () => redirect('/app/inbox') },
            {
              path: 'inbox',
              Component: Inbox,
              children: aloneOrOne('Inbox', 'Conversation'),
            },
            { path: 'mine', Component: Mine, children: aloneOrOne('Mine') },
            {
              path: 'unassigned',
              Component: Unassigned,
              children: aloneOrOne('Unassigned'),
            },
            {
              path: 'labels/:label',
              Component: Mailbox,
              children: aloneOrOne('Label'),
            },
            {
              path: 'drafts',
              Component: Drafts,
              children: aloneOrOne('Drafts', 'Draft'),
            },
            {
              path: 'search',
              Component: Search,
              children: aloneOrOne('Search'),
            },
            {
              path: 'settings',
              children: [
                { index: true, loader: () => redirect('/app/settings/labels') },
                {
                  path: 'labels',
                  Component: LabelSettings,
                  ...page('Labels', 'App'),
                },
                {
                  path: 'rules',
                  Component: RuleSettings,
                  ...page('Rules', 'App'),
                },
                {
                  path: 'replies',
                  Component: ReplySettings,
                  ...page('Saved replies', 'App'),
                },
                {
                  path: 'team',
                  Component: TeamSettings,
                  ...page('Team', 'App'),
                },
              ],
            },
            // The signed-in account's security center and two-factor setup,
            // at /app/account/..., open to every role.
            ...accountRoutes,
          ],
        },
        ...errorRoutes,
      ],
      { Component: Root }
    ),
  ];
  return createBrowserRouter(routes, {
    basename: import.meta.env.BASE_URL,
  });
}
