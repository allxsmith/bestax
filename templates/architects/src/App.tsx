import { createBrowserRouter, type RouteObject } from 'react-router';
import { page } from './blocks/page-viewer';
import { Layout } from './Layout.tsx';
import { Building } from './pages/Building.tsx';
import { How } from './pages/How.tsx';
import { NotFound } from './pages/NotFound.tsx';
import { StreetPage } from './pages/StreetPage.tsx';
import { Who } from './pages/Who.tsx';
import { Yours } from './pages/Yours.tsx';

// Each page's handle, from page(), names it for the page viewer.
const routes: RouteObject[] = [
  {
    path: '/',
    Component: Layout,
    children: [
      { index: true, Component: StreetPage, ...page('The street', 'Public') },
      {
        path: 'buildings/:id',
        Component: Building,
        ...page('A building', 'Public'),
      },
      {
        path: 'yours',
        Component: Yours,
        ...page('Put yours on the street', 'Public'),
      },
      { path: 'how', Component: How, ...page('How it goes', 'Public') },
      { path: 'who', Component: Who, ...page('Who we are', 'Public') },
      { path: '*', Component: NotFound, ...page('Page not found', 'Errors') },
    ],
  },
];

export const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});
