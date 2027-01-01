import {
  createBrowserRouter,
  Outlet,
  redirect,
  type RouteObject,
} from 'react-router';
import { Theme } from '@allxsmith/bestax-bulma';
import { useColorMode } from './blocks/color-scheme';
import { LiveProvider } from './blocks/live-data';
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
import { AppLayout, layoutLoader } from './AppLayout.tsx';
import {
  CustomerPage,
  customerAction,
  customerLoader,
} from './pages/CustomerPage.tsx';
import { Customers, customersLoader } from './pages/Customers.tsx';
import { Overview, overviewLoader } from './pages/Overview.tsx';
import { Settings, settingsAction, settingsLoader } from './pages/Settings.tsx';
import { Team, teamAction, teamLoader } from './pages/Team.tsx';

// Every page sits in the color mode the header's switch sets, held by the
// color-scheme block, and under the clock the live numbers tick to.
function Root() {
  const { mode } = useColorMode();
  return (
    <Theme isRoot colorMode={mode}>
      <LiveProvider>
        <PageTitle />
        <ScrollMemory />
        <Outlet />
      </LiveProvider>
    </Theme>
  );
}

// The admin is its routes: the auth kit's sign-in pages, and the signed-in
// app under /app, which holds each account's own pages from the kit too.
// main.tsx hands this to the kit's startApp.
export function createAppRouter() {
  const routes: RouteObject[] = [
    authRoot(
      [
        // The home page is the admin itself, which sends a visitor who isn't
        // signed in to sign in first.
        { index: true, loader: () => redirect('/app') },
        ...authRoutes,
        {
          path: 'app',
          middleware: [requireSignedIn],
          Component: AppLayout,
          loader: layoutLoader,
          // Who may open the pages under it, for the page viewer's locks.
          handle: { access: 'signed-in' },
          children: [
            {
              index: true,
              Component: Overview,
              loader: overviewLoader,
              ...page('Dashboard', 'App'),
            },
            {
              path: 'customers',
              Component: Customers,
              loader: customersLoader,
              ...page('Customers', 'App'),
            },
            {
              path: 'customers/:id',
              Component: CustomerPage,
              loader: customerLoader,
              action: customerAction,
              ...page('Customer', 'App'),
            },
            {
              path: 'settings',
              middleware: [requireRole('owner', 'admin')],
              handle: { access: { role: ['owner', 'admin'] } },
              children: [
                {
                  index: true,
                  Component: Settings,
                  loader: settingsLoader,
                  action: settingsAction,
                  ...page('Settings', 'App'),
                },
                {
                  path: 'team',
                  Component: Team,
                  loader: teamLoader,
                  action: teamAction,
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
