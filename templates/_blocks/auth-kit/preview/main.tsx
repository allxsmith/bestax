import '@allxsmith/bestax-bulma/bestax.css';
import { configureAuth, startApp } from './blocks/auth-kit';
import { createAppRouter } from './App.tsx';

// The auth kit on its own, in an invented workspace app, with the page
// viewer every template has.
configureAuth({ appId: 'auth-kit-preview', appName: 'Larkspur' });

const router = await startApp(createAppRouter);
void import('./blocks/page-viewer').then(viewer =>
  viewer.showPageViewer({ router })
);
