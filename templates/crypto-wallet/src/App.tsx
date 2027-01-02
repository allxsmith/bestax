import { createBrowserRouter, type RouteObject } from 'react-router';
import { page } from './blocks/page-viewer';
import { Layout } from './Layout.tsx';
import { Activity } from './pages/Activity.tsx';
import { Addresses } from './pages/Addresses.tsx';
import { Asked } from './pages/Asked.tsx';
import { Extension } from './pages/Extension.tsx';
import { InReach } from './pages/InReach.tsx';
import { Networks } from './pages/Networks.tsx';
import { NotFound } from './pages/NotFound.tsx';
import { Receive } from './pages/Receive.tsx';
import { Recovery } from './pages/Recovery.tsx';
import { Send } from './pages/Send.tsx';
import { Shell } from './Shell.tsx';
import { Unlock } from './pages/Unlock.tsx';

// Each page's handle, from page(), names it for the page viewer.
const routes: RouteObject[] = [
  {
    path: '/',
    Component: Layout,
    children: [
      {
        Component: Shell,
        children: [
          { index: true, Component: InReach, ...page('In reach', 'App') },
          {
            path: 'activity',
            Component: Activity,
            ...page('Activity', 'App'),
          },
          // A payment can be filled in from its address: who, how much, and
          // of what, as in /send/juno/120/OATM.
          {
            path: 'send/:to?/:amount?/:symbol?',
            Component: Send,
            ...page('Send', 'App'),
          },
          { path: 'receive', Component: Receive, ...page('Receive', 'App') },
          { path: 'ask', Component: Asked, ...page('A site asking', 'App') },
          {
            path: 'addresses',
            Component: Addresses,
            ...page('Addresses', 'App'),
          },
          {
            path: 'networks',
            Component: Networks,
            ...page('Networks', 'App'),
          },
          {
            path: 'recovery',
            Component: Recovery,
            ...page('Recovery', 'App'),
          },
          {
            path: 'extension',
            Component: Extension,
            ...page('Extension', 'App'),
          },
          {
            path: '*',
            Component: NotFound,
            ...page('Page not found', 'Errors'),
          },
        ],
      },
      { path: 'unlock', Component: Unlock, ...page('Unlock', 'Account') },
    ],
  },
];

export const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});
