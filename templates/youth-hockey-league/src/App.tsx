import { createBrowserRouter, redirect, type RouteObject } from 'react-router';
import {
  accountRoutes,
  authRoot,
  authRoutes,
  errorRoutes,
  requireSignedIn,
} from './blocks/auth-kit';
import { page } from './blocks/page-viewer';
import { Root, SiteLayout } from './Layout.tsx';
import { Account } from './pages/Account.tsx';
import { Article } from './pages/Article.tsx';
import { Family } from './pages/Family.tsx';
import { GameSheet } from './pages/GameSheet.tsx';
import { Home } from './pages/Home.tsx';
import { News } from './pages/News.tsx';
import { Register, RegisterCheck } from './pages/Register.tsx';
import { Registered } from './pages/Registered.tsx';
import { Results } from './pages/Results.tsx';
import { Rinks } from './pages/Rinks.tsx';
import { Schedule } from './pages/Schedule.tsx';
import { Standings } from './pages/Standings.tsx';
import { Team } from './pages/Team.tsx';
import { Teams } from './pages/Teams.tsx';
import { Tournament } from './pages/Tournament.tsx';
import { Tournaments } from './pages/Tournaments.tsx';
import { getGroup } from './store.ts';

/** A season page without its age group goes to the one the visitor last picked. */
const toGroup = (section: string) => ({
  path: section,
  loader: () => redirect(`/${section}/${getGroup()}`),
});

// The site is its routes: the league's public pages, the two a family signs
// in for, and the auth kit's own. Each page's handle, from page(), names it
// for the browser tab and the page viewer. main.tsx hands this to the kit's
// startApp.
export function createAppRouter() {
  const routes: RouteObject[] = [
    authRoot(
      [
        {
          Component: SiteLayout,
          children: [
            { index: true, Component: Home, ...page('Home', 'Public') },
            toGroup('teams'),
            {
              path: 'teams/:group',
              Component: Teams,
              ...page('Teams', 'Public'),
            },
            {
              path: 'teams/:group/:town',
              Component: Team,
              ...page('A team', 'Public'),
            },
            toGroup('schedule'),
            {
              path: 'schedule/:group',
              Component: Schedule,
              ...page('Schedule', 'Public'),
            },
            toGroup('results'),
            {
              path: 'results/:group',
              Component: Results,
              ...page('Results', 'Public'),
            },
            {
              path: 'results/:group/:game',
              Component: GameSheet,
              ...page('A game sheet', 'Public'),
            },
            toGroup('standings'),
            {
              path: 'standings/:group',
              Component: Standings,
              ...page('Standings', 'Public'),
            },
            { path: 'rinks', Component: Rinks, ...page('Rinks', 'Public') },
            {
              path: 'tournaments',
              Component: Tournaments,
              ...page('Tournaments', 'Public'),
            },
            {
              path: 'tournaments/:id',
              Component: Tournament,
              ...page('A tournament', 'Public'),
            },
            { path: 'news', Component: News, ...page('News', 'Public') },
            {
              path: 'news/:slug',
              Component: Article,
              ...page('A news article', 'Public'),
            },
            {
              // A family's own pages, and the kit's security pages for the
              // account, behind its sign-in.
              middleware: [requireSignedIn],
              handle: { access: 'signed-in' },
              children: [
                {
                  path: 'register',
                  Component: Register,
                  ...page('Register a player', 'App'),
                },
                {
                  path: 'register/check',
                  Component: RegisterCheck,
                  ...page('Registration with things to fix', 'App'),
                },
                {
                  path: 'register/done',
                  Component: Registered,
                  ...page('Registered', 'App'),
                },
                {
                  path: 'family',
                  Component: Family,
                  ...page('Your family', 'App'),
                },
                { Component: Account, children: accountRoutes },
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
