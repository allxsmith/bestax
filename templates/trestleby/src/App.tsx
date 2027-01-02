import { createBrowserRouter, type RouteObject } from 'react-router';
import { page } from './blocks/page-viewer';
import { Layout } from './Layout';
import { Root } from './Root';
import { ApplicantPage } from './pages/ApplicantPage';
import { FirstWeek } from './pages/FirstWeek';
import { Hiring, HiringHome } from './pages/Hiring';
import { NotesPage } from './pages/NotesPage';
import { NotFound } from './pages/NotFound';
import { Numbers } from './pages/Numbers';
import { People } from './pages/People';
import { PersonPage } from './pages/PersonPage';
import { TablePage } from './pages/TablePage';
import { TimeOff } from './pages/TimeOff';

const routes: RouteObject[] = [
  {
    Component: Root,
    children: [
      {
        Component: Layout,
        children: [
          { path: '/', Component: TablePage, ...page('The table', 'App') },
          { path: 'hiring', Component: HiringHome },
          { path: 'hiring/:job', Component: Hiring, ...page('Hiring', 'App') },
          {
            path: 'hiring/:job/:applicant',
            Component: ApplicantPage,
            ...page('Somebody who applied', 'App'),
          },
          {
            path: 'hiring/:job/:applicant/notes/:by',
            Component: NotesPage,
            ...page('Notes', 'App'),
          },
          { path: 'people', Component: People, ...page('People', 'App') },
          {
            path: 'people/:person',
            Component: PersonPage,
            ...page('One person', 'App'),
          },
          {
            path: 'people/:person/first-week',
            Component: FirstWeek,
            ...page('First week', 'App'),
          },
          { path: 'time-off', Component: TimeOff, ...page('Time off', 'App') },
          { path: 'numbers', Component: Numbers, ...page('Numbers', 'App') },
          {
            path: '*',
            Component: NotFound,
            ...page('Page not found', 'Errors'),
          },
        ],
      },
    ],
  },
];

export const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});
