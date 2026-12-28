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
  requireSignedIn,
} from './blocks/auth-kit';
import { page } from './blocks/page-viewer';
import { ScrollMemory } from './blocks/scroll-memory';
import { AppLayout, layoutLoader } from './AppLayout.tsx';
import { Deals, dealsLoader } from './pages/Deals.tsx';
import { Forecast, forecastLoader } from './pages/Forecast.tsx';
import { Overview, overviewLoader } from './pages/Overview.tsx';
import { Pipeline, pipelineLoader } from './pages/Pipeline.tsx';
import { RepPage, repLoader } from './pages/RepPage.tsx';
import { Reps, repsLoader } from './pages/Reps.tsx';
import { Territories, territoriesLoader } from './pages/Territories.tsx';

// Every page sits in the color mode the header's switch sets, held by the
// color-scheme block, and under the clock the live wins arrive to.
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

// The app is its routes: the auth kit's account pages, and the signed-in
// analytics under /app. main.tsx hands this to the kit's startApp.
export function createAppRouter() {
  const routes: RouteObject[] = [
    authRoot(
      [
        // The home page is the analytics itself, which sends a visitor who
        // isn't signed in to sign in first.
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
              ...page('Overview', 'App'),
            },
            {
              path: 'pipeline',
              Component: Pipeline,
              loader: pipelineLoader,
              ...page('Pipeline', 'App'),
            },
            {
              path: 'deals',
              Component: Deals,
              loader: dealsLoader,
              ...page('Deals', 'App'),
            },
            {
              path: 'forecast',
              Component: Forecast,
              loader: forecastLoader,
              ...page('Forecast', 'App'),
            },
            {
              path: 'reps',
              Component: Reps,
              loader: repsLoader,
              ...page('Reps', 'App'),
            },
            {
              path: 'reps/:id',
              Component: RepPage,
              loader: repLoader,
              ...page('A rep', 'App'),
            },
            {
              path: 'territories',
              Component: Territories,
              loader: territoriesLoader,
              ...page('Territories', 'App'),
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
