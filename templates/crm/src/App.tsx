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
import { crmApi } from './api.ts';
import { AppLayout } from './AppLayout.tsx';
import { CRM_ROUTE, bookReloads } from './composites/useCrm.ts';
import { Companies } from './pages/Companies.tsx';
import { ContactPage } from './pages/ContactPage.tsx';
import { Contacts } from './pages/Contacts.tsx';
import { DealPage } from './pages/DealPage.tsx';
import { Home } from './pages/Home.tsx';
import { Pipeline } from './pages/Pipeline.tsx';
import { Tasks } from './pages/Tasks.tsx';

// Every page sits in the color mode the header's switch sets, held by the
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

// The CRM is its routes: the auth kit's sign-in pages, and the signed-in app
// under /app, whose layout loads the book of business once for every page in
// it. main.tsx hands this to the kit's startApp.
export function createAppRouter() {
  const routes: RouteObject[] = [
    authRoot(
      [
        { index: true, loader: () => redirect('/app') },
        ...authRoutes,
        {
          id: CRM_ROUTE,
          path: 'app',
          middleware: [requireSignedIn],
          Component: AppLayout,
          loader: crmApi.all,
          shouldRevalidate: bookReloads,
          // Who may open the pages under it, for the page viewer's locks.
          handle: { access: 'signed-in' },
          children: [
            { index: true, Component: Home, ...page('Home', 'App') },
            {
              path: 'pipeline',
              Component: Pipeline,
              ...page('Pipeline', 'App'),
            },
            {
              path: 'pipeline/:id',
              Component: DealPage,
              ...page('Deal', 'App'),
            },
            {
              path: 'contacts',
              Component: Contacts,
              ...page('Contacts', 'App'),
            },
            {
              path: 'contacts/:id',
              Component: ContactPage,
              ...page('Contact', 'App'),
            },
            {
              path: 'companies',
              Component: Companies,
              ...page('Companies', 'App'),
            },
            { path: 'tasks', Component: Tasks, ...page('Tasks', 'App') },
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
