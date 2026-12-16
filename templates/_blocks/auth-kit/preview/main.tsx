import '@allxsmith/bestax-bulma/bestax.css';
import { Icon } from '@allxsmith/bestax-bulma';
import { configureAuth, startApp } from './blocks/auth-kit';
import { createAppRouter } from './App.tsx';
import { KeyShield } from './scenes/key-shield';

// The auth kit on its own, in an invented workspace app, with a mark of
// its own on the brand tile in place of the kit's key.
configureAuth({
  appId: 'auth-kit-preview',
  appName: 'Larkspur',
  tagline: 'Shared notes for small teams.',
  brand: { icon: <Icon name="seedling" /> },
});

// Opened with ?art=cover, the preview shows a template's own art filling
// the panel, as a landscape scene does with artFit: 'cover'. The kit has
// only its mascot to hand, so that stands in for the scene. The browser
// suite opens it this way.
if (new URLSearchParams(location.search).get('art') === 'cover') {
  configureAuth({ art: <KeyShield seed={7} />, artFit: 'cover' });
}

void startApp(createAppRouter);
