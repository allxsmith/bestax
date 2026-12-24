import '@allxsmith/bestax-bulma/bestax.css';
// Barlow Condensed, the scoreboard face the headings and the brand take.
import '@fontsource/barlow-condensed/600.css';
import '@fontsource/barlow-condensed/700.css';
import './index.css';
import { Icon } from '@allxsmith/bestax-bulma';
import { configureAuth, startApp } from './blocks/auth-kit';
import { createAppRouter } from './App.tsx';
import { HeroArt } from './composites/HeroArt.tsx';
import { LEAGUE } from './data/league.ts';

// The league's families sign in through the auth kit, to register a player
// and to see their own family's week.
configureAuth({
  appId: 'frostmere-valley',
  appName: LEAGUE.name,
  signedInPath: '/family',
  tagline: 'Your players, their teams and their week, in one place.',
  art: <HeroArt />,
  artFit: 'cover',
  brand: { icon: <Icon name="hockey-puck" /> },
});

const router = await startApp(createAppRouter);

// The page viewer, the bestax template gallery's button in the corner
// that lists every page. Delete this line to turn it off.
void import('./blocks/page-viewer').then(viewer =>
  viewer.showPageViewer({ router })
);
