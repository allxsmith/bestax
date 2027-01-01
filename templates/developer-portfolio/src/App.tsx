import { createBrowserRouter, type RouteObject } from 'react-router';
import { page } from './blocks/page-viewer';
import { Layout } from './Layout';
import { About } from './pages/About';
import { Contact } from './pages/Contact';
import { Home } from './pages/Home';
import { NotFound } from './pages/NotFound';
import { PostPage } from './pages/PostPage';
import { ProjectPage } from './pages/ProjectPage';
import { Projects } from './pages/Projects';
import { Uses } from './pages/Uses';
import { Writing } from './pages/Writing';

// Each page's handle, from page(), names it for the page viewer.
const routes: RouteObject[] = [
  {
    path: '/',
    Component: Layout,
    children: [
      { index: true, Component: Home, ...page('Home', 'Public') },
      { path: 'projects', Component: Projects, ...page('Projects', 'Public') },
      {
        path: 'projects/:slug',
        Component: ProjectPage,
        ...page('A case study', 'Public'),
      },
      { path: 'about', Component: About, ...page('About', 'Public') },
      { path: 'writing', Component: Writing, ...page('Writing', 'Public') },
      {
        path: 'writing/:slug',
        Component: PostPage,
        ...page('A post', 'Public'),
      },
      { path: 'uses', Component: Uses, ...page('Uses', 'Public') },
      { path: 'contact', Component: Contact, ...page('Contact', 'Public') },
      { path: '*', Component: NotFound, ...page('Page not found', 'Errors') },
    ],
  },
];

export const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});
