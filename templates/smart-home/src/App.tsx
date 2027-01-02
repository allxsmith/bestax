import {
  createBrowserRouter,
  Outlet,
  redirect,
  type RouteObject,
} from 'react-router';
import { Theme, ToastContainer } from '@allxsmith/bestax-bulma';
import { useColorMode } from './blocks/color-scheme';
import { page } from './blocks/page-viewer';
import { ScrollMemory } from './blocks/scroll-memory';
import { HomeProvider } from './home';
import { Layout } from './Layout';
import { Cameras } from './pages/Cameras';
import { Energy } from './pages/Energy';
import { History } from './pages/History';
import { House } from './pages/House';
import { NotFound } from './pages/NotFound';
import { People } from './pages/People';
import { RoomPage } from './pages/RoomPage';
import { Routines } from './pages/Routines';
import { Settings } from './pages/Settings';
import { Wall } from './pages/Wall';

// Every page reads one house, in the color mode the color-scheme block holds.
// To ask who's there first, put a sign-in's check here, around HomeProvider.
function Root() {
  const { mode } = useColorMode();
  return (
    <Theme isRoot colorMode={mode}>
      <HomeProvider>
        <ScrollMemory />
        <Outlet />
      </HomeProvider>
      <ToastContainer position="bottom-center" />
    </Theme>
  );
}

const routes: RouteObject[] = [
  {
    path: '/',
    Component: Root,
    children: [
      {
        Component: Layout,
        children: [
          { index: true, Component: House, ...page('House', 'App') },
          { path: 'rooms', loader: () => redirect('/rooms/kitchen') },
          { path: 'rooms/:id', Component: RoomPage, ...page('A room', 'App') },
          { path: 'routines', Component: Routines },
          {
            path: 'routines/:id',
            Component: Routines,
            ...page('Routines', 'App'),
          },
          { path: 'cameras', Component: Cameras, ...page('Cameras', 'App') },
          { path: 'energy', Component: Energy, ...page('Energy', 'App') },
          { path: 'history', Component: History, ...page('History', 'App') },
          { path: 'people', Component: People, ...page('People', 'App') },
          { path: 'settings', Component: Settings, ...page('Settings', 'App') },
          {
            path: '*',
            Component: NotFound,
            ...page('Page not found', 'Errors'),
          },
        ],
      },
      { path: 'wall', Component: Wall, ...page('Wall tablet', 'App') },
    ],
  },
];

export const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});
