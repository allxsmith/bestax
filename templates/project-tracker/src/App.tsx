import { createBrowserRouter, type RouteObject } from 'react-router';
import { page } from './blocks/page-viewer';
import { Layout } from './Layout';
import { CalendarPage } from './pages/Calendar';
import { Going } from './pages/Going';
import { Home } from './pages/Home';
import { List } from './pages/List';
import { Mine } from './pages/Mine';
import { Next } from './pages/Next';
import { NotFound } from './pages/NotFound';
import { Piles } from './pages/Piles';
import { ThingPage } from './pages/Thing';
import { TimelinePage } from './pages/Timeline';

const routes: RouteObject[] = [
  {
    path: '/',
    Component: Layout,
    children: [
      { index: true, Component: Home, ...page('The shelf', 'App') },
      { path: 'piles', Component: Piles, ...page('Piles', 'App') },
      { path: 'list', Component: List, ...page('List', 'App') },
      { path: 'timeline', Component: TimelinePage, ...page('Timeline', 'App') },
      { path: 'calendar', Component: CalendarPage, ...page('Calendar', 'App') },
      { path: 'things/:n', Component: ThingPage, ...page('One thing', 'App') },
      { path: 'next', Component: Next, ...page('Next shelf', 'App') },
      { path: 'mine', Component: Mine, ...page('My work', 'App') },
      { path: 'going', Component: Going, ...page('How it’s going', 'App') },
      { path: '*', Component: NotFound, ...page('Page not found', 'Errors') },
    ],
  },
];

export const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});
