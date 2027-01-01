import { createBrowserRouter, Outlet, type RouteObject } from 'react-router';
import { Theme } from '@allxsmith/bestax-bulma';
import {
  PageTitle,
  accountRoutes,
  authRoot,
  authRoutes,
  errorRoutes,
  requireSignedIn,
} from './blocks/auth-kit';
import { useColorMode } from './blocks/color-scheme';
import { page } from './blocks/page-viewer';
import { ScrollMemory } from './blocks/scroll-memory';
import { Layout } from './Layout';
import { AdminLayout } from './pages/AdminLayout';
import { AdminScores } from './pages/AdminScores';
import { Home } from './pages/Home';
import { Leaders } from './pages/Leaders';
import { Match } from './pages/Match';
import { Player } from './pages/Player';
import { Players } from './pages/Players';
import { Playoffs } from './pages/Playoffs';
import { Rules } from './pages/Rules';
import { Schedule } from './pages/Schedule';
import { SignUp, SignUpCheck } from './pages/SignUp';
import { SignUpDone } from './pages/SignUpDone';
import { Standings } from './pages/Standings';
import { Team } from './pages/Team';
import { Teams } from './pages/Teams';

/**
 * Every page, the kit's sign-in pages included, in the league's colors and
 * the color mode the footer's switch sets. Theme sets a lake-blue primary
 * from Bulma's own variables, so every component follows it. Link and danger
 * stay Bulma's blue and red, which are the two colors of bags.
 */
function Root() {
  const { mode } = useColorMode();
  return (
    <Theme isRoot colorMode={mode} primaryH="202" primaryS="67%" primaryL="36%">
      <PageTitle />
      <Outlet />
      <ScrollMemory />
    </Theme>
  );
}

// The site is its routes: the league's public pages, the auth kit's sign-in
// pages, and the admin's score entry behind them. main.tsx hands this to
// the kit's startApp.
export function createAppRouter() {
  const routes: RouteObject[] = [
    authRoot(
      [
        {
          Component: Layout,
          children: [
            { index: true, Component: Home, ...page('Home', 'Public') },
            {
              path: 'standings',
              Component: Standings,
              ...page('Standings', 'Public'),
            },
            {
              path: 'schedule',
              Component: Schedule,
              ...page('Schedule', 'Public'),
            },
            {
              path: 'schedule/:matchId',
              Component: Match,
              ...page('A match, frame by frame', 'Public'),
            },
            { path: 'teams', Component: Teams, ...page('Teams', 'Public') },
            {
              path: 'teams/:teamId',
              Component: Team,
              ...page('A team', 'Public'),
            },
            {
              path: 'players',
              Component: Players,
              ...page('Players', 'Public'),
            },
            {
              path: 'players/:playerId',
              Component: Player,
              ...page('A player', 'Public'),
            },
            {
              path: 'playoffs',
              Component: Playoffs,
              ...page('Playoffs', 'Public'),
            },
            {
              path: 'leaders',
              Component: Leaders,
              ...page('Leaders', 'Public'),
            },
            {
              path: 'join',
              Component: SignUp,
              ...page('Sign up a team', 'Public'),
            },
            {
              path: 'join/check',
              Component: SignUpCheck,
              ...page('Sign-up with things to fix', 'Public'),
            },
            {
              path: 'join/done',
              Component: SignUpDone,
              ...page('Signed up', 'Public'),
            },
            {
              path: 'rules',
              Component: Rules,
              ...page('League rules', 'Public'),
            },
            {
              path: 'admin',
              middleware: [requireSignedIn],
              Component: AdminLayout,
              // Who may open the pages under it, for the page viewer's locks.
              handle: { access: 'signed-in' },
              children: [
                {
                  index: true,
                  Component: AdminScores,
                  ...page('Score entry', 'App'),
                },
                ...accountRoutes,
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
