import { createBrowserRouter, type RouteObject } from 'react-router';
import { page } from './blocks/page-viewer';
import { Layout } from './Layout';
import { Home } from './pages/Home';
import { NotFound } from './pages/NotFound';
import { Search } from './pages/Search';
import { SectionPage } from './pages/SectionPage';
import { StoryPage } from './pages/StoryPage';
import { Subscribe } from './pages/Subscribe';
import { Subscribed } from './pages/Subscribed';
import { WriterPage } from './pages/WriterPage';

// Each page's handle, from page(), names it for the browser tab and the
// page viewer.
const routes: RouteObject[] = [
  {
    path: '/',
    Component: Layout,
    children: [
      { index: true, Component: Home, ...page('Front page', 'Public') },
      {
        path: 'sections/:section',
        Component: SectionPage,
        ...page('A section', 'Public'),
      },
      {
        path: 'stories/:slug',
        Component: StoryPage,
        ...page('A story', 'Public'),
      },
      {
        path: 'writers/:writer',
        Component: WriterPage,
        ...page('A writer', 'Public'),
      },
      { path: 'search', Component: Search, ...page('Search', 'Public') },
      {
        path: 'subscribe',
        Component: Subscribe,
        ...page('Subscribe', 'Public'),
      },
      {
        path: 'subscribe/welcome',
        Component: Subscribed,
        ...page('Subscribed', 'Public'),
      },
      { path: '*', Component: NotFound, ...page('Page not found', 'Errors') },
    ],
  },
];

export const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});
