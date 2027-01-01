import { createBrowserRouter, Outlet, type RouteObject } from 'react-router';
import {
  PageTitle,
  accountRoutes,
  authRoot,
  authRoutes,
  errorRoutes,
  requireRole,
  requireSignedIn,
} from './blocks/auth-kit';
import { page } from './blocks/page-viewer';
import { ScrollMemory } from './blocks/scroll-memory';
import { AppLayout } from './AppLayout.tsx';
import { Dashboard, dashboardAction } from './Dashboard.tsx';
import { Home } from './Home.tsx';
import { Team, teamAction, teamLoader } from './Team.tsx';

// A new page opens at its top, and Back returns to where it was scrolled,
// as in the templates that use the kit.
function Root() {
  return (
    <>
      <PageTitle />
      <Outlet />
      <ScrollMemory />
    </>
  );
}

// The app is its routes. main.tsx hands this to the kit's startApp, which
// calls it once the mock API answers.
export function createAppRouter() {
  const routes: RouteObject[] = [
    authRoot(
      [
        { index: true, Component: Home, ...page('Home', 'Public') },
        ...authRoutes,
        {
          path: 'app',
          middleware: [requireSignedIn],
          Component: AppLayout,
          // Who may open the pages under it, for the page viewer's locks.
          handle: { access: 'signed-in' },
          children: [
            {
              index: true,
              Component: Dashboard,
              action: dashboardAction,
              ...page('Dashboard', 'App'),
            },
            {
              path: 'team',
              middleware: [requireRole('owner', 'admin')],
              Component: Team,
              loader: teamLoader,
              action: teamAction,
              ...page('Team', 'App', { role: ['owner', 'admin'] }),
            },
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
