import '@allxsmith/bestax-bulma/bestax.css';
import './index.css';
import { Icon } from '@allxsmith/bestax-bulma';
import { configureAuth, startApp } from './blocks/auth-kit';
import { CitySkyline } from './scenes/city-skyline';
import { createAppRouter } from './App.tsx';
import { SITE } from './data/jobs';

// Rolestead, an invented job board. The auth kit's pages greet visitors by
// its name, with the city at night from the home page beside them and the
// board's signpost on the brand's tile.
configureAuth({
  appId: 'rolestead',
  appName: SITE.name,
  signedInPath: '/applications',
  tagline: 'Find work worth staying for.',
  art: <CitySkyline />,
  artFit: 'cover',
  brand: { icon: <Icon name="signs-post" /> },
});

const router = await startApp(createAppRouter, {
  mockHandlers: async () =>
    (await import('./mocks/handlers.ts')).rolesteadHandlers,
});

// The page viewer, the bestax template gallery's button in the corner
// that lists every page. Delete this line to turn it off.
void import('./blocks/page-viewer').then(viewer =>
  viewer.showPageViewer({ router })
);
