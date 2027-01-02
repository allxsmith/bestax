import '@allxsmith/bestax-bulma/bestax.css';
// Hanken Grotesk for everything typed, and Newsreader for what was said.
import '@fontsource-variable/hanken-grotesk';
import '@fontsource-variable/newsreader';
import './index.css';
import './agenda.css';
import { configureAuth, startApp } from './blocks/auth-kit';
import { HumbrookMark } from './blocks/humbrook-mark';
import { TeamAtWork } from './composites/drawings.tsx';
import { HOME } from './data/pages.ts';
import { createAppRouter } from './App.tsx';

// Humbrook, an invented place for a team to talk, and Marrowby Cycles, the
// invented bicycle makers who use it.
configureAuth({
  appId: 'humbrook',
  appName: 'Humbrook',
  signedInPath: HOME,
  securityPath: '/app/account/security',
  teamName: 'Marrowby Cycles',
  tagline: 'The talk and the call, in one place.',
  art: <TeamAtWork />,
  brand: { logo: <HumbrookMark isTile /> },
});

const router = await startApp(createAppRouter);

// The page viewer, the bestax template gallery's button on the right edge
// that lists every page. Delete this line to turn it off.
void import('./blocks/page-viewer').then(viewer =>
  viewer.showPageViewer({ router })
);
