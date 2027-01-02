import { createBrowserRouter, type RouteObject } from 'react-router';
import { page } from './blocks/page-viewer';
import { loadIncidents } from './bucketrow.ts';
import { Layout } from './Layout.tsx';
import { Afterward } from './pages/Afterward.tsx';
import { AllIncidents } from './pages/AllIncidents.tsx';
import { During } from './pages/During.tsx';
import { Loading, NoAnswer } from './pages/Loading.tsx';
import { NotFound } from './pages/NotFound.tsx';
import { OneIncident, Story } from './pages/Story.tsx';

// Each page's handle, from page(), names it for the page viewer.
const routes: RouteObject[] = [
  {
    path: '/',
    id: 'incidents',
    Component: Layout,
    loader: loadIncidents,
    // Nothing in the app changes an incident, so one read is enough.
    shouldRevalidate: () => false,
    HydrateFallback: Loading,
    ErrorBoundary: NoAnswer,
    children: [
      { index: true, Component: Story, ...page('The story', 'App') },
      { path: 'during', Component: During, ...page('During', 'App') },
      { path: 'afterward', Component: Afterward, ...page('Afterward', 'App') },
      {
        path: 'incidents',
        Component: AllIncidents,
        ...page('All incidents', 'App'),
      },
      {
        path: 'incidents/:id',
        Component: OneIncident,
        ...page('A short one', 'App'),
      },
      { path: '*', Component: NotFound, ...page('Page not found', 'Errors') },
    ],
  },
];

export const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});
