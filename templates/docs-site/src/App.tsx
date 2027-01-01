import { createBrowserRouter, type RouteObject } from 'react-router';
import { page } from './blocks/page-viewer';
import { Layout } from './Layout';
import { DocPage } from './pages/DocPage';
import { Help } from './pages/Help';
import { Home } from './pages/Home';
import { NotFound } from './pages/NotFound';
import { Releases } from './pages/Releases';

// Each page's handle, from page(), names it for the page viewer.
const routes: RouteObject[] = [
  {
    path: '/',
    Component: Layout,
    children: [
      { index: true, Component: Home, ...page('Home', 'Public') },
      {
        path: 'guides/:page',
        Component: DocPage,
        ...page('A guide', 'Public'),
      },
      {
        path: 'api/:page',
        Component: DocPage,
        ...page('An API page', 'Public'),
      },
      { path: 'cli', Component: DocPage, ...page('Command line', 'Public') },
      { path: 'examples', Component: DocPage, ...page('Examples', 'Public') },
      {
        path: 'releases',
        Component: Releases,
        ...page('Release notes', 'Public'),
      },
      { path: 'help', Component: Help, ...page('Get help', 'Public') },
      { path: '*', Component: NotFound, ...page('Page not found', 'Errors') },
    ],
  },
];

export const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});
