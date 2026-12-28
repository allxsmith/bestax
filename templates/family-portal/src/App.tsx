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
import { portalApi } from './api.ts';
import { AppLayout } from './AppLayout.tsx';
import { PORTAL_ROUTE } from './composites/usePortal.ts';
import { Assignment } from './pages/Assignment.tsx';
import { Calendar } from './pages/Calendar.tsx';
import { Forms } from './pages/Forms.tsx';
import { Homework } from './pages/Homework.tsx';
import { Messages } from './pages/Messages.tsx';
import { Progress } from './pages/Progress.tsx';
import { Today } from './pages/Today.tsx';
import { TripSlip } from './pages/TripSlip.tsx';
import { Week } from './pages/Week.tsx';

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

// The portal is its routes: the auth kit's sign-in pages, and the family's
// own pages under /app, whose layout loads everything once for all of them.
// main.tsx hands this to the kit's startApp.
export function createAppRouter() {
  const routes: RouteObject[] = [
    authRoot(
      [
        { index: true, loader: () => redirect('/app') },
        ...authRoutes,
        {
          id: PORTAL_ROUTE,
          path: 'app',
          middleware: [requireSignedIn],
          Component: AppLayout,
          loader: portalApi.all,
          // Who may open the pages under it, for the page viewer's locks.
          handle: { access: 'signed-in' },
          children: [
            { index: true, Component: Today, ...page('Today', 'App') },
            {
              path: 'timetable',
              Component: Week,
              ...page('Timetable', 'App'),
            },
            {
              path: 'homework',
              Component: Homework,
              ...page('Homework', 'App'),
            },
            {
              path: 'homework/:id',
              Component: Assignment,
              ...page('Assignment', 'App'),
            },
            {
              path: 'progress',
              Component: Progress,
              ...page('Progress', 'App'),
            },
            {
              path: 'messages/:id?',
              Component: Messages,
              ...page('Messages', 'App'),
            },
            {
              path: 'calendar',
              Component: Calendar,
              ...page('Calendar', 'App'),
            },
            { path: 'forms', Component: Forms, ...page('Forms', 'App') },
            {
              path: 'forms/science-center',
              Component: TripSlip,
              ...page('Permission slip', 'App'),
            },
            // The signed-in account's security center and two-factor setup,
            // at /app/account/....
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
