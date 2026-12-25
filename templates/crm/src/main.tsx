import '@allxsmith/bestax-bulma/bestax.css';
// Inter is the first font in Bulma's stack, so loading it is all it takes.
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import './index.css';
import { Icon } from '@allxsmith/bestax-bulma';
import { configureAuth, startApp } from './blocks/auth-kit';
import { CairnRidge } from './scenes/cairn-ridge';
import { createAppRouter } from './App.tsx';

// Cairnway, the CRM of an invented consulting firm.
configureAuth({
  appId: 'cairnway',
  appName: 'Cairnway',
  signedInPath: '/app',
  tagline: 'Know who to call next, and why.',
  art: <CairnRidge />,
  artFit: 'cover',
  brand: { icon: <Icon name="signs-post" /> },
});

const router = await startApp(createAppRouter, {
  // A page says a change is made only once the change shows.
  useTransitions: false,
  mockHandlers: async () => (await import('./mocks/handlers.ts')).crmHandlers,
});

// The page viewer, the bestax template gallery's button on the right edge
// that lists every page. Delete this line to turn it off.
void import('./blocks/page-viewer').then(viewer =>
  viewer.showPageViewer({ router })
);
