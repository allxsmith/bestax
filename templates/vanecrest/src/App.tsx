import { createBrowserRouter, Outlet } from 'react-router';
import { Theme } from '@allxsmith/bestax-bulma';
import { SITE, siteLoader } from './account.ts';
import {
  PageTitle,
  accountRoutes,
  authRoot,
  authRoutes,
  errorRoutes,
  requireSignedIn,
} from './blocks/auth-kit';
import { useColorMode } from './blocks/color-scheme';
import { LiveProvider } from './blocks/live-data';
import { page } from './blocks/page-viewer';
import { ScrollMemory } from './blocks/scroll-memory';
import { KeepPaused, wasPaused } from './composites/KeepPaused.tsx';
import { TICK_MS } from './data/trades.ts';
import { AccountPages } from './pages/AccountPages.tsx';
import { Activity } from './pages/Activity.tsx';
import { HowItWorks } from './pages/HowItWorks.tsx';
import { Leaderboard } from './pages/Leaderboard.tsx';
import { MarketPage, marketLoader } from './pages/MarketPage.tsx';
import { Markets } from './pages/Markets.tsx';
import { Portfolio } from './pages/Portfolio.tsx';
import { SiteLayout } from './SiteLayout.tsx';

// Every page sits in the color mode the navbar's switch sets, with one clock
// that moves every price.
function Root() {
  const { mode } = useColorMode();
  return (
    <Theme isRoot colorMode={mode}>
      <LiveProvider every={TICK_MS} defaultPaused={wasPaused()}>
        <KeepPaused />
        <PageTitle />
        <Outlet />
        <ScrollMemory />
      </LiveProvider>
    </Theme>
  );
}

// The app is its routes: the markets, which anyone can read, the pages behind
// the sign-in, and the auth kit's own. main.tsx hands this to the kit's
// startApp.
export function createAppRouter() {
  return createBrowserRouter([
    authRoot(
      [
        {
          id: SITE,
          Component: SiteLayout,
          loader: siteLoader,
          children: [
            { index: true, Component: Markets, ...page('Markets', 'Public') },
            {
              path: 'markets/:id',
              Component: MarketPage,
              loader: marketLoader,
              ...page('A market', 'Public'),
            },
            {
              path: 'activity',
              Component: Activity,
              ...page('Activity', 'Public'),
            },
            {
              path: 'leaderboard',
              Component: Leaderboard,
              ...page('Leaderboard', 'Public'),
            },
            {
              path: 'how-it-works',
              Component: HowItWorks,
              ...page('How it works', 'Public'),
            },
            {
              middleware: [requireSignedIn],
              handle: { access: 'signed-in' },
              children: [
                {
                  path: 'portfolio',
                  Component: Portfolio,
                  ...page('Portfolio', 'App'),
                },
                { Component: AccountPages, children: accountRoutes },
              ],
            },
          ],
        },
        ...authRoutes,
        ...errorRoutes,
      ],
      { Component: Root }
    ),
  ]);
}
