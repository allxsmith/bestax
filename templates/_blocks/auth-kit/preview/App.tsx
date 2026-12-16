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
import { Team, teamAction, teamLoader } from './Team.tsx';

// The app is its routes. main.tsx hands this to the kit's startApp, which
// calls it once the mock API answers.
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
            loader: teamLoader,
            action: teamAction,
            ...page('Team', 'App'),
          },
          ...accountRoutes,
        ],
      },
      ...errorRoutes,
    ]),
  ]);
}
