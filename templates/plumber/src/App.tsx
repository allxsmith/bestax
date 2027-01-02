import { createBrowserRouter, type RouteObject } from 'react-router';
import { page } from './blocks/page-viewer';
import { Layout } from './Layout.tsx';
import { Book } from './pages/Book.tsx';
import { Emergency } from './pages/Emergency.tsx';
import { NotFound } from './pages/NotFound.tsx';
import { Prices } from './pages/Prices.tsx';
import { Said } from './pages/Said.tsx';
import { VisitPage } from './pages/VisitPage.tsx';
import { Who } from './pages/Who.tsx';

// Each page's handle, from page(), names it for the page viewer.
const routes: RouteObject[] = [
  {
    path: '/',
    Component: Layout,
    children: [
      { index: true, Component: Prices, ...page('Prices', 'Public') },
      {
        path: 'water-everywhere',
        Component: Emergency,
        ...page('Water everywhere', 'Public'),
      },
      { path: 'book', Component: Book, ...page('Book a visit', 'Public') },
      {
        path: 'visit/:id',
        Component: VisitPage,
        ...page('On the way', 'Public'),
      },
      { path: 'said', Component: Said, ...page('What people said', 'Public') },
      { path: 'who', Component: Who, ...page('Who we are', 'Public') },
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
