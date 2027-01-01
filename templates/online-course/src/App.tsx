import { createBrowserRouter, type RouteObject } from 'react-router';
import { page } from './blocks/page-viewer';
import { Layout, Site, Student } from './Layout';
import { Certificate } from './pages/Certificate';
import { Enroll } from './pages/Enroll';
import { Enrolled } from './pages/Enrolled';
import { Home } from './pages/Home';
import { LessonPage } from './pages/Lesson';
import { MyCourse } from './pages/MyCourse';
import { NotFound } from './pages/NotFound';
import { Practice } from './pages/Practice';
import { PracticeSetPage } from './pages/PracticeSet';
import { Schedule } from './pages/Schedule';
import { Syllabus } from './pages/Syllabus';
import { Tables } from './pages/Tables';

// Each page's handle, from page(), names it for the browser tab and the
// page viewer.
const routes: RouteObject[] = [
  {
    path: '/',
    Component: Layout,
    children: [
      {
        Component: Site,
        children: [
          { index: true, Component: Home, ...page('Home', 'Public') },
          {
            path: 'syllabus',
            Component: Syllabus,
            ...page('Syllabus', 'Public'),
          },
          { path: 'enroll', Component: Enroll, ...page('Enroll', 'Public') },
          {
            path: 'enrolled',
            Component: Enrolled,
            ...page('You’re enrolled', 'Public'),
          },
          {
            path: '*',
            Component: NotFound,
            ...page('Page not found', 'Errors'),
          },
        ],
      },
      {
        Component: Student,
        children: [
          {
            path: 'my-course',
            Component: MyCourse,
            ...page('My course', 'App'),
          },
          {
            path: 'lessons/:slug',
            Component: LessonPage,
            ...page('Lesson', 'App'),
          },
          {
            path: 'practice',
            Component: Practice,
            ...page('Practice', 'App'),
          },
          {
            path: 'practice/:set',
            Component: PracticeSetPage,
            ...page('Practice set', 'App'),
          },
          {
            path: 'schedule',
            Component: Schedule,
            ...page('Schedule', 'App'),
          },
          {
            path: 'tables',
            Component: Tables,
            ...page('Tables and worksheet', 'App'),
          },
          {
            path: 'certificate',
            Component: Certificate,
            ...page('Certificate', 'App'),
          },
        ],
      },
    ],
  },
];

export const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});
