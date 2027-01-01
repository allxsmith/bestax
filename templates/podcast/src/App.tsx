import { createBrowserRouter, type RouteObject } from 'react-router';
import { page } from './blocks/page-viewer';
import { Layout } from './Layout';
import { About } from './pages/About';
import { EpisodePage } from './pages/EpisodePage';
import { Episodes } from './pages/Episodes';
import { Home } from './pages/Home';
import { NotFound } from './pages/NotFound';
import { Pitch } from './pages/Pitch';
import { Support } from './pages/Support';

// Each page's handle, from page(), names it for the browser tab and the
// page viewer.
const routes: RouteObject[] = [
  {
    path: '/',
    Component: Layout,
    children: [
      { index: true, Component: Home, ...page('Home', 'Public') },
      { path: 'episodes', Component: Episodes, ...page('Episodes', 'Public') },
      {
        path: 'episodes/:number',
        Component: EpisodePage,
        ...page('An episode', 'Public'),
      },
      { path: 'about', Component: About, ...page('About', 'Public') },
      {
        path: 'support',
        Component: Support,
        ...page('Support the show', 'Public'),
      },
      { path: 'pitch', Component: Pitch, ...page('Pitch us', 'Public') },
      { path: '*', Component: NotFound, ...page('Page not found', 'Errors') },
    ],
  },
];

export const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});
