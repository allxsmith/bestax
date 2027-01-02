import { createBrowserRouter, type RouteObject } from 'react-router';
import { page } from './blocks/page-viewer';
import { Layout } from './Layout';
import { EvidencePage } from './pages/EvidencePage';
import { NextPage } from './pages/NextPage';
import { NotFound } from './pages/NotFound';
import { PastPage } from './pages/PastPage';
import { WaiversPage } from './pages/WaiversPage';

const routes: RouteObject[] = [
  {
    path: '/',
    Component: Layout,
    children: [
      { index: true, Component: NextPage, ...page('Next release', 'App') },
      { path: 'evidence', Component: EvidencePage, ...page('Evidence', 'App') },
      {
        path: 'evidence/:id',
        Component: EvidencePage,
        ...page('A past release', 'App'),
      },
      { path: 'past', Component: PastPage, ...page('Past', 'App') },
      { path: 'waivers', Component: WaiversPage, ...page('Waivers', 'App') },
      { path: '*', Component: NotFound, ...page('Page not found', 'Errors') },
    ],
  },
];

export const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});
