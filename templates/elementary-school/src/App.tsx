import { createBrowserRouter, type RouteObject } from 'react-router';
import { page } from './blocks/page-viewer';
import { Layout } from './Layout';
import { Calendar } from './pages/Calendar';
import { Care } from './pages/Care';
import { Contact } from './pages/Contact';
import { Enroll } from './pages/Enroll';
import { Families } from './pages/Families';
import { Home } from './pages/Home';
import { Lunch } from './pages/Lunch';
import { News } from './pages/News';
import { NotFound } from './pages/NotFound';
import { Staff } from './pages/Staff';
import { NewsStory, storyLoader } from './pages/NewsStory';

// Each page's handle, from page(), names it for the browser tab and the
// page viewer.
const routes: RouteObject[] = [
  {
    path: '/',
    Component: Layout,
    children: [
      { index: true, Component: Home, ...page('Home', 'Public') },
      { path: 'news', Component: News, ...page('News', 'Public') },
      {
        path: 'news/:slug',
        Component: NewsStory,
        loader: storyLoader,
        ErrorBoundary: NotFound,
        ...page('A news story', 'Public'),
      },
      { path: 'calendar', Component: Calendar, ...page('Calendar', 'Public') },
      { path: 'lunch', Component: Lunch, ...page('Lunch menu', 'Public') },
      {
        path: 'care',
        Component: Care,
        ...page('Before and after care', 'Public'),
      },
      {
        path: 'families',
        Component: Families,
        ...page('Family resources', 'Public'),
      },
      { path: 'staff', Component: Staff, ...page('Staff directory', 'Public') },
      { path: 'enroll', Component: Enroll, ...page('Enroll', 'Public') },
      { path: 'contact', Component: Contact, ...page('Contact', 'Public') },
      {
        path: '*',
        Component: NotFound,
        ...page('Page not found', 'Errors'),
      },
    ],
  },
];

export const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});
