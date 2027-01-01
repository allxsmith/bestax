import { createBrowserRouter, type RouteObject } from 'react-router';
import { page } from './blocks/page-viewer';
import { Layout } from './Layout.tsx';
import { Board } from './pages/Board.tsx';
import { NotFound } from './pages/NotFound.tsx';
import { Stops } from './pages/Stops.tsx';
import { VanPage } from './pages/VanPage.tsx';

// Each page's handle, from page(), names it for the page viewer.
const routes: RouteObject[] = [
  {
    path: '/',
    Component: Layout,
    children: [
      { index: true, Component: Board, ...page('Board', 'App') },
      { path: 'vans/:van', Component: VanPage, ...page('A van', 'App') },
      { path: 'stops', Component: Stops, ...page('Stops', 'App') },
      { path: '*', Component: NotFound, ...page('Page not found', 'Errors') },
    ],
  },
];

export const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});
