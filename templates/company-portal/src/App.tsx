import { createBrowserRouter, type RouteObject } from 'react-router';
import { page } from './blocks/page-viewer';
import { Layout } from './Layout';
import { Article } from './pages/Article';
import { Handbook } from './pages/Handbook';
import { Home } from './pages/Home';
import { Learning } from './pages/Learning';
import { News } from './pages/News';
import { NotFound } from './pages/NotFound';
import { Org } from './pages/Org';
import { Pay } from './pages/Pay';
import { People } from './pages/People';
import { PostNews } from './pages/PostNews';
import { Requests } from './pages/Requests';
import { Search } from './pages/Search';
import { Spaces } from './pages/Spaces';
import { TimeOff } from './pages/TimeOff';

const routes: RouteObject[] = [
  {
    path: '/',
    Component: Layout,
    children: [
      { index: true, Component: Home, ...page('Home', 'Public') },
      { path: 'people', Component: People, ...page('People', 'Public') },
      {
        path: 'people/org',
        Component: Org,
        ...page('Who works with whom', 'Public'),
      },
      { path: 'handbook', Component: Handbook, ...page('Handbook', 'Public') },
      { path: 'requests', Component: Requests, ...page('Requests', 'Public') },
      { path: 'time-off', Component: TimeOff, ...page('Time off', 'Public') },
      {
        path: 'spaces',
        Component: Spaces,
        ...page('Rooms and desks', 'Public'),
      },
      { path: 'pay', Component: Pay, ...page('Pay and benefits', 'Public') },
      { path: 'learning', Component: Learning, ...page('Learning', 'Public') },
      { path: 'news', Component: News, ...page('News', 'Public') },
      {
        path: 'news/post',
        Component: PostNews,
        ...page('Post news', 'Public'),
      },
      {
        path: 'news/:id',
        Component: Article,
        ...page('A news post', 'Public'),
      },
      { path: 'search', Component: Search, ...page('Search', 'Public') },
      { path: '*', Component: NotFound, ...page('Page not found', 'Errors') },
    ],
  },
];

export const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});
