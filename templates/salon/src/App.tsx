import {
  Outlet,
  createBrowserRouter,
  redirect,
  type RouteObject,
} from 'react-router';
import { Theme } from '@allxsmith/bestax-bulma';
import {
  PageTitle,
  accountRoutes,
  authRoot,
  authRoutes,
  errorRoutes,
  requireSignedIn,
  sessionContext,
} from './blocks/auth-kit';
import { useColorMode } from './blocks/color-scheme';
import { LiveProvider } from './blocks/live-data';
import { page } from './blocks/page-viewer';
import { ScrollMemory } from './blocks/scroll-memory';
import { DeskLayout } from './DeskLayout';
import { AccountFrame, SiteLayout } from './SiteLayout';
import { isStaff, requireStaff } from './data/staff';
import { BookConfirm } from './pages/BookConfirm';
import { BookService } from './pages/BookService';
import { BookTime } from './pages/BookTime';
import { Booked } from './pages/Booked';
import { GiftCards } from './pages/GiftCards';
import { Home } from './pages/Home';
import { MyVisits } from './pages/MyVisits';
import { Stylist } from './pages/Stylist';
import { Team } from './pages/Team';
import { Client } from './pages/desk/Client';
import { Clients } from './pages/desk/Clients';
import { Hours } from './pages/desk/Hours';
import { Today } from './pages/desk/Today';

// The blue as words on the page: darker on light, lighter on dark.
const INK = { light: '31%', dark: '51%' };

/**
 * Every page, the kit's sign-in pages included, in the salon's color and
 * the mode the light and dark switches set.
 */
function Root() {
  const { mode } = useColorMode();
  return (
    <Theme
      isRoot
      colorMode={mode}
      primaryH="202"
      primaryS="67%"
      primaryL="36%"
      linkH="202"
      linkS="67%"
      linkL="36%"
      bulmaVars={{
        '--bulma-primary-on-scheme-l': INK,
        '--bulma-link-on-scheme-l': INK,
      }}
    >
      <LiveProvider>
        <PageTitle />
        <Outlet />
        <ScrollMemory />
      </LiveProvider>
    </Theme>
  );
}

// The site is its routes: the salon's public pages, a client's own visits,
// and the front desk behind a sign-in. main.tsx hands this to the kit's
// startApp.
export function createAppRouter() {
  const routes: RouteObject[] = [
    authRoot(
      [
        {
          Component: SiteLayout,
          children: [
            { index: true, Component: Home, ...page('Home', 'Public') },
            {
              path: 'book',
              Component: BookService,
              ...page('Book: the service', 'Public'),
            },
            {
              path: 'book/time',
              Component: BookTime,
              ...page('Book: person and time', 'Public'),
            },
            {
              path: 'book/confirm',
              Component: BookConfirm,
              ...page('Book: confirm', 'Public'),
            },
            {
              path: 'book/booked',
              Component: Booked,
              ...page('Booked', 'Public'),
            },
            { path: 'team', Component: Team, ...page('Team', 'Public') },
            {
              path: 'team/:personId',
              Component: Stylist,
              ...page('One of the team', 'Public'),
            },
            {
              path: 'gift-cards',
              Component: GiftCards,
              ...page('Gift cards', 'Public'),
            },
            {
              path: 'my-visits',
              middleware: [requireSignedIn],
              // A loader, so the middleware also runs on a client navigation.
              loader: () => null,
              Component: MyVisits,
              ...page('My visits', 'App', 'signed-in'),
            },
            // Everyone's own account, a client's and the staff's alike.
            {
              middleware: [requireSignedIn],
              handle: { access: 'signed-in' },
              Component: AccountFrame,
              children: accountRoutes,
            },
          ],
        },
        // Where signing in lands: the desk for staff, their visits for a client.
        {
          path: 'welcome',
          middleware: [requireSignedIn],
          loader: ({ context }) =>
            redirect(
              isStaff(context.get(sessionContext)) ? '/desk' : '/my-visits'
            ),
        },
        {
          path: 'desk',
          middleware: [requireSignedIn, requireStaff],
          loader: () => null,
          Component: DeskLayout,
          // Who may open the pages under it, for the page viewer's locks.
          handle: { access: 'signed-in' },
          children: [
            {
              index: true,
              Component: Today,
              ...page('Front desk: today', 'App'),
            },
            {
              path: 'clients',
              Component: Clients,
              ...page('Front desk: clients', 'App'),
            },
            {
              path: 'clients/:clientId',
              Component: Client,
              ...page('Front desk: a client', 'App'),
            },
            {
              path: 'hours',
              Component: Hours,
              ...page('Front desk: hours', 'App'),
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
