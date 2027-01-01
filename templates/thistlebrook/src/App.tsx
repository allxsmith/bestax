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
import { page } from './blocks/page-viewer';
import { ScrollMemory } from './blocks/scroll-memory';
import { AppLayout, layoutLoader } from './AppLayout.tsx';
import { SiteLayout } from './SiteLayout.tsx';
import { Account, accountLoader } from './pages/Account.tsx';
import { Alerts, alertsLoader } from './pages/Alerts.tsx';
import { Apply } from './pages/Apply.tsx';
import { ApplyForm } from './pages/ApplyForm.tsx';
import { Autopay, autopayAction, autopayLoader } from './pages/Autopay.tsx';
import { Bills, billsAction, billsLoader } from './pages/Bills.tsx';
import { Branches } from './pages/Branches.tsx';
import { Budgets, budgetsLoader } from './pages/Budgets.tsx';
import { CardPage } from './pages/CardPage.tsx';
import { Cards, cardsAction, cardsLoader } from './pages/Cards.tsx';
import { Checking } from './pages/Checking.tsx';
import { Dashboard, dashboardLoader } from './pages/Dashboard.tsx';
import { Help } from './pages/Help.tsx';
import { Home } from './pages/Home.tsx';
import { Legal, legalLoader } from './pages/Legal.tsx';
import { MoveMoney, moveAction, moveLoader } from './pages/MoveMoney.tsx';
import { Rates } from './pages/Rates.tsx';
import { Rewards, rewardsLoader } from './pages/Rewards.tsx';
import { Savings } from './pages/Savings.tsx';
import { Security } from './pages/Security.tsx';
import { Statements, statementsLoader } from './pages/Statements.tsx';

// The lightness of links as text, per scheme: Bulma's build works it out for
// its own link color, and a new hue doesn't change it.
const INK = { light: '31%', dark: '51%' };

// Every page sits in the color mode the header's switch sets, held by the
// color-scheme block.
function Root() {
  const { mode } = useColorMode();
  // Links and what's selected take the brand's blue, as the buttons do.
  return (
    <Theme
      isRoot
      colorMode={mode}
      linkH="202"
      linkS="67%"
      linkL="36%"
      bulmaVars={{ '--bulma-link-on-scheme-l': INK }}
    >
      <PageTitle />
      <Outlet />
      <ScrollMemory />
    </Theme>
  );
}

// The app is its routes: the public site, the card application, the auth
// kit's account pages, and the signed-in bank under /app. main.tsx hands
// this to the kit's startApp.
export function createAppRouter() {
  const routes: RouteObject[] = [
    authRoot(
      [
        {
          Component: SiteLayout,
          children: [
            { index: true, Component: Home, ...page('Home', 'Public') },
            {
              path: 'checking',
              Component: Checking,
              ...page('Checking', 'Public'),
            },
            {
              path: 'savings',
              Component: Savings,
              ...page('Savings', 'Public'),
            },
            {
              path: 'rates',
              Component: Rates,
              ...page('Rates and fees', 'Public'),
            },
            {
              path: 'card',
              Component: CardPage,
              ...page('The Everyday card', 'Public'),
            },
            {
              path: 'apply',
              Component: Apply,
              ...page('Apply for a card', 'Public'),
            },
            {
              path: 'branches',
              Component: Branches,
              ...page('Branches and ATMs', 'Public'),
            },
            {
              path: 'security',
              Component: Security,
              ...page('Security', 'Public'),
            },
            { path: 'help', Component: Help, ...page('Help', 'Public') },
            {
              path: 'legal/:document',
              Component: Legal,
              loader: legalLoader,
              ...page('Legal', 'Public'),
            },
          ],
        },
        {
          path: 'apply/form',
          Component: ApplyForm,
          ...page('Your application', 'Public'),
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
              ...page('Home', 'App'),
            },
            {
              path: 'accounts/:id',
              Component: Account,
              loader: accountLoader,
              ...page('An account', 'App'),
            },
            {
              path: 'move',
              Component: MoveMoney,
              loader: moveLoader,
              action: moveAction,
              ...page('Move money', 'App'),
            },
            {
              path: 'bills',
              Component: Bills,
              loader: billsLoader,
              action: billsAction,
              ...page('Pay bills', 'App'),
            },
            {
              path: 'cards',
              Component: Cards,
              loader: cardsLoader,
              action: cardsAction,
              ...page('Cards', 'App'),
            },
            {
              path: 'cards/autopay',
              Component: Autopay,
              loader: autopayLoader,
              action: autopayAction,
              ...page('Autopay', 'App'),
            },
            {
              path: 'rewards',
              Component: Rewards,
              loader: rewardsLoader,
              ...page('Rewards', 'App'),
            },
            {
              path: 'statements',
              Component: Statements,
              loader: statementsLoader,
              ...page('Statements', 'App'),
            },
            {
              path: 'budgets',
              Component: Budgets,
              loader: budgetsLoader,
              ...page('Budgets', 'App'),
            },
            {
              path: 'alerts',
              Component: Alerts,
              loader: alertsLoader,
              ...page('Alerts', 'App'),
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
