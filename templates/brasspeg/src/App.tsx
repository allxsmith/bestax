import { createBrowserRouter, type RouteObject } from 'react-router';
import { page } from './blocks/page-viewer';
import { Layout } from './Layout';
import { Root } from './Root';
import { Change } from './pages/Change';
import { Checkup } from './pages/Checkup';
import { EditItem } from './pages/EditItem';
import { Locked } from './pages/Locked';
import { Make } from './pages/Make';
import { NotFound } from './pages/NotFound';
import { People } from './pages/People';
import { Settings } from './pages/Settings';
import { VaultPage } from './pages/VaultPage';

const routes: RouteObject[] = [
  {
    Component: Root,
    children: [
      {
        Component: Layout,
        children: [
          // One component for the list and the open item, so the list stays
          // as it is when another is picked.
          {
            path: '/',
            Component: VaultPage,
            children: [
              { index: true, ...page('Vault', 'App') },
              { path: 'items/:id', ...page('An item', 'App') },
            ],
          },
          {
            path: 'items/new',
            Component: EditItem,
            ...page('Add an item', 'App'),
          },
          { path: 'items/:id/edit', Component: EditItem },
          { path: 'checkup', Component: Checkup, ...page('Checkup', 'App') },
          {
            path: 'checkup/:id',
            Component: Change,
            ...page('Change a password', 'App'),
          },
          { path: 'make', Component: Make, ...page('Make one', 'App') },
          { path: 'people', Component: People, ...page('People', 'App') },
          {
            path: 'settings',
            Component: Settings,
            ...page('Locking and devices', 'Account'),
          },
          {
            path: '*',
            Component: NotFound,
            ...page('Page not found', 'Errors'),
          },
        ],
      },
      { path: 'locked', Component: Locked, ...page('Locked', 'Account') },
    ],
  },
];

export const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});
