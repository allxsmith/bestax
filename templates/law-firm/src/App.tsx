import { createBrowserRouter, type RouteObject } from 'react-router';
import { page } from './blocks/page-viewer';
import { Layout } from './Layout';
import { AreaPage } from './pages/AreaPage';
import { Areas } from './pages/Areas';
import { ArticlePage } from './pages/ArticlePage';
import { AttorneyPage } from './pages/AttorneyPage';
import { Attorneys } from './pages/Attorneys';
import { Contact } from './pages/Contact';
import { Home } from './pages/Home';
import { Insights } from './pages/Insights';
import { NotFound } from './pages/NotFound';
import { Received } from './pages/Received';

// Each page's handle, from page(), names it for the browser tab and the
// page viewer.
const routes: RouteObject[] = [
  {
    path: '/',
    Component: Layout,
    children: [
      { index: true, Component: Home, ...page('Home', 'Public') },
      {
        path: 'practice-areas',
        Component: Areas,
        ...page('Practice areas', 'Public'),
      },
      {
        path: 'practice-areas/:slug',
        Component: AreaPage,
        ...page('Practice area', 'Public'),
      },
      {
        path: 'attorneys',
        Component: Attorneys,
        ...page('Attorneys', 'Public'),
      },
      {
        path: 'attorneys/:slug',
        Component: AttorneyPage,
        ...page('Attorney', 'Public'),
      },
      { path: 'insights', Component: Insights, ...page('Insights', 'Public') },
      {
        path: 'insights/:slug',
        Component: ArticlePage,
        ...page('Article', 'Public'),
      },
      {
        path: 'contact',
        Component: Contact,
        ...page('Request a consultation', 'Public'),
      },
      {
        path: 'contact/received',
        Component: Received,
        ...page('Request received', 'Public'),
      },
      { path: '*', Component: NotFound, ...page('Page not found', 'Errors') },
    ],
  },
];

export const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});
