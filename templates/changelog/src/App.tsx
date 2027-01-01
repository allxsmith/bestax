import { createBrowserRouter, type RouteObject } from 'react-router';
import { page } from './blocks/page-viewer';
import { Layout } from './Layout';
import { Changelog } from './pages/Changelog';
import { NotFound } from './pages/NotFound';
import { ReleasePage } from './pages/ReleasePage';
import { Roadmap } from './pages/Roadmap';

// Each page's handle, from page(), names it for the page viewer.
const routes: RouteObject[] = [
  {
    path: '/',
    Component: Layout,
    children: [
      { index: true, Component: Changelog, ...page('Changelog', 'Public') },
      {
        path: 'releases/:version',
        Component: ReleasePage,
        ...page('A release', 'Public'),
      },
      { path: 'roadmap', Component: Roadmap, ...page('Roadmap', 'Public') },
      { path: '*', Component: NotFound, ...page('Page not found', 'Errors') },
    ],
  },
];

export const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});
