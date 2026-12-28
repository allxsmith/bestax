import { createBrowserRouter, Outlet, type RouteObject } from 'react-router';
import { Theme } from '@allxsmith/bestax-bulma';
import { useColorMode } from './blocks/color-scheme';
import {
  PageTitle,
  accountRoutes,
  authRoot,
  authRoutes,
  errorRoutes,
  requireSignedIn,
} from './blocks/auth-kit';
import { page } from './blocks/page-viewer';
import { ScrollMemory } from './blocks/scroll-memory';
import { Layout } from './Layout.tsx';
import { Applications } from './pages/Applications.tsx';
import { Applied } from './pages/Applied.tsx';
import { Apply } from './pages/Apply.tsx';
import { Companies } from './pages/Companies.tsx';
import { CompanyPage } from './pages/Company.tsx';
import { Home } from './pages/Home.tsx';
import { JobPage } from './pages/Job.tsx';
import { Post } from './pages/Post.tsx';
import { Posted } from './pages/Posted.tsx';
import { Saved } from './pages/Saved.tsx';
import { Search } from './pages/Search.tsx';

// Every page sits in the color mode the navbar's toggle and the footer's
// switch set, held by the color-scheme block.
function Root() {
  const { mode } = useColorMode();
  return (
    <Theme isRoot colorMode={mode}>
      <PageTitle />
      <Outlet />
      <ScrollMemory />
    </Theme>
  );
}

// The board is its routes: the public pages anyone can browse, the pages
// that ask for an account (applying, and following what was sent), and the
// auth kit's own. main.tsx hands this to the kit's startApp.
export function createAppRouter() {
  const routes: RouteObject[] = [
    authRoot(
      [
        { index: true, Component: Home, ...page('Home', 'Public') },
        {
          Component: Layout,
          children: [
            { path: 'jobs', Component: Search, ...page('Find jobs', 'Public') },
            { path: 'jobs/:id', Component: JobPage, ...page('Job', 'Public') },
            {
              path: 'companies',
              Component: Companies,
              ...page('Companies', 'Public'),
            },
            {
              path: 'companies/:id',
              Component: CompanyPage,
              ...page('Company', 'Public'),
            },
            { path: 'saved', Component: Saved, ...page('Saved', 'Public') },
            { path: 'post', Component: Post, ...page('Post a job', 'Public') },
            {
              path: 'post/done',
              Component: Posted,
              ...page('Job posted', 'Public'),
            },
            {
              middleware: [requireSignedIn],
              // Who may open the pages under it, for the page viewer's locks.
              handle: { access: 'signed-in' },
              children: [
                {
                  path: 'jobs/:id/apply',
                  Component: Apply,
                  ...page('Apply', 'App'),
                },
                {
                  path: 'jobs/:id/applied',
                  Component: Applied,
                  ...page('Application sent', 'App'),
                },
                {
                  path: 'applications',
                  Component: Applications,
                  ...page('My applications', 'App'),
                },
                ...accountRoutes,
              ],
            },
          ],
        },
        ...authRoutes,
        ...errorRoutes,
      ],
      { Component: Root }
    ),
  ];
  return createBrowserRouter(routes, {
    basename: import.meta.env.BASE_URL,
  });
}
