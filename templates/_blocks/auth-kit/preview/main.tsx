import '@allxsmith/bestax-bulma/bestax.css';
import { Icon } from '@allxsmith/bestax-bulma';
import { configureAuth, startApp } from './blocks/auth-kit';
import { createAppRouter } from './App.tsx';

// The auth kit on its own, in an invented workspace app, with a mark of
// its own on the brand tile in place of the kit's key.
configureAuth({
  appId: 'auth-kit-preview',
  appName: 'Larkspur',
  tagline: 'Shared notes for small teams.',
  brand: { icon: <Icon name="seedling" /> },
});

void startApp(createAppRouter);
