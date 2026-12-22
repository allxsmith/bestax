import '@allxsmith/bestax-bulma/bestax.css';
import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import './index.css';
import { Icon } from '@allxsmith/bestax-bulma';
import { configureAuth, startApp } from './blocks/auth-kit';
import { createAppRouter } from './App.tsx';
import { SignInArt } from './composites/Pictures.tsx';
import { SHOP } from './data/store';

// Hemlark, an invented clothing label. The auth kit's pages greet shoppers by
// its name, with the overshirt's pocket up close beside them.
configureAuth({
  appId: 'hemlark',
  appName: SHOP.name,
  signedInPath: '/account/orders',
  tagline: 'Clothes made to be worn in.',
  art: <SignInArt />,
  artFit: 'cover',
  brand: { icon: <Icon name="scissors" /> },
});

const router = await startApp(createAppRouter, {
  mockHandlers: async () =>
    (await import('./mocks/handlers.ts')).hemlarkHandlers,
});

// The page viewer, the bestax template gallery's button in the corner
// that lists every page. Delete this line to turn it off.
void import('./blocks/page-viewer').then(viewer =>
  viewer.showPageViewer({ router })
);
