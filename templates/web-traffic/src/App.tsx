import {
  Outlet,
  createBrowserRouter,
  redirect,
  type RouteObject,
} from 'react-router';
import { Theme } from '@allxsmith/bestax-bulma';
import { useColorMode } from './blocks/color-scheme';
import { page } from './blocks/page-viewer';
import { TrafficDashboard } from './TrafficDashboard.tsx';

// The page sits in the color mode the header's switch sets, held by the
// color-scheme block.
function Root() {
  const { mode } = useColorMode();
  return (
    <Theme isRoot colorMode={mode}>
      <Outlet />
    </Theme>
  );
}

const routes: RouteObject[] = [
  {
    Component: Root,
    children: [
      {
        path: '/',
        Component: TrafficDashboard,
        ...page('Web traffic and CDN', 'App'),
      },
      // One page, so any other address goes to it.
      { path: '*', loader: () => redirect('/') },
    ],
  },
];

export const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
});
