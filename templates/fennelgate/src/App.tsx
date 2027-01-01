import { createBrowserRouter, type RouteObject } from 'react-router';
import { page } from './blocks/page-viewer';
import { Layout } from './Layout.tsx';
import { ClinicianPage } from './pages/ClinicianPage.tsx';
import { NotFound } from './pages/NotFound.tsx';
import { Today } from './pages/Today.tsx';
import { Visits } from './pages/Visits.tsx';

// Each page's handle, from page(), names it for the page viewer.
const routes: RouteObject[] = [
  {
    path: '/',
    Component: Layout,
    children: [
      { index: true, Component: Today, ...page('Today', 'App') },
      {
        path: 'clinicians/:id',
        Component: ClinicianPage,
        ...page('A clinician', 'App'),
      },
      { path: 'visits', Component: Visits, ...page('Visits', 'App') },
      { path: '*', Component: NotFound, ...page('Page not found', 'Errors') },
    ],
  },
];

export const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});
