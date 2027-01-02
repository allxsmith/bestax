import { createBrowserRouter, type RouteObject } from 'react-router';
import { page } from './blocks/page-viewer';
import { Layout } from './Layout';
import { Root } from './Root';
import { Both } from './pages/Both';
import { Drawer } from './pages/Drawer';
import { Kitchen } from './pages/Kitchen';
import { MenuPage } from './pages/MenuPage';
import { NotFound } from './pages/NotFound';
import { Options } from './pages/Options';
import { Pay } from './pages/Pay';
import { SplitBill } from './pages/SplitBill';
import { Tables } from './pages/Tables';
import { Till } from './pages/Till';
import { Today } from './pages/Today';

const routes: RouteObject[] = [
  {
    Component: Root,
    children: [
      {
        Component: Layout,
        children: [
          { path: '/', Component: Both, ...page('Both screens', 'App') },
          { path: 'till', Component: Till, ...page('Till', 'App') },
          { path: 'till/:place', Component: Till },
          {
            path: 'till/:place/add/:item',
            Component: Options,
            ...page('Options', 'App'),
          },
          { path: 'till/:place/change/:line', Component: Options },
          { path: 'kitchen', Component: Kitchen, ...page('Kitchen', 'App') },
          { path: 'tables', Component: Tables, ...page('Tables', 'App') },
          { path: 'pay/:place', Component: Pay, ...page('Pay', 'App') },
          {
            path: 'pay/:place/split',
            Component: SplitBill,
            ...page('Split the bill', 'App'),
          },
          { path: 'menu', Component: MenuPage, ...page('Menu', 'App') },
          { path: 'today', Component: Today, ...page('Today', 'App') },
          {
            path: 'today/drawer',
            Component: Drawer,
            ...page('The drawer', 'App'),
          },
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
