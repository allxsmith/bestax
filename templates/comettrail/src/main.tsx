import '@allxsmith/bestax-bulma/bestax.css';
// Inter is the first font in Bulma's stack, so loading it is all it takes.
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import './index.css';
import { Icon } from '@allxsmith/bestax-bulma';
import { configureAuth, startApp } from './blocks/auth-kit';
import { CometCoin } from './scenes/comet-coin';
import { createAppRouter } from './App.tsx';

// Comettrail, an invented exchange for invented coins: its public site and
// the trading app behind a sign-in. A demo, with no real money.
configureAuth({
  appId: 'comettrail',
  appName: 'Comettrail',
  signedInPath: '/app',
  // One person's account, with no team to leave without an owner.
  personalAccounts: true,
  tagline: 'Invented coins on a working exchange. A demo, with no real money.',
  art: <CometCoin />,
  artFit: 'cover',
  brand: { icon: <Icon name="meteor" /> },
});

const router = await startApp(createAppRouter, {
  // A page says a change is made only once the change shows.
  useTransitions: false,
  mockHandlers: async () =>
    (await import('./mocks/handlers.ts')).exchangeHandlers,
});

// The page viewer, the bestax template gallery's button in the corner
// that lists every page. Delete this line to turn it off.
void import('./blocks/page-viewer').then(viewer =>
  viewer.showPageViewer({ router })
);
