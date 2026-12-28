import '@allxsmith/bestax-bulma/bestax.css';
// Inter is the first font in Bulma's stack, so loading it is all it takes.
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import { Icon } from '@allxsmith/bestax-bulma';
import { configureAuth, startApp } from './blocks/auth-kit';
import { CitySkyline } from './scenes/city-skyline';
import { createAppRouter } from './App.tsx';

// Tidewell, an invented company that sells payment and invoicing software,
// and the analytics its sales team runs the quarter from.
configureAuth({
  appId: 'tidewell-sales',
  appName: 'Tidewell',
  signedInPath: '/app',
  tagline: 'Know where the quarter lands, deal by deal.',
  // The city at night under the whole of the sign-in's art panel, behind
  // the brand and the pitch, and Tidewell's wave on the brand's tile.
  art: <CitySkyline />,
  artFit: 'cover',
  brand: { icon: <Icon name="water" /> },
});

const router = await startApp(createAppRouter, {
  // A page says a change is made only once the change shows.
  useTransitions: false,
  mockHandlers: async () => (await import('./mocks/handlers.ts')).salesHandlers,
});

// The page viewer, the bestax template gallery's button on the right edge
// that lists every page. Delete this line to turn it off.
void import('./blocks/page-viewer').then(viewer =>
  viewer.showPageViewer({ router })
);
