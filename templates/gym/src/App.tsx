import { createBrowserRouter, type RouteObject } from 'react-router';
import { page } from './blocks/page-viewer';
import { Layout } from './Layout';
import { Classes } from './pages/Classes';
import { Coaches } from './pages/Coaches';
import { Home } from './pages/Home';
import { Join } from './pages/Join';
import { Joined } from './pages/Joined';
import { Memberships } from './pages/Memberships';
import { NotFound } from './pages/NotFound';
import { Timetable } from './pages/Timetable';
import { Visit } from './pages/Visit';

// Each page's handle, from page(), names it for the browser tab and the
// page viewer.
const routes: RouteObject[] = [
  {
    path: '/',
    Component: Layout,
    children: [
      { index: true, Component: Home, ...page('Home', 'Public') },
      {
        path: 'timetable',
        Component: Timetable,
        ...page('Timetable', 'Public'),
      },
      { path: 'classes', Component: Classes, ...page('Classes', 'Public') },
      {
        path: 'memberships',
        Component: Memberships,
        ...page('Memberships', 'Public'),
      },
      { path: 'coaches', Component: Coaches, ...page('Coaches', 'Public') },
      { path: 'join', Component: Join, ...page('Join', 'Public') },
      { path: 'join/welcome', Component: Joined, ...page('Welcome', 'Public') },
      { path: 'visit', Component: Visit, ...page('Visit us', 'Public') },
      { path: '*', Component: NotFound, ...page('Page not found', 'Errors') },
    ],
  },
];

export const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});
