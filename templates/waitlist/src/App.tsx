import { createBrowserRouter, type RouteObject } from 'react-router';
import { page } from './blocks/page-viewer';
import { Layout } from './Layout';
import { BuildLog } from './pages/BuildLog';
import { CheckSpot } from './pages/CheckSpot';
import { Confirm } from './pages/Confirm';
import { Home } from './pages/Home';
import { Invited } from './pages/Invited';
import { Joined } from './pages/Joined';
import { Leave } from './pages/Leave';
import { NotFound } from './pages/NotFound';
import { Why } from './pages/Why';
import { YourSpot } from './pages/YourSpot';

// Each page's handle, from page(), names it for the browser tab and the
// page viewer.
const routes: RouteObject[] = [
  {
    path: '/',
    Component: Layout,
    children: [
      { index: true, Component: Home, ...page('Home', 'Public') },
      {
        path: 'build-log',
        Component: BuildLog,
        ...page('Build log', 'Public'),
      },
      { path: 'why', Component: Why, ...page('Why', 'Public') },
      {
        path: 'joined',
        Component: Joined,
        ...page("You're in line", 'Public'),
      },
      {
        path: 'confirm',
        Component: Confirm,
        ...page('Confirm your email', 'Public'),
      },
      {
        path: 'spot',
        Component: CheckSpot,
        ...page('Check your spot', 'Public'),
      },
      {
        path: 'spot/:key',
        Component: YourSpot,
        ...page('Your spot', 'Public'),
      },
      {
        path: 'w/:invite',
        Component: Invited,
        ...page('Invited by a friend', 'Public'),
      },
      {
        path: 'leave',
        Component: Leave,
        ...page('Leave the waitlist', 'Public'),
      },
      { path: '*', Component: NotFound, ...page('Page not found', 'Errors') },
    ],
  },
];

export const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});
