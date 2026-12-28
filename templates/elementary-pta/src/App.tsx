import { createBrowserRouter, type RouteObject } from 'react-router';
import { page } from './blocks/page-viewer';
import { Layout } from './Layout';
import { About } from './pages/About';
import { Events } from './pages/Events';
import { Fundraisers } from './pages/Fundraisers';
import { Home } from './pages/Home';
import { Join } from './pages/Join';
import { Meetings } from './pages/Meetings';
import { NotFound } from './pages/NotFound';
import { Volunteer } from './pages/Volunteer';

// Each page's handle, from page(), names it for the browser tab and the
// page viewer.
const routes: RouteObject[] = [
  {
    path: '/',
    Component: Layout,
    children: [
      { index: true, Component: Home, ...page('Home', 'Public') },
      { path: 'events', Component: Events, ...page('Events', 'Public') },
      {
        path: 'volunteer',
        Component: Volunteer,
        ...page('Volunteer', 'Public'),
      },
      { path: 'join', Component: Join, ...page('Join the PTA', 'Public') },
      {
        path: 'fundraisers',
        Component: Fundraisers,
        ...page('Fundraisers', 'Public'),
      },
      {
        path: 'meetings',
        Component: Meetings,
        ...page('Meetings and minutes', 'Public'),
      },
      { path: 'about', Component: About, ...page('About us', 'Public') },
      { path: '*', Component: NotFound, ...page('Page not found', 'Errors') },
    ],
  },
];

export const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});
