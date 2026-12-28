import { createBrowserRouter, Outlet, type RouteObject } from 'react-router';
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
import { Apply } from './pages/Apply.tsx';
import { Card, CompareCards } from './pages/Card.tsx';
import { CardPage, cardAction, cardLoader } from './pages/CardPage.tsx';
import { CoinPage, coinLoader } from './pages/CoinPage.tsx';
import { Dashboard, dashboardLoader } from './pages/Dashboard.tsx';
import { Deposit, depositLoader } from './pages/Deposit.tsx';
import { Fees } from './pages/Fees.tsx';
import { Help } from './pages/Help.tsx';
import { HelpPage, helpLoader } from './pages/HelpPage.tsx';
import { History, historyLoader } from './pages/History.tsx';
import { Home } from './pages/Home.tsx';
import { Legal } from './pages/Legal.tsx';
import { Markets, marketsLoader } from './pages/Markets.tsx';
import { Orders, ordersLoader } from './pages/Orders.tsx';
import { Security } from './pages/Security.tsx';
import { Trade, tradeLoader } from './pages/Trade.tsx';
import { Wallets, walletsLoader } from './pages/Wallets.tsx';
import { Withdraw, withdrawAction, withdrawLoader } from './pages/Withdraw.tsx';

// The lightness of the brand color as text, per scheme: Bulma's build works it out for
// its own colors, and a new hue doesn't change it.
const INK = { light: '48%', dark: '75%' };

// The kit's own terms and privacy pages give way to the exchange's.
const kitRoutes = authRoutes.filter(({ path }) => !path?.startsWith('legal/'));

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
  const routes: RouteObject[] = [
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
            { path: 'card', Component: Card, ...page('The card', 'Public') },
            {
              path: 'card/compare',
              Component: CompareCards,
              ...page('Compare the cards', 'Public'),
            },
            {
              path: 'card/apply',
              Component: Apply,
              ...page('Apply for a card', 'Public'),
            },
            {
              path: 'security',
              Component: Security,
              ...page('Security', 'Public'),
            },
            { path: 'help', Component: Help, ...page('Help center', 'Public') },
            {
              path: 'help/:slug',
              Component: HelpPage,
              loader: helpLoader,
              ...page('A help page', 'Public'),
            },
            // The kit's sign-up form links to the first two.
            {
              path: 'legal/terms',
              Component: Legal,
              ...page('Terms of service', 'Public'),
            },
            {
              path: 'legal/privacy',
              Component: Legal,
              ...page('Privacy policy', 'Public'),
            },
            {
              path: 'legal/card',
              Component: Legal,
              ...page('Card terms', 'Public'),
            },
            {
              path: 'legal/risk',
              Component: Legal,
              ...page('About risk', 'Public'),
            },
          ],
        },
        ...kitRoutes,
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
              path: 'wallets',
              Component: Wallets,
              loader: walletsLoader,
              ...page('Wallets', 'App'),
            },
            {
              path: 'deposit',
              Component: Deposit,
              loader: depositLoader,
              ...page('Deposit', 'App'),
            },
            {
              path: 'withdraw',
              Component: Withdraw,
              loader: withdrawLoader,
              action: withdrawAction,
              ...page('Withdraw', 'App'),
            },
            {
              path: 'history',
              Component: History,
              loader: historyLoader,
              ...page('History', 'App'),
            },
            {
              path: 'card',
              Component: CardPage,
              loader: cardLoader,
              action: cardAction,
              ...page('Card', 'App'),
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
