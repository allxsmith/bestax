import { createBrowserRouter, type RouteObject } from 'react-router';
import { page } from './blocks/page-viewer';
import { Layout } from './Layout';
import { Circuit } from './pages/Circuit';
import { NotFound } from './pages/NotFound';
import { Overview } from './pages/Overview';

const routes: RouteObject[] = [
  {
    path: '/',
    Component: Layout,
    children: [
      { index: true, Component: Overview, ...page('Overview', 'App') },
      {
        path: 'circuits/:id',
        Component: Circuit,
        ...page('A circuit', 'App'),
      },
      { path: '*', Component: NotFound, ...page('Page not found', 'Errors') },
    ],
  },
];

export const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});
