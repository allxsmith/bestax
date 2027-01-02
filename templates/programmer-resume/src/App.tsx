import { createBrowserRouter, type RouteObject } from 'react-router';
import { page } from './blocks/page-viewer';
import { Layout } from './Layout';
import { JsonView } from './pages/JsonView';
import { LogView } from './pages/LogView';
import { ManView } from './pages/ManView';
import { NotFound } from './pages/NotFound';
import { PaperView } from './pages/PaperView';

const routes: RouteObject[] = [
  {
    path: '/',
    Component: Layout,
    children: [
      { index: true, Component: PaperView, ...page('Resume', 'Public') },
      {
        path: 'man',
        Component: ManView,
        ...page('As a manual page', 'Public'),
      },
      { path: 'log', Component: LogView, ...page('As a log', 'Public') },
      { path: 'json', Component: JsonView, ...page('As JSON', 'Public') },
      { path: '*', Component: NotFound, ...page('Page not found', 'Errors') },
    ],
  },
];

export const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});
