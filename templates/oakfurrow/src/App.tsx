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
  requireSignedOut,
} from './blocks/auth-kit';
import { LiveProvider } from './blocks/live-data';
import { page } from './blocks/page-viewer';
import { ScrollMemory } from './blocks/scroll-memory';
import { AppLayout, layoutLoader } from './AppLayout.tsx';
import { SiteLayout } from './SiteLayout.tsx';
import { CardPage, cardAction, cardLoader } from './pages/CardPage.tsx';
import { PlanPage, planLoader } from './pages/PlanPage.tsx';
import { Pricing } from './pages/Pricing.tsx';
import { TaxDocuments, taxLoader } from './pages/TaxDocuments.tsx';
import {
  Transfers,
  transfersAction,
  transfersLoader,
} from './pages/Transfers.tsx';
import { Watchlists, watchlistsLoader } from './pages/Watchlists.tsx';
import { Apply } from './pages/Apply.tsx';
import { Agreements } from './pages/Agreements.tsx';
import { Help } from './pages/Help.tsx';
import { HelpTopic, topicLoader } from './pages/HelpTopic.tsx';
import { Research } from './pages/Research.tsx';
import { ResearchNote, noteLoader } from './pages/ResearchNote.tsx';
import { Activity, activityLoader } from './pages/Activity.tsx';
import { Funds } from './pages/Funds.tsx';
import { Home } from './pages/Home.tsx';
import { Portfolio, portfolioLoader } from './pages/Portfolio.tsx';
import { PublicCard } from './pages/PublicCard.tsx';
import { PublicStocks } from './pages/PublicStocks.tsx';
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

// The app is its routes: the public site, the auth kit's account pages, and
// the signed-in brokerage under /app. main.tsx hands this to the kit's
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
              path: 'stocks',
              Component: PublicStocks,
              ...page('Stocks', 'Public'),
            },
            { path: 'funds', Component: Funds, ...page('Funds', 'Public') },
            {
              path: 'apply',
              // Opening an account replaces the one in this browser.
              middleware: [requireSignedOut],
              Component: Apply,
              ...page('Open an account', 'Public'),
            },
            {
              path: 'pricing',
              Component: Pricing,
              ...page('Pricing', 'Public'),
            },
            {
              path: 'research',
              Component: Research,
              ...page('Research', 'Public'),
            },
            {
              path: 'research/:slug',
              Component: ResearchNote,
              loader: noteLoader,
              ...page('A note', 'Public'),
            },
            { path: 'help', Component: Help, ...page('Help', 'Public') },
            {
              path: 'help/:topic',
              Component: HelpTopic,
              loader: topicLoader,
              ...page('A help topic', 'Public'),
            },
            {
              path: 'agreements',
              Component: Agreements,
              ...page('Agreements', 'Public'),
            },
            { path: 'card', Component: PublicCard, ...page('Card', 'Public') },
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
              path: 'watchlists',
              Component: Watchlists,
              loader: watchlistsLoader,
              ...page('Watchlists', 'App'),
            },
            {
              path: 'transfers',
              Component: Transfers,
              loader: transfersLoader,
              action: transfersAction,
              ...page('Transfers', 'App'),
            },
            {
              path: 'tax',
              Component: TaxDocuments,
              loader: taxLoader,
              ...page('Tax documents', 'App'),
            },
            {
              path: 'plan',
              Component: PlanPage,
              loader: planLoader,
              ...page('Plan', 'App'),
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
