import { createBrowserRouter } from 'react-router';
import {
  accountRoutes,
  authRoot,
  authRoutes,
  errorRoutes,
  page,
  requireRole,
  requireSignedIn,
} from './blocks/auth-kit';
import { AppLayout } from './AppLayout.tsx';
import { Dashboard } from './Dashboard.tsx';
import { Home } from './Home.tsx';
import { Team } from './Team.tsx';

// Called once the mock API answers (startApp in the kit).
export function createAppRouter() {
  return createBrowserRouter([
    authRoot([
      { index: true, Component: Home, ...page('Home', 'Public') },
      ...authRoutes,
      {
        path: 'app',
        middleware: [requireSignedIn],
        Component: AppLayout,
        children: [
          { index: true, Component: Dashboard, ...page('Dashboard', 'App') },
          {
            path: 'team',
            middleware: [requireRole('owner', 'admin')],
            Component: Team,
            ...page('Team', 'App'),
          },
          ...accountRoutes,
        ],
      },
      ...errorRoutes,
    ]),
  ]);
}
