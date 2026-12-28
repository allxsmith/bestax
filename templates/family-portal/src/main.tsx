import '@allxsmith/bestax-bulma/bestax.css';
import '@fontsource-variable/lexend';
import './index.css';
import { configureAuth, startApp } from './blocks/auth-kit';
import { SchoolhouseHill } from './scenes/schoolhouse-hill';
import { createAppRouter } from './App.tsx';

// Thimbleberry Elementary's portal for families. Each account is its own.
configureAuth({
  appId: 'thimbleberry-families',
  appName: 'Thimbleberry Families',
  signedInPath: '/app',
  tagline: 'Your children’s school day, in one place.',
  art: <SchoolhouseHill palette="dusk" />,
  artFit: 'cover',
  brand: {
    logo: (
      <img
        src={`${import.meta.env.BASE_URL}favicon.svg`}
        alt=""
        width={32}
        height={32}
      />
    ),
  },
  personalAccounts: true,
});

const router = await startApp(createAppRouter, {
  // A page says a change is made only once the change shows.
  useTransitions: false,
  mockHandlers: async () =>
    (await import('./mocks/handlers.ts')).portalHandlers,
});

// The page viewer, the bestax template gallery's button on the right edge
// that lists every page. Delete this line to turn it off.
void import('./blocks/page-viewer').then(viewer =>
  viewer.showPageViewer({ router })
);
