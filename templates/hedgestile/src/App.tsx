import { createBrowserRouter, type RouteObject } from 'react-router';
import { page } from './blocks/page-viewer';
import { Layout } from './Layout';
import { Root } from './Root';
import { Assumptions } from './pages/Assumptions';
import { Budget } from './pages/Budget';
import { Debts } from './pages/Debts';
import { GoalPage } from './pages/GoalPage';
import { NotFound } from './pages/NotFound';
import { Plan } from './pages/Plan';
import { Today } from './pages/Today';
import { WhatIf } from './pages/WhatIf';

const routes: RouteObject[] = [
  {
    Component: Root,
    children: [
      {
        Component: Layout,
        children: [
          { path: '/', Component: Plan, ...page('The plan', 'App') },
          { path: 'what-if', Component: WhatIf, ...page('What if', 'App') },
          { path: 'goals/:id', Component: GoalPage, ...page('A goal', 'App') },
          { path: 'today', Component: Today, ...page('Today', 'App') },
          { path: 'budget', Component: Budget, ...page('Budget', 'App') },
          { path: 'debts', Component: Debts, ...page('Debts', 'App') },
          {
            path: 'assumptions',
            Component: Assumptions,
            ...page('What we assume', 'App'),
          },
          {
            path: '*',
            Component: NotFound,
            ...page('Page not found', 'Errors'),
          },
        ],
      },
    ],
  },
];

export const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});
