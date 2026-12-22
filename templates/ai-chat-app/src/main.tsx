import '@allxsmith/bestax-bulma/bestax.css';
import '@allxsmith/bestax-ai/bestax-ai.css';
import './index.css';
import { Icon } from '@allxsmith/bestax-bulma';
import { configureAuth, startApp } from './blocks/auth-kit';
import { PaperDesk } from './scenes/paper-desk';
import { createAppRouter } from './App.tsx';

// Slatewing, an invented AI coding assistant, and the web app a team uses
// it from.
configureAuth({
  appId: 'slatewing',
  appName: 'Slatewing',
  signedInPath: '/app',
  tagline: 'An assistant for the code you already write.',
  // The paper desk beside the sign-in, and Slatewing's feather on the
  // brand's tile.
  art: <PaperDesk />,
  brand: { icon: <Icon name="feather-pointed" /> },
});

const router = await startApp(createAppRouter);

// The page viewer, the bestax template gallery's button on the right edge
// that lists every page. Delete this line to turn it off.
void import('./blocks/page-viewer').then(viewer =>
  viewer.showPageViewer({ router })
);
