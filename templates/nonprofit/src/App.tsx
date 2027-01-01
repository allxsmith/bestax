import { createBrowserRouter, type RouteObject } from 'react-router';
import { page } from './blocks/page-viewer';
import { Layout } from './Layout';
import { About } from './pages/About';
import { Donate } from './pages/Donate';
import { Home } from './pages/Home';
import { Impact } from './pages/Impact';
import { NotFound } from './pages/NotFound';
import { Thanks } from './pages/Thanks';
import { Volunteer } from './pages/Volunteer';
import { Work } from './pages/Work';

// Each page's handle, from page(), names it for the browser tab and the
// page viewer.
const routes: RouteObject[] = [
  {
    path: '/',
    Component: Layout,
    children: [
      { index: true, Component: Home, ...page('Home', 'Public') },
      { path: 'work', Component: Work, ...page('Our work', 'Public') },
      { path: 'impact', Component: Impact, ...page('Impact', 'Public') },
      {
        path: 'volunteer',
        Component: Volunteer,
        ...page('Volunteer', 'Public'),
      },
      { path: 'about', Component: About, ...page('About', 'Public') },
      { path: 'donate', Component: Donate, ...page('Donate', 'Public') },
      {
        path: 'donate/thanks',
        Component: Thanks,
        ...page('Thank you', 'Public'),
      },
      { path: '*', Component: NotFound, ...page('Page not found', 'Errors') },
    ],
  },
];

export const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});
