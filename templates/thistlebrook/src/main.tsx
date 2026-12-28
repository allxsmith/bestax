import '@allxsmith/bestax-bulma/bestax.css';
// Inter is the first font in Bulma's stack, so loading it is all it takes.
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import './index.css';
import { Icon } from '@allxsmith/bestax-bulma';
import { configureAuth, startApp } from './blocks/auth-kit';
import { ShineCard } from './scenes/shine-card';
import { createAppRouter } from './App.tsx';

// Thistlebrook, an invented bank: its public site, its card application and
// the banking app behind a sign-in. A demo, with no real money.
configureAuth({
  appId: 'thistlebrook',
  appName: 'Thistlebrook',
  signedInPath: '/app',
  // One person's account, with no team to leave without an owner.
  personalAccounts: true,
  tagline: 'Everyday banking, in plain view. A demo, with no real money.',
  // The card that catches the light beside the sign-in pages, and
  // Thistlebrook's leaf on the brand's tile.
  art: <ShineCard />,
  brand: { icon: <Icon name="leaf" /> },
});

const router = await startApp(createAppRouter, {
  // A page says a change is made only once the change shows.
  useTransitions: false,
  mockHandlers: async () => (await import('./mocks/handlers.ts')).bankHandlers,
});

// The page viewer, the bestax template gallery's button in the corner
// that lists every page. Delete this line to turn it off.
void import('./blocks/page-viewer').then(viewer =>
  viewer.showPageViewer({ router })
);
