import { createBrowserRouter, type RouteObject } from 'react-router';
import { page } from './blocks/page-viewer';
import { Layout } from './Layout';
import { Forbidden } from './pages/Forbidden';
import { History } from './pages/History';
import { Incident } from './pages/Incident';
import { Maintenance } from './pages/Maintenance';
import { NotFound } from './pages/NotFound';
import { Offline } from './pages/Offline';
import { ServerError } from './pages/ServerError';
import { AllClear, Status } from './pages/Status';

// Each page's handle, from page(), names it for the browser tab and the
// page viewer. An address nothing else matches gets the 404 page.
const routes: RouteObject[] = [
  {
    path: '/',
    Component: Layout,
    children: [
      {
        index: true,
        Component: Status,
        ...page('Status, during an incident', 'Public'),
      },
      {
        path: 'all-clear',
        Component: AllClear,
        ...page('Status, all clear', 'Public'),
      },
      {
        path: 'incidents/:incident',
        Component: Incident,
        ...page('An incident', 'Public'),
      },
      {
        path: 'history',
        Component: History,
        ...page('Incident history', 'Public'),
      },
      {
        path: 'errors/404',
        Component: NotFound,
        ...page('Not found', 'Errors'),
      },
      {
        path: 'errors/403',
        Component: Forbidden,
        ...page('No access', 'Errors'),
      },
      {
        path: 'errors/500',
        Component: ServerError,
        ...page('Server error', 'Errors'),
      },
      {
        path: 'errors/maintenance',
        Component: Maintenance,
        ...page('Planned maintenance', 'Errors'),
      },
      {
        path: 'errors/offline',
        Component: Offline,
        ...page('Offline', 'Errors'),
      },
      { path: '*', Component: NotFound },
    ],
  },
];

export const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});
