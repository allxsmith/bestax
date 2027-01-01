import { createBrowserRouter, Outlet, type RouteObject } from 'react-router';
import { Theme } from '@allxsmith/bestax-bulma';
import { useColorMode } from './blocks/color-scheme';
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
import { Dashboard } from './pages/Dashboard.tsx';
import { Home, homeAction, homeLoader } from './pages/Home.tsx';
import { Team, teamLoader } from './pages/Team.tsx';

// Every page sits in the color mode the navbar's toggle and the footer's
// switch set, held by the color-scheme block.
function Root() {
  const { mode } = useColorMode();
  return (
    <Theme isRoot colorMode={mode}>
      <PageTitle />
      <Outlet />
      <ScrollMemory />
    </Theme>
  );
}

// The site is its routes: the landing page, every page of the auth kit,
// and a small signed-in app under /app for the kit's account pages to sit
// in. main.tsx hands this to the kit's startApp.
export function createAppRouter() {
  const routes: RouteObject[] = [
    authRoot(
      [
        {
          index: true,
          Component: Home,
          loader: homeLoader,
          action: homeAction,
          ...page('Home', 'Public'),
        },
        ...authRoutes,
        {
          path: 'app',
          middleware: [requireSignedIn],
          Component: AppLayout,
          // Who may open the pages under it, for the page viewer's locks.
          handle: { access: 'signed-in' },
          children: [
            { index: true, Component: Dashboard, ...page('Dashboard', 'App') },
            {
              path: 'team',
              middleware: [requireRole('owner', 'admin')],
              Component: Team,
              loader: teamLoader,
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
