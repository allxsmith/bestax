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
import { CoinPage, coinLoader } from './pages/CoinPage.tsx';
import { Dashboard, dashboardLoader } from './pages/Dashboard.tsx';
import { Fees } from './pages/Fees.tsx';
import { Home } from './pages/Home.tsx';
import { Markets, marketsLoader } from './pages/Markets.tsx';
import { Orders, ordersLoader } from './pages/Orders.tsx';
import { Trade, tradeLoader } from './pages/Trade.tsx';

// The lightness of the brand color as text, per scheme: Bulma's build works it out for
// its own colors, and a new hue doesn't change it.
const INK = { light: '48%', dark: '75%' };

// Every page sits in the color mode the header's switch sets, in the
// exchange's purple, with one clock that moves every price.
function Root() {
  const { mode } = useColorMode();
  return (
    <Theme
      isRoot
      colorMode={mode}
      primaryH="262"
      primaryS="60%"
      primaryL="53%"
      linkH="262"
      linkS="60%"
      linkL="53%"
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

// The app is its routes: the public pages, the auth kit's account pages, and
// the signed-in exchange under /app. main.tsx hands this to the kit's
// startApp.
export function createAppRouter() {
  return createBrowserRouter([
    authRoot(
      [
        {
          Component: SiteLayout,
          children: [
            { index: true, Component: Home, ...page('Home', 'Public') },
            {
              path: 'coins/:symbol',
              Component: CoinPage,
              loader: coinLoader,
              ...page('A coin', 'Public'),
            },
            { path: 'fees', Component: Fees, ...page('Fees', 'Public') },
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
              Component: Dashboard,
              loader: dashboardLoader,
              ...page('Dashboard', 'App'),
            },
            {
              path: 'markets',
              Component: Markets,
              loader: marketsLoader,
              ...page('Markets', 'App'),
            },
            {
              path: 'trade/:symbol',
              Component: Trade,
              loader: tradeLoader,
              ...page('Trade', 'App'),
            },
            {
              path: 'orders',
              Component: Orders,
              loader: ordersLoader,
              ...page('Orders', 'App'),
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
