import '@allxsmith/bestax-bulma/bestax.css';
import '@fortawesome/fontawesome-free/css/all.min.css';
// Inter is the first font in Bulma's stack, so loading it is all it takes.
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import './index.css';
import { configureAuth, startApp } from './blocks/auth-kit';
import { SkimLake } from './scenes/skim-lake';
import { createAppRouter } from './App.tsx';
import { Mark } from './composites/Mark.tsx';

// Tallypost, an invented shared inbox, as a canoe outfitter's team uses it.
configureAuth({
  appId: 'tallypost',
  appName: 'Tallypost',
  signedInPath: '/app/inbox',
  tagline: 'One address, four people, and nobody answers the same email twice.',
  art: <SkimLake />,
  artFit: 'cover',
  brand: { icon: <Mark /> },
});

const router = await startApp(createAppRouter, {
  // A page says a change is made only once the change shows.
  useTransitions: false,
  mockHandlers: async () => (await import('./mocks/handlers.ts')).mailHandlers,
});

// The page viewer, the bestax template gallery's button on the right edge
// that lists every page. Delete this line to turn it off.
void import('./blocks/page-viewer').then(viewer =>
  viewer.showPageViewer({ router })
);
