import { createBrowserRouter, Outlet, type RouteObject } from 'react-router';
import { Theme, ToastContainer } from '@allxsmith/bestax-bulma';
import { useColorMode } from './blocks/color-scheme';
import { page } from './blocks/page-viewer';
import { ScrollMemory } from './blocks/scroll-memory';
import { HouseProvider } from './data/HouseProvider';
import { Layout } from './Layout';
import { Energy } from './pages/Energy';
import { NotFound } from './pages/NotFound';
import { Now } from './pages/Now';
import { RollPage } from './pages/RollPage';
import { Schedule } from './pages/Schedule';
import { Settings } from './pages/Settings';

// Every page reads one house, in the color mode the color-scheme block holds.
// To ask who's there first, put a sign-in's check here, around HouseProvider.
function Root() {
  const { mode } = useColorMode();
  return (
    <Theme isRoot colorMode={mode}>
      <HouseProvider>
        <ScrollMemory />
        <Outlet />
      </HouseProvider>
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
          { index: true, Component: Now, ...page('Now', 'App') },
          { path: 'roll', Component: RollPage, ...page('The roll', 'App') },
          { path: 'energy', Component: Energy, ...page('Energy', 'App') },
          { path: 'schedule', Component: Schedule, ...page('Schedule', 'App') },
          { path: 'settings', Component: Settings, ...page('Settings', 'App') },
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
