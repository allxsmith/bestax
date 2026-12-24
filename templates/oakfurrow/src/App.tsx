import { createBrowserRouter, Outlet } from 'react-router';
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
import { LiveProvider } from './blocks/live-data';
import { page } from './blocks/page-viewer';
import { ScrollMemory } from './blocks/scroll-memory';
import { AppLayout, layoutLoader } from './AppLayout.tsx';
import { SiteLayout } from './SiteLayout.tsx';
import { CardPage, cardLoader } from './pages/CardPage.tsx';
import { Activity, activityLoader } from './pages/Activity.tsx';
import { Home } from './pages/Home.tsx';
import { Portfolio, portfolioLoader } from './pages/Portfolio.tsx';
import { StockPage, stockLoader } from './pages/StockPage.tsx';
import { Stocks, stocksLoader } from './pages/Stocks.tsx';

// The lightness of the brand color as text, per scheme: Bulma's build works it out for
// its own colors, and a new hue doesn't change it.
const INK = { light: '27%', dark: '48%' };

// Every page sits in the color mode the header's switch sets, in the
// brokerage's green, with one clock that moves every price.
function Root() {
  const { mode } = useColorMode();
  return (
    <Theme
      isRoot
      colorMode={mode}
      primaryH="150"
      primaryS="54%"
      primaryL="30%"
      linkH="150"
      linkS="54%"
      linkL="30%"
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

// The app is its routes: the public home, the auth kit's account pages, and
// the signed-in brokerage under /app. main.tsx hands this to the kit's
// startApp.
export function createAppRouter() {
  return createBrowserRouter([
    authRoot(
      [
        {
          Component: SiteLayout,
          children: [
            { index: true, Component: Home, ...page('Home', 'Public') },
          ],
        },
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
              Component: Portfolio,
              loader: portfolioLoader,
              ...page('Portfolio', 'App'),
            },
            {
              path: 'stocks',
              Component: Stocks,
              loader: stocksLoader,
              ...page('Stocks', 'App'),
            },
            {
              path: 'stocks/:symbol',
              Component: StockPage,
              loader: stockLoader,
              ...page('A stock', 'App'),
            },
            {
              path: 'activity',
              Component: Activity,
              loader: activityLoader,
              ...page('Activity', 'App'),
            },
            {
              path: 'card',
              Component: CardPage,
              loader: cardLoader,
              ...page('Card', 'App'),
            },
            ...accountRoutes,
          ],
        },
        ...errorRoutes,
      ],
      { Component: Root }
    ),
  ]);
}
