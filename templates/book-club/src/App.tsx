import { createBrowserRouter, type RouteObject } from 'react-router';
import {
  accountRoutes,
  authRoot,
  authRoutes,
  errorRoutes,
  requireSignedIn,
  requireSignedOut,
} from './blocks/auth-kit';
import { page } from './blocks/page-viewer';
import { AccountFrame, Root, SiteLayout } from './Layout.tsx';
import { BookPage, bookLoader } from './pages/BookPage.tsx';
import { Books } from './pages/Books.tsx';
import { Home } from './pages/Home.tsx';
import { Join, JoinSent, joinAction, joinSentLoader } from './pages/Join.tsx';
import { Members } from './pages/Members.tsx';
import { Schedule } from './pages/Schedule.tsx';
import { Vote } from './pages/Vote.tsx';

// The site is its routes: the club's public pages, the two only a member
// opens, and every page of the auth kit. main.tsx hands this to the kit's
// startApp. Each page's handle, from page(), names it for the browser tab
// and the page viewer.
export function createAppRouter() {
  const routes: RouteObject[] = [
    authRoot(
      [
        {
          Component: SiteLayout,
          children: [
            { index: true, Component: Home, ...page('This month', 'Public') },
            {
              path: 'schedule',
              Component: Schedule,
              ...page('Schedule', 'Public'),
            },
            {
              path: 'books',
              Component: Books,
              ...page('Past picks', 'Public'),
            },
            {
              path: 'books/:slug',
              Component: BookPage,
              loader: bookLoader,
              ...page('A book', 'Public'),
            },
            {
              // Someone signed in is a member already.
              middleware: [requireSignedOut],
              children: [
                {
                  path: 'join',
                  Component: Join,
                  action: joinAction,
                  ...page('Join the club', 'Public'),
                },
                {
                  path: 'join/sent',
                  Component: JoinSent,
                  loader: joinSentLoader,
                  ...page('Welcome', 'Public'),
                },
              ],
            },
            {
              middleware: [requireSignedIn],
              // Who may open the pages under it, for the page viewer's locks.
              handle: { access: 'signed-in' },
              children: [
                { path: 'vote', Component: Vote, ...page('Vote', 'App') },
                {
                  path: 'members',
                  Component: Members,
                  ...page('Members', 'App'),
                },
                { Component: AccountFrame, children: accountRoutes },
              ],
            },
          ],
        },
        ...authRoutes,
        ...errorRoutes,
      ],
      { Component: Root }
    ),
  ];
  return createBrowserRouter(routes, {
    basename: import.meta.env.BASE_URL,
  });
}
