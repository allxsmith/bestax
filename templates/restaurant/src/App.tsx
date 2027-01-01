import { createBrowserRouter, type RouteObject } from 'react-router';
import { page } from './blocks/page-viewer';
import { Layout } from './Layout';
import { Home } from './pages/Home';
import { Menu } from './pages/Menu';
import { NotFound } from './pages/NotFound';
import { PrivateDining } from './pages/PrivateDining';
import { Reserve } from './pages/Reserve';
import { Reserved } from './pages/Reserved';
import { Visit } from './pages/Visit';

// Each page's handle, from page(), names it for the browser tab and the
// page viewer.
const routes: RouteObject[] = [
  {
    path: '/',
    Component: Layout,
    children: [
      {
        index: true,
        Component: Home,
        ...page('Home', 'Public'),
      },
      {
        path: 'menu',
        Component: Menu,
        ...page('Menu', 'Public'),
      },
      {
        path: 'reserve',
        Component: Reserve,
        ...page('Book a table', 'Public'),
      },
      {
        path: 'reserve/confirmed',
        Component: Reserved,
        ...page('Booked', 'Public'),
      },
      {
        path: 'visit',
        Component: Visit,
        ...page('Visit us', 'Public'),
      },
      {
        path: 'private-dining',
        Component: PrivateDining,
        ...page('Private dining', 'Public'),
      },
      {
        path: '*',
        Component: NotFound,
        ...page('Page not found', 'Errors'),
      },
    ],
  },
];

export const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});
