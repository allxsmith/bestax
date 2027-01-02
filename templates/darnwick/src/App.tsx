import { Navigate, createBrowserRouter, type RouteObject } from 'react-router';
import { page } from './blocks/page-viewer';
import { Layout } from './Layout';
import { FindingPage } from './pages/FindingPage';
import { FindingsPage } from './pages/FindingsPage';
import { LookingBackPage } from './pages/LookingBackPage';
import { NotFound } from './pages/NotFound';
import { PlanPage } from './pages/PlanPage';
import { PromisesPage } from './pages/PromisesPage';
import { TeamPage } from './pages/TeamPage';

const routes: RouteObject[] = [
  {
    path: '/',
    Component: Layout,
    children: [
      { index: true, Component: PlanPage, ...page('The plan', 'App') },
      {
        path: 'findings',
        Component: FindingsPage,
        ...page('Findings', 'App'),
      },
      {
        path: 'findings/:id',
        Component: FindingPage,
        ...page('A finding', 'App'),
      },
      { path: 'teams', element: <Navigate to="/teams/payments" replace /> },
      { path: 'teams/:id', Component: TeamPage, ...page('A team', 'App') },
      {
        path: 'looking-back',
        Component: LookingBackPage,
        ...page('Looking back', 'App'),
      },
      {
        path: 'promises',
        Component: PromisesPage,
        ...page('Promises', 'App'),
      },
      { path: '*', Component: NotFound, ...page('Page not found', 'Errors') },
    ],
  },
];

export const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});
