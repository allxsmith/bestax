import { createBrowserRouter, type RouteObject } from 'react-router';
import { page } from './blocks/page-viewer';
import { Layout } from './Layout';
import { AlertPage } from './pages/AlertPage';
import { AlertsPage } from './pages/AlertsPage';
import { CoverPage } from './pages/CoverPage';
import { DayPage } from './pages/DayPage';
import { NotFound } from './pages/NotFound';
import { SourcePage } from './pages/SourcePage';
import { SourcesPage } from './pages/SourcesPage';

const routes: RouteObject[] = [
  {
    path: '/',
    Component: Layout,
    children: [
      { index: true, Component: DayPage, ...page('The last day', 'App') },
      { path: 'alerts', Component: AlertsPage, ...page('Alerts', 'App') },
      { path: 'alerts/:id', Component: AlertPage, ...page('An alert', 'App') },
      { path: 'sources', Component: SourcesPage, ...page('Sources', 'App') },
      {
        path: 'sources/:id',
        Component: SourcePage,
        ...page('A source', 'App'),
      },
      {
        path: 'cover',
        Component: CoverPage,
        ...page('What covers what', 'App'),
      },
      { path: '*', Component: NotFound, ...page('Page not found', 'Errors') },
    ],
  },
];

export const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});
