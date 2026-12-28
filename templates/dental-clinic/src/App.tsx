import { createBrowserRouter, type RouteObject } from 'react-router';
import { page } from './blocks/page-viewer';
import { Layout } from './Layout';
import { Book } from './pages/Book';
import { Booked } from './pages/Booked';
import { Home } from './pages/Home';
import { NotFound } from './pages/NotFound';
import { Services } from './pages/Services';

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
        path: 'services',
        Component: Services,
        ...page('Services', 'Public'),
      },
      {
        path: 'book',
        Component: Book,
        ...page('Book a visit', 'Public'),
      },
      {
        path: 'book/confirmed',
        Component: Booked,
        ...page('Booked', 'Public'),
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
