import { createBrowserRouter, type RouteObject } from 'react-router';
import { page } from './blocks/page-viewer';
import { Layout } from './Layout';
import { ChartsPage } from './pages/ChartsPage';
import { Corrections } from './pages/Corrections';
import { Front } from './pages/Front';
import { Join } from './pages/Join';
import { LettersPage } from './pages/LettersPage';
import { Live } from './pages/Live';
import { NotFound } from './pages/NotFound';
import { Opinion } from './pages/Opinion';
import { Saved } from './pages/Saved';
import { Search } from './pages/Search';
import { SectionPage } from './pages/SectionPage';
import { StoryPage } from './pages/StoryPage';
import { Subscribe } from './pages/Subscribe';
import { WriterPage } from './pages/WriterPage';

const routes: RouteObject[] = [
  {
    path: '/',
    Component: Layout,
    children: [
      { index: true, Component: Front, ...page('Front page', 'Public') },
      {
        path: 'stories/:slug',
        Component: StoryPage,
        ...page('A story', 'Public'),
      },
      {
        path: 'live/bridge-day',
        Component: Live,
        ...page('A live story', 'Public'),
      },
      {
        path: 'charts/two-years-without-a-bridge',
        Component: ChartsPage,
        ...page('A story in charts', 'Public'),
      },
      {
        path: 'sections/:section',
        Component: SectionPage,
        ...page('A section', 'Public'),
      },
      { path: 'opinion', Component: Opinion, ...page('Opinion', 'Public') },
      {
        path: 'opinion/letters',
        Component: LettersPage,
        ...page('Write to us', 'Public'),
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
        path: 'subscribe/join',
        Component: Join,
        ...page('Join', 'Public'),
      },
      {
        path: 'saved',
        Component: Saved,
        ...page('Saved and alerts', 'Public'),
      },
      {
        path: 'corrections',
        Component: Corrections,
        ...page('Corrections', 'Public'),
      },
      { path: '*', Component: NotFound, ...page('Page not found', 'Errors') },
    ],
  },
];

export const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});
