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

export const router = await startApp(createAppRouter, {
  mockHandlers: async () =>
    (await import('./mocks/handlers.ts')).hemlarkHandlers,
});
