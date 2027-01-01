import { createBrowserRouter, type RouteObject } from 'react-router';
import { page } from './blocks/page-viewer';
import { Layout } from './Layout';
import { CaseStudy } from './pages/CaseStudy';
import { Contact } from './pages/Contact';
import { Home } from './pages/Home';
import { NotFound } from './pages/NotFound';
import { Sent } from './pages/Sent';
import { Services } from './pages/Services';
import { Studio } from './pages/Studio';
import { Work } from './pages/Work';

// Each page's handle, from page(), names it for the browser tab and the
// page viewer.
const routes: RouteObject[] = [
  {
    path: '/',
    Component: Layout,
    children: [
      { index: true, Component: Home, ...page('Home', 'Public') },
      { path: 'work', Component: Work, ...page('Work', 'Public') },
      {
        path: 'work/:slug',
        Component: CaseStudy,
        ...page('Case study', 'Public'),
      },
      {
        path: 'services',
        Component: Services,
        ...page('Services', 'Public'),
      },
      { path: 'studio', Component: Studio, ...page('Studio', 'Public') },
      {
        path: 'contact',
        Component: Contact,
        ...page('Start a project', 'Public'),
      },
      {
        path: 'contact/sent',
        Component: Sent,
        ...page('Brief sent', 'Public'),
      },
      { path: '*', Component: NotFound, ...page('Page not found', 'Errors') },
    ],
  },
];

export const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});
