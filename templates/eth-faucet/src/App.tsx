import { createBrowserRouter, type RouteObject } from 'react-router';
import { page } from './blocks/page-viewer';
import { Layout } from './Layout.tsx';
import { Claims } from './pages/Claims.tsx';
import { Home } from './pages/Home.tsx';
import { NotFound } from './pages/NotFound.tsx';
import { OneClaim } from './pages/OneClaim.tsx';
import { Privacy } from './pages/Privacy.tsx';
import { Rules } from './pages/Rules.tsx';

// Each page's handle, from page(), names it for the page viewer.
const routes: RouteObject[] = [
  {
    path: '/',
    Component: Layout,
    children: [
      { index: true, Component: Home, ...page('Claim', 'Public') },
      { path: 'claims', Component: Claims, ...page('Claims', 'Public') },
      {
        path: 'claims/:id',
        Component: OneClaim,
        ...page('One claim', 'Public'),
      },
      {
        path: 'rules',
        Component: Rules,
        ...page('Rules and questions', 'Public'),
      },
      { path: 'privacy', Component: Privacy, ...page('Privacy', 'Public') },
      { path: '*', Component: NotFound, ...page('Page not found', 'Errors') },
    ],
  },
];

export const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});
