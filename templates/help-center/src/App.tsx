import { createBrowserRouter, type RouteObject } from 'react-router';
import { page } from './blocks/page-viewer';
import { Layout } from './Layout';
import { ArticlePage } from './pages/ArticlePage';
import { Contact } from './pages/Contact';
import { Flights } from './pages/Flights';
import { Home } from './pages/Home';
import { NotFound } from './pages/NotFound';
import { Search } from './pages/Search';
import { TopicPage } from './pages/TopicPage';

// Each page's handle, from page(), names it for the page viewer.
const routes: RouteObject[] = [
  {
    path: '/',
    Component: Layout,
    children: [
      { index: true, Component: Home, ...page('Home', 'Public') },
      {
        path: 'topics/:topic',
        Component: TopicPage,
        ...page('A topic', 'Public'),
      },
      {
        path: 'articles/:slug',
        Component: ArticlePage,
        ...page('An article', 'Public'),
      },
      { path: 'search', Component: Search, ...page('Search', 'Public') },
      {
        path: 'flights',
        Component: Flights,
        ...page('Flight status', 'Public'),
      },
      { path: 'contact', Component: Contact, ...page('Contact us', 'Public') },
      { path: '*', Component: NotFound, ...page('Page not found', 'Errors') },
    ],
  },
];

export const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});
