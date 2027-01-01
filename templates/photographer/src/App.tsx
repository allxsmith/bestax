import { createBrowserRouter, type RouteObject } from 'react-router';
import { page } from './blocks/page-viewer';
import { Layout } from './Layout';
import { About } from './pages/About';
import { Contact } from './pages/Contact';
import { Home } from './pages/Home';
import { NotFound } from './pages/NotFound';
import { Prints } from './pages/Prints';
import { SeriesPage } from './pages/SeriesPage';
import { Work } from './pages/Work';
import { Workshops } from './pages/Workshops';

// Each page's handle, from page(), names it for the page viewer.
const routes: RouteObject[] = [
  {
    path: '/',
    Component: Layout,
    children: [
      { index: true, Component: Home, ...page('Home', 'Public') },
      { path: 'work', Component: Work, ...page('Work', 'Public') },
      {
        path: 'work/:slug',
        Component: SeriesPage,
        ...page('A series', 'Public'),
      },
      { path: 'prints', Component: Prints, ...page('Prints', 'Public') },
      {
        path: 'workshops',
        Component: Workshops,
        ...page('Workshops', 'Public'),
      },
      { path: 'about', Component: About, ...page('About', 'Public') },
      { path: 'contact', Component: Contact, ...page('Contact', 'Public') },
      { path: '*', Component: NotFound, ...page('Page not found', 'Errors') },
    ],
  },
];

export const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});
